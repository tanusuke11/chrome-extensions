// ovice の画面と保存データに依存するところ。ovice の作りが変わったら、まずここを直す

export const SELECTORS = {
  statusMenuButton: '[aria-label="status-menu"]',
  reactionsMenuButton: '[aria-label="reactions-menu"]',
  settingsButton: 'button[aria-label="settings"]',
  // タブの目印は styles/onboarding.css にも書いてある
  reactionSettingsTab: '[data-testid="reaction-settings"]',
  spaceSettingsTab: '[data-testid="space-settings"]',
  // 設定画面の中身を見分ける目印。利用者の権限によって片方しか出ないことがある
  reactionSettingsContent: '[data-testid="personal-custom-reaction-title"], [data-testid="pinned-reactions-section"]',
  spaceSettingsContent: '[data-testid="show-menubar"], [data-testid="show-header"]',
  settingsScroller: '.overflow-y-auto',
  continueInBrowserButton: '[data-testid="continue-in-web"]',
  returnFromAwayButton: '[data-testid="back-from-break-button"]',
  // 入室前に出る画面。デスクトップアプリの案内か、案内が出ないときの「クリックして入室」
  entryPrompt: '[data-testid="continue-in-web"], [data-testid="click-to-start"]',
};

/** 離席中のダイアログと、その後ろで画面全体を暗くする幕 */
export const AWAY_DIALOG = `[role='dialog']:has(${SELECTORS.returnFromAwayButton})`;
export const AWAY_BACKDROP = `[aria-hidden='true']:has(+ [role='dialog'] ${SELECTORS.returnFromAwayButton})`;

/** 画面下のメニューバー。ovice が作り直すことがあるため、使うたびに探す */
export const findMenuBar = () => document.querySelector(SELECTORS.statusMenuButton)?.parentElement ?? null;

/** 吹き出しを送る。実際の送信は page/bridge.js が行う */
export function sendMessage(html) {
  document.dispatchEvent(new CustomEvent('ovice-helper:send-message', { detail: html }));
}

function readLocalStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

/** 「オーディオ設定」で選んだスピーカーと音量 */
export const readDeviceSettings = () => readLocalStorage('deviceSettings') ?? {};

/** 最後にいた場所。全タブで共有される */
export const readAvatarPosition = () => readLocalStorage('avatar-position');

/**
 * ミーティングルームの中か。中では、送った文字は吹き出しにならず、暗い背景に重なって出る。
 * マップ上のミーティングスペースでは白い吹き出しにも出るため、含めない
 */
export function isInMeetingRoom(saved = readAvatarPosition(), pathname = window.location.pathname) {
  const space = pathname.match(/^\/ws\/([^/]+)/)?.[1];
  return Boolean(space && saved?.domain === space && saved.position?.roomId);
}

// ovice がスペースの情報を読んだ URL。読み終えるまでは記録に出ない
function findSpaceInfoUrl() {
  const names = [window.location.pathname.match(/^\/ws\/([^/]+)/)?.[1], window.location.hostname.split('.')[0]];
  return performance
    .getEntriesByType('resource')
    .map(({ name }) => new URL(name))
    .findLast((url) => url.pathname.endsWith('/api/v2/workspaces') && names.includes(url.searchParams.get('domain')));
}

/**
 * 今のスペースの番号。画面には出ないため、ovice と同じ URL を読み直す
 * @returns {Promise<number>}
 */
export async function fetchSpaceId() {
  let url = findSpaceInfoUrl();
  for (let i = 0; !url && i < 50; i++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    url = findSpaceInfoUrl();
  }
  if (!url) throw new Error('スペースの情報の URL が見つかりません');
  const response = await fetch(url, { credentials: 'omit' });
  const id = (await response.json())?.data?.[0]?.id;
  if (typeof id !== 'number') throw new Error('スペースの番号が見つかりません');
  return id;
}

// 集中モードにしているスペースの番号の一覧。半透明の表示・マイク・周りの声は、ovice がこれを見て切り替える
const FOCUS_MODE_KEY = 'space_busy';

function readFocusSpaceIds() {
  const ids = readLocalStorage(FOCUS_MODE_KEY);
  return Array.isArray(ids) ? ids : [];
}

export const isFocusMode = (spaceId) => readFocusSpaceIds().includes(spaceId);

// storage イベントは同じタブには届かないため、代わりに送って ovice に読み直させる
function writeLocalStorage(key, value) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  window.dispatchEvent(new StorageEvent('storage', { key }));
}

export function setFocusMode(spaceId, enabled) {
  const others = readFocusSpaceIds().filter((id) => id !== spaceId);
  writeLocalStorage(FOCUS_MODE_KEY, JSON.stringify(enabled ? [...others, spaceId] : others));
}

// 離席する前に確かめる画面を出すか
const CONFIRM_AWAY_KEY = 'confirm-away';

/**
 * 自分のアバターをマップで透明にする。実際の処理は page/bridge.js が行う
 * @param {{ away: boolean, working: boolean }} targets 離席中と作業中のそれぞれで、透明にするか
 * @returns {boolean} 切り替えられたか。拡張機能を読み込み直す前など、page/bridge.js が古いと false
 */
export function hideAvatar({ away, working }) {
  const detail = [away && 'away', working && 'working'].filter(Boolean).join(' ');
  const isDone = !document.dispatchEvent(new CustomEvent('ovice-helper:hide-avatar', { detail, cancelable: true }));
  if (!isDone) console.warn('ovice-helper: page/bridge.js が古いため動きません。拡張機能を読み込み直してください');
  return isDone;
}

/**
 * 離席中にする。ovice のショートカット（Shift + A）を代わりに押す。
 * 入室してメニューバーが出るまで効かないため、離席中の画面が出るまで繰り返す。
 * ミーティングルームの中では別の操作（一時退席）になるため、押さない。入ると集中モードも終わる
 * @param {number} spaceId 集中モードで入室したスペース
 * @returns {Promise<boolean>} 離席中になったか
 */
export async function goAway(spaceId) {
  const isAway = () => document.querySelector(SELECTORS.returnFromAwayButton) !== null;
  // 返事がないときは、マップにアイコンを残さないよう離席しない
  if (document.dispatchEvent(new CustomEvent('ovice-helper:hide-away-icon', { cancelable: true }))) {
    console.warn('ovice-helper: page/bridge.js が古いため離席しません。拡張機能を読み込み直してください');
    return false;
  }
  const confirmAway = localStorage.getItem(CONFIRM_AWAY_KEY);
  writeLocalStorage(CONFIRM_AWAY_KEY, 'false');
  try {
    for (let i = 0; i < 40 && !isAway(); i++) {
      if (isInMeetingRoom() || !isFocusMode(spaceId)) break;
      // 通信の返事を待つ間に重ねて押さないよう、1 秒ごとにする
      if (i % 5 === 0 && findMenuBar()) {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'A', code: 'KeyA', shiftKey: true, bubbles: true }));
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    return isAway();
  } finally {
    writeLocalStorage(CONFIRM_AWAY_KEY, confirmAway);
  }
}
