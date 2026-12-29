// ovice のページと同じ世界（world: MAIN）で動く、唯一のスクリプト。
// window.ovice はコンテンツスクリプトから見えないため、イベントで受け取って代わりに呼ぶ。
// イベント名は content/shared/ovice-page.js と同じにする
document.addEventListener('ovice-helper:send-message', (event) => {
  window.ovice.chat(event.detail);
  window.ovice.commitReaction();
});

// 透明にするアバター。離席中と作業中では、ovice の描き方が違うため、消し方も違う
let hidesAway = false;
let hidesWorking = false;
let isPrepared = false;
// 離席したときの位置。離席中は、自分のアバターがマップからなくなるため、ピンを置くのに使う
let awayPosition = null;
let wasAway = false;

// 離席中は、サーバーへ送った位置に描かれる。位置が 0 のときは、アバターも離席メモも描かれない。
// 位置を外すだけでは、前に離席した位置が残ることがある
function watchAwayRequests() {
  const originalFetch = window.fetch;
  window.fetch = function fetch(input, init) {
    if (!String(input?.url ?? input).endsWith('/api/v1/workspaceUser/away/workspace')) {
      return originalFetch.call(this, input, init);
    }
    document.dispatchEvent(new CustomEvent('ovice-helper:away-requested'));
    if (!hidesAway) return originalFetch.call(this, input, init);
    try {
      const original = JSON.parse(init.body);
      awayPosition = original.position ?? null;
      const body = JSON.stringify({ ...original, position: { x: 0, y: 0 } });
      return originalFetch.call(this, input, { ...init, body });
    } catch {
      // 送る形が変わったときは、そのまま送る（アバターは出る）
      return originalFetch.call(this, input, init);
    }
  };
}

// 作業中は、アバターの濃さを 0.5 にして、同時に周りの声を消す。その 0.5 だけを 0 に置き換える。
// 声が聞こえる状態のまま透明にしないよう、ほかの濃さは変えない
const WORKING_ALPHA = 0.5;
const patchedClients = new WeakSet();

function patchAlpha() {
  const client = window.ovice;
  if (!client?.setAvatorAlpha || patchedClients.has(client)) return;
  patchedClients.add(client);
  const original = client.setAvatorAlpha;
  let requestedAlpha = client.webrtc?.user?.()?.alpha;
  client.setAvatorAlpha = function setAvatorAlpha(alpha) {
    requestedAlpha = alpha;
    return original.call(this, hidesWorking && alpha === WORKING_ALPHA ? 0 : alpha);
  };
  client.reapplyAlphaForOviceHelper = () => {
    if (requestedAlpha === WORKING_ALPHA) client.setAvatorAlpha(requestedAlpha);
  };
  client.reapplyAlphaForOviceHelper();
}

// 濃さ 0 はアイコンにしか効かず、名前の札は残る。透明にしている間は、名前も空で送る。
// ユーザーリストの名前は別のデータから出るため、変わらない
const NAME_RETRY_MS = 1000;
let hiddenName = null;
let nameSentAt = 0;

const isWorkingHidden = (client) => hidesWorking && client.webrtc.user()?.alpha === 0;

function syncName() {
  const client = window.ovice;
  const user = client?.webrtc?.user?.();
  if (!user) return;
  const isHidden = isWorkingHidden(client);
  if (isHidden && user.name) hiddenName = user.name;
  // プロフィールの更新などで名前が戻ることがあるため、今の名前を見て送り直す
  const name = isHidden && user.name ? '' : !isHidden && user.name === '' ? hiddenName : null;
  if (name === null || Date.now() - nameSentAt < NAME_RETRY_MS) return;
  nameSentAt = Date.now();
  client.webrtc.update({ name });
}

// ここから下は、透明にしている自分の位置を、自分の画面だけにピンで出す。
// avatorController はこの画面の描画だけを受け持つ。ほかの人に伝わるのは、ピンを動かした位置だけで、
// 離席中は無音のルームにいるため、作業中はアバターと名前を消しているため、マップには出ない
const AWAY_BUTTON = '[data-testid="back-from-break-button"]';
const AWAY_BACKDROP = `[aria-hidden="true"]:has(+ [role="dialog"] ${AWAY_BUTTON})`;
const PIN_IMAGE =
  '<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39C15 39 28 24 28 14.5A13 13 0 0 0 2 14.5C2 24 15 39 15 39Z" fill="#e5484d" stroke="white" stroke-width="2"/><circle cx="15" cy="14.5" r="5" fill="white"/></svg>';
const RETURN_TIMEOUT_MS = 5000;

let pin = null;
let isFollowing = false;
// ピンを動かして選んだ、離席から戻る位置
let returnPosition = null;
let pendingReturn = null;
let drag = null;

function findAwayPosition(client) {
  if (returnPosition ?? awayPosition) return returnPosition ?? awayPosition;
  // 離席中に再読み込みしたとき
  const { x, y } = client.webrtc.user() ?? {};
  return x && y ? { x, y } : null;
}

