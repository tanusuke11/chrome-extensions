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
};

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
