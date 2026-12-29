// 入室時の動きの設定。案内の省略（自動入室）とステータスは、別々に選べる。
// 通常以外を選んだ人が通常の状態で入室しないよう、入室前に集中モードにしてから案内を閉じる。
// 離席中には入室後にしか切り替えられないため、いったん集中モードで入室し、すぐに離席する

import { STORAGE_KEYS } from '../../../shared/storage-keys.js';
import { createElement, onDomChange } from '../../shared/dom.js';
import { SELECTORS, fetchSpaceId, goAway, isFocusMode, setFocusMode } from '../../shared/ovice-page.js';

// 保存した設定を読み終えるまでは undefined。両方を読み終えるまで何もしない
let skipsPrompt;
let entryStatus;
let isObserving = false;
let handledPrompt = null;
// 集中モードにしたスペースの番号。「参加する」を出し終えたら null に戻す
let focusSpaceId = null;
let joinCard = null;
let isWaitingToGoAway = false;
let isGoingAway = false;

const findPrompt = () => document.querySelector(SELECTORS.entryPrompt);

function createJoinCard() {
  const button = createElement('button', { type: 'button', className: 'ovh-join-button' }, '参加する');
  button.addEventListener('click', () => {
    setFocusMode(focusSpaceId, false);
    updateJoinCard();
  });
  return createElement(
    'div',
    { className: 'ovh-join', attributes: { role: 'status' } },
    createElement('p', {}, '集中モード（半透明）で入室しています。周りの声は聞こえず、マイクもオフです。'),
    button
  );
}

async function goAwayAfterEntry() {
  const spaceId = focusSpaceId;
  const isAway = await goAway(spaceId);
  // 離席できなかったときは、集中モードのまま「参加する」を出す
  if (isAway) {
    // 無音のルームに移り終えてから戻す。「スペースにもどる」を押したときに通常の状態になる
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setFocusMode(spaceId, false);
  }
}

function updateJoinCard() {
  if (focusSpaceId === null || findPrompt()) return;
  if (isWaitingToGoAway) {
    isWaitingToGoAway = false;
    isGoingAway = true;
    goAwayAfterEntry().finally(() => {
      isGoingAway = false;
      updateJoinCard();
    });
  }
  if (isGoingAway) return;
  if (!isFocusMode(focusSpaceId)) {
    // ovice のメニューで戻したときや、ルームに入って集中モードが終わったときも消す
    joinCard?.remove();
    joinCard = null;
    focusSpaceId = null;
  } else if (!joinCard) {
    joinCard = createJoinCard();
    document.body.append(joinCard);
  }
}

async function handlePrompt(prompt) {
  if (entryStatus !== 'available') {
    try {
      const spaceId = await fetchSpaceId();
      setFocusMode(spaceId, true);
      focusSpaceId = spaceId;
      isWaitingToGoAway = entryStatus === 'away';
    } catch (error) {
      // 通常の状態で自動入室しないよう、ovice の案内を残す
      console.warn('ovice-helper: 入室時のステータスを変えられませんでした', error);
      return;
    }
  }
  if (skipsPrompt && prompt.isConnected && prompt.matches(SELECTORS.continueInBrowserButton)) prompt.click();
  updateJoinCard();
}

function update() {
  updateJoinCard();
  if (skipsPrompt === undefined || entryStatus === undefined) return;
  const prompt = findPrompt();
  // 案内が出たときの設定で、一度だけ動かす。別のタブで設定を変えても、待っている画面は入室させない
  if (!prompt || prompt === handledPrompt) return;
  handledPrompt = prompt;
  handlePrompt(prompt);
}

function start() {
  if (isObserving) {
    update();
    return;
  }
  isObserving = true;
  // 案内が見える時間を短くするため、まとめずにすぐ確かめる
  onDomChange(update, { delay: 0 });
}

/** @type {import('./index.js').Toggle} */
export const desktopAppPrompt = {
  key: STORAGE_KEYS.skipDesktopAppPrompt,
  defaultValue: false,
  label: 'デスクトップアプリの案内を省略',
  note: 'スペースを開くと、案内を出さずにすぐ入室します。入室直後に音が鳴らないときは、画面を一度クリックしてください。',
  apply(enabled) {
    skipsPrompt = enabled;
    start();
  },
};

/** @type {import('./index.js').Choice} */
export const statusOnEntry = {
  key: STORAGE_KEYS.entryStatus,
  defaultValue: 'available',
  label: '入室時のステータス',
  options: [
    { value: 'available', label: '通常', note: 'ovice の元の動きのまま入室します。' },
    {
      value: 'focus',
      label: '集中モード',
      note: '半透明のアイコンで入室します。周りの声は聞こえず、マイクもオフです。「参加する」を押すと、通常の状態に戻ります。',
    },
    {
      value: 'away',
      label: '離席中（マップにアイコンを出さない）',
      note: '集中モードで入室し、すぐに離席します。周りの声は聞こえません。メンバー一覧には「離席中」と出ます。「スペースにもどる」を押すと、通常の状態に戻ります。',
    },
  ],
  apply(status) {
    entryStatus = status;
    start();
  },
};