function drawPin(controller, position, label) {
  const scroller = document.getElementById(controller.scrollableId);
  if (!scroller) return;
  const isNew = !pin?.isConnected;
  if (isNew) {
    pin = document.createElement('div');
    pin.className = 'ovh-pin';
    pin.innerHTML = `<span class="ovh-pin-label"></span>${PIN_IMAGE}`;
  }
  if (pin.parentElement !== scroller) scroller.append(pin);
  const labelElement = pin.firstElementChild;
  if (labelElement.textContent !== label) labelElement.textContent = label;
  const scale = controller.scale();
  const origin = controller.getOpenspaceOrigin(scale);
  pin.style.left = `${origin.x + position.x * scale}px`;
  pin.style.top = `${origin.y + position.y * scale}px`;
  if (!isNew) return;
  revealPin(scroller);
  if (!isFollowing) {
    isFollowing = true;
    requestAnimationFrame(followMap);
  }
}

function removePin() {
  pin?.remove();
  pin = null;
  drag = null;
}

// 離席中のダイアログの裏や画面の外にあるときは、見えるところまでマップを動かす
function revealPin(scroller) {
  const view = scroller.getBoundingClientRect();
  const dialog = document.querySelector('.ovh-join') ?? document.querySelector(AWAY_BUTTON)?.closest('[role="dialog"]');
  if (!dialog) return;
  const cover = dialog.getBoundingClientRect();
  const isVisible = (box) =>
    box.left >= view.left && box.right <= view.right && box.top >= view.top && box.bottom <= view.bottom;
  const isCovered = (box) =>
    box.left < cover.right && box.right > cover.left && box.top < cover.bottom && box.bottom > cover.top;
  const box = pin.getBoundingClientRect();
  if (isVisible(box) && !isCovered(box)) return;
  // マップの端では動かせる量が限られるため、ダイアログの下・上・右・左の順に試す
  const centerX = (view.left + view.right) / 2;
  const centerY = (view.top + view.bottom) / 2;
  const spots = [
    [centerX, (cover.bottom + view.bottom) / 2],
    [centerX, (cover.top + view.top) / 2],
    [(cover.right + view.right) / 2, centerY],
    [(cover.left + view.left) / 2, centerY],
  ];
  for (const [x, y] of spots) {
    const now = pin.getBoundingClientRect();
    scroller.scrollBy({
      left: (now.left + now.right) / 2 - x,
      top: (now.top + now.bottom) / 2 - y,
      behavior: 'instant',
    });
    const moved = pin.getBoundingClientRect();
    if (isVisible(moved) && !isCovered(moved)) return;
  }
}

// ピンはマウスの操作を受け取らない。離席中は画面全体の幕に、作業中はマップに届いた操作のうち、
// ピンの上のものだけをドラッグとして扱う
const isOnMap = ({ target }) =>
  target instanceof HTMLElement && (target.matches(AWAY_BACKDROP) || Boolean(pin?.parentElement?.contains(target)));

let cursorElement = null;

function setCursor(element, cursor) {
  if (cursorElement && cursorElement !== element) cursorElement.style.cursor = '';
  cursorElement = cursor ? element : null;
  if (cursor || element) element.style.cursor = cursor;
}

function isOnPin(event) {
  if (!pin || !isOnMap(event)) return false;
  const box = pin.getBoundingClientRect();
  return (
    event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
  );
}

function startDrag(event) {
  if (event.button !== 0 || !isOnPin(event)) return;
  event.preventDefault();
  event.stopPropagation();
  const box = pin.getBoundingClientRect();
  // つかんだ場所と、ピンの先端とのずれ
  drag = { x: event.clientX - (box.left + box.right) / 2, y: event.clientY - box.bottom, position: null };
  pin.dataset.dragging = '';
}

function moveDrag(event) {
  if (!drag) {
    // ピンから外れたときだけ戻す。ovice が付けたカーソルには触れない
    if (isOnPin(event)) setCursor(event.target, 'grab');
    else if (cursorElement) setCursor(cursorElement, '');
    return;
  }
  // マップにも届くと、ovice がマップを動かす
  event.stopPropagation();
  const controller = window.ovice?.avatorController?.();
  if (!controller || !pin) return;
  if (isOnMap(event)) setCursor(event.target, 'grabbing');
  const point = controller.toPosition({ pageX: event.pageX - drag.x, pageY: event.pageY - drag.y });
  // マップの外には置けないようにする
  const { x, y } = controller.sanitizePosition(point);
  drag.position = { x: Math.round(x), y: Math.round(y) };
  update();
}

function stopClick(event) {
  event.preventDefault();
  event.stopPropagation();
}

function endDrag(event) {
  if (!drag) return;
  const { position } = drag;
  drag = null;
  delete pin?.dataset.dragging;
  event.stopPropagation();
  if (cursorElement) setCursor(cursorElement, '');
  // このあとのクリックがマップに届くと、ovice がその場所へ移動する
  window.addEventListener('click', stopClick, true);
  setTimeout(() => window.removeEventListener('click', stopClick, true), 0);
  if (event.type === 'pointercancel' || !position) return;
  if (document.querySelector(AWAY_BUTTON)) {
    returnPosition = position;
    // ovice は、ここで渡した位置に戻る
    window.ovice?.webrtc.update(position);
  } else {
    window.ovice?.move(position);
  }
  update();
}

