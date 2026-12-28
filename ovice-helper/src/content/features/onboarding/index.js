// 1.3.5 より前から更新した人に、リアクションバーと入室時の動きの変更を一度だけ案内する

import { STORAGE_KEYS } from '../../../shared/storage-keys.js';
import { iconUrl } from '../../shared/assets.js';
import { createElement, placeHorizontally } from '../../shared/dom.js';
import { loadValue, onValueChange, removeValue } from '../../shared/storage.js';
import { openReactionSettings } from '../reaction-settings/index.js';
import { PRESETS } from '../reactions/catalog.js';

const PLACE_INTERVAL_MS = 500;

let guide = null;
let timer = 0;

function hide() {
  clearInterval(timer);
  window.removeEventListener('resize', place);
  guide?.remove();
  guide = null;
}

function dismiss() {
  hide();
  removeValue(STORAGE_KEYS.showOnboarding).catch((error) =>
    console.warn('ovice-helper: 案内の状態を保存できませんでした', error)
  );
}

function createGuide() {
  const root = createElement('div', {
    id: 'ovice-helper-guide',
    className: 'ovh-guide',
    attributes: { role: 'dialog', 'aria-label': 'ovice helper からのお知らせ' },
  });
  const hiddenIcons = PRESETS.filter((preset) => !preset.visible)
    .map(({ icon, name }) => `<img src="${iconUrl(icon)}" alt="${name}">`)
    .join('');
  root.innerHTML = `
    <p class="ovh-guide-title">リアクションを選べるようになりました</p>
    <p>よく使う順に並べ替え、次のリアクションは最初は非表示にしました。</p>
    <div class="ovh-guide-icons">${hiddenIcons}</div>
    <p>「リアクション設定」の「ovice helper」で、いつでも表示に戻せます。並べ替えや、好きな画像の追加もできます。</p>
    <p class="ovh-guide-title ovh-guide-title--next">入室時のアプリの案内を省きます</p>
    <p>デスクトップアプリの案内を出さず、「ブラウザでの利用を継続」を自動で選びます。止めるときは、「スペース設定」の「ovice helper」でオフにしてください。</p>
    <div class="ovh-guide-actions">
      <button type="button" class="ovh-guide-close">閉じる</button>
      <button type="button" class="ovh-guide-open">リアクション設定を開く</button>
    </div>`;
  root.querySelector('.ovh-guide-close').addEventListener('click', dismiss);
  root.querySelector('.ovh-guide-open').addEventListener('click', () => {
    dismiss();
    openReactionSettings();
  });
  return root;
}

// リアクションバーの上に置く。バーがまだないときは、出るまで待つ
function place() {
  const buttons = document.querySelectorAll('.ovh-reaction');
  if (buttons.length === 0) {
    guide?.remove();
    return;
  }
  guide ??= createGuide();
  if (!guide.isConnected) document.body.append(guide);
  const first = buttons[0].getBoundingClientRect();
  const last = buttons[buttons.length - 1].getBoundingClientRect();
  // 折り返して 2 行になったときは、先頭のボタンを指す
  placeHorizontally(guide, (first.left + (first.top === last.top ? last.right : first.right)) / 2);
  guide.style.bottom = `${window.innerHeight - first.top + 14}px`;
}

function show() {
  hide();
  // バーの位置は画面幅や表示数で変わるため、出している間は繰り返し合わせる
  timer = setInterval(place, PLACE_INTERVAL_MS);
  window.addEventListener('resize', place);
  place();
}

export async function start() {
  // ほかのタブで閉じたときは、こちらも閉じる
  onValueChange(STORAGE_KEYS.showOnboarding, (value) => (value ? show() : hide()));
  if (await loadValue(STORAGE_KEYS.showOnboarding)) show();
}