// 戻った直後に元の位置に描かれたときは、選んだ位置まで動かす
function finishReturn(client, avatar) {
  if (!pendingReturn) return;
  if (Date.now() > pendingReturn.until) {
    pendingReturn = null;
    return;
  }
  if (!avatar?.hasPosition()) return;
  const { x, y } = pendingReturn.position;
  pendingReturn = null;
  const now = avatar.position();
  if (Math.hypot(now.x - x, now.y - y) > 1) client.move({ x, y });
}

function showSelf() {
  const client = window.ovice;
  const controller = client?.avatorController?.();
  if (!controller) {
    removePin();
    return;
  }
  const userId = String(client.userId());
  const avatar = controller.find(userId);
  const isAway = document.querySelector(AWAY_BUTTON) !== null;
  // 離席の通信から画面が切り替わるまでの間に消さないよう、戻ったときにだけ消す
  if (wasAway && !isAway) {
    if (returnPosition) pendingReturn = { position: returnPosition, until: Date.now() + RETURN_TIMEOUT_MS };
    awayPosition = null;
    returnPosition = null;
  }
  wasAway = isAway;
  const isConfirming = document.querySelector('.ovh-join') !== null;
  const label = `${isConfirming ? 'ここに入室します' : 'ここに戻ります'}\nドラッグで変更`;

  if (isAway) {
    // ovice が自分のアバターを描いているときは、重ねて出さない
    const isDrawn = avatar?.alpha() > 0 || controller.find(`away_${userId}`);
    const position = drag?.position ?? findAwayPosition(client);
    if (hidesAway && !isDrawn && position) {
      drawPin(controller, position, label);
    } else {
      removePin();
    }
    return;
  }
  finishReturn(client, avatar);
  if (avatar?.hasPosition() && isWorkingHidden(client)) {
    drawPin(controller, drag?.position ?? avatar.position(), label);
  } else {
    removePin();
  }
}

let canShowSelf = true;

function update() {
  patchAlpha();
  syncName();
  if (!canShowSelf) return;
  try {
    showSelf();
  } catch (error) {
    // ピンが出ないだけで、透明にする処理は続ける
    canShowSelf = false;
    removePin();
    console.warn('ovice-helper: 自分の位置を表示できませんでした', error);
  }
}

// 拡大やスクロールに遅れないよう、ピンが出ている間は描画のたびに合わせる
function followMap() {
  if (pin) update();
  isFollowing = pin !== null;
  if (isFollowing) requestAnimationFrame(followMap);
}

// detail は、透明にするもの（'away' と 'working'）を空白で区切った文字列
document.addEventListener('ovice-helper:hide-avatar', (event) => {
  const targets = event.detail.split(' ');
  hidesAway = targets.includes('away');
  hidesWorking = targets.includes('working');
  // 使わない人の ovice には触れないよう、頼まれてから用意する
  if (!isPrepared) {
    isPrepared = true;
    watchAwayRequests();
    // 入室やつなぎ直しのたびに window.ovice が作られるため、見張り続ける
    setInterval(update, 50);
    // ovice より先に受け取る
    window.addEventListener('pointerdown', startDrag, true);
    window.addEventListener('pointermove', moveDrag, true);
    window.addEventListener('pointerup', endDrag, true);
    window.addEventListener('pointercancel', endDrag, true);
  }
  update();
  window.ovice?.reapplyAlphaForOviceHelper?.();
  // 準備ができたことを、送り元に知らせる
  event.preventDefault();
});

// これから 10 秒の間に離席するとき、サーバーへ送る位置を 0 にする。
// ovice は、位置が 0 のときは離席中のアイコンを描かない。位置を外すだけでは、前に離席した位置が残ることがある。メンバー一覧には「離席中」と出る
document.addEventListener('ovice-helper:hide-away-icon', (event) => {
  const originalFetch = window.fetch;
  const restore = () => {
    if (window.fetch === fetchWithZeroPosition) window.fetch = originalFetch;
  };
  function fetchWithZeroPosition(input, init) {
    if (!String(input?.url ?? input).endsWith('/api/v1/workspaceUser/away/workspace')) {
      return originalFetch.call(this, input, init);
    }
    try {
      const body = JSON.stringify({ ...JSON.parse(init.body), position: { x: 0, y: 0 } });
      return originalFetch.call(this, input, { ...init, body });
    } catch {
      // 送る形が変わったときは、そのまま送る（アイコンは出る）
      return originalFetch.call(this, input, init);
    }
  }
  window.fetch = fetchWithZeroPosition;
  // 準備ができたことを、送り元に知らせる
  event.preventDefault();
  setTimeout(restore, 10000);
});
