// 入室時の動きの設定。
// 入室前は参加者が見えないため、「参加者を確認してから入室」では、アバターを透明にした離席中で先に入る。
// 離席中には入室後にしか切り替えられないので、作業中（周りの声が聞こえず、マイクもオフ）で入室し、すぐに離席する

import { STORAGE_KEYS } from '../../../shared/storage-keys.js';
import { createElement, onDomChange } from '../../shared/dom.js';
import { SELECTORS, fetchSpaceId, findReturnButton, goAway, isFocusMode, setFocusMode } from '../../shared/ovice-page.js';
import { hideAvatarWhileConfirming } from './avatar.js';

// 保存した設定を読み終えるまでは undefined
let entryAction;
let isObserving = false;
let handledPrompt = null;

/**
 * 入室前の確認。始めてから「入室する」を押すまで
 * wasWorking は、始める前から作業中だったか。hasJoined は、「入室する」を押したか
 * @type {{ spaceId: number, wasWorking: boolean, hasJoined?: boolean, step: 'entering' | 'leaving' | 'confirming', card: HTMLElement | null } | null}
 */
let confirmation = null;

// 確認中は ovice では離席中のため、再読み込みすると案内が出ず、普通の離席中の画面になる。
// 自分で離席したときと見分けて確認に戻れるよう、確認中のスペースと始めた時刻を残す。
// 作業中かどうかは確認のために書き換えるため、元の状態も残す
const CONFIRMING_KEY = 'ovice-helper:confirming-entry';
// ovice の離席中が続く時間
const AWAY_LIMIT_MS = 12 * 60 * 60 * 1000;
let isOpeningHandled = false;
let unfinished = null;

const spaceName = () => window.location.pathname.match(/^\/ws\/([^/]+)/)?.[1];

function rememberConfirming(wasWorking) {
  localStorage.setItem(CONFIRMING_KEY, JSON.stringify({ space: spaceName(), startedAt: Date.now(), wasWorking }));
}

const forgetConfirming = () => localStorage.removeItem(CONFIRMING_KEY);

/** @returns {{ startedAt: number, wasWorking?: boolean } | null} このスペースで、入室せずに終わった確認 */
function readConfirming() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIRMING_KEY));
    return saved?.space === spaceName() ? saved : null;
  } catch {
    return null;
  }
}

const findPrompt = () => document.querySelector(SELECTORS.entryPrompt);

function join() {
  confirmation.hasJoined = true;
  setFocusMode(confirmation.spaceId, false);
  // 離席できず作業中のままのときは、作業中を終えるだけで入室になる
  findReturnButton()?.click();
  updateConfirmation();
}

function createConfirmCard() {
  const button = createElement('button', { type: 'button', className: 'ovh-join-button', disabled: true }, '入室する');
  const card = createElement(
    'div',
    { className: 'ovh-join', attributes: { role: 'dialog', 'aria-label': '入室の確認' } },
    createElement(
      'p',
      {},
      '入室前の確認中です。ピンの位置に入室します。ピンはあなたにだけ見えていて、ドラッグで動かせます。周りの声は聞こえません。ユーザーリストには「離席中」と出ます。'
    ),
    button
  );
  // 押しやすいよう、バーのどこを押しても入室する。キーボードでは「入室する」を使う
  card.addEventListener('click', () => {
    if (!button.disabled) join();
  });
  return card;
}

function allowJoin(current) {
  current.step = 'confirming';
  const button = current.card.querySelector('button');
  button.disabled = false;
  button.focus();
  updateConfirmation();
}

async function leaveAndConfirm(current) {
  if (await goAway(current.spaceId)) {
    // 無音のルームに移り終えてから戻す。「入室する」を押したときに「応対可」になる
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setFocusMode(current.spaceId, false);
  }
  allowJoin(current);
}

// 離席中で開いたとき、前の確認の続きにする
async function resumeConfirmation() {
  if (!hideAvatarWhileConfirming(true)) return;
  const current = { spaceId: null, wasWorking: Boolean(unfinished.wasWorking), step: 'leaving', card: createConfirmCard() };
  confirmation = current;
  document.body.append(current.card);
  try {
    current.spaceId = await fetchSpaceId();
    // 離席してすぐに再読み込みすると、作業中のまま残っている
    setFocusMode(current.spaceId, false);
  } catch (error) {
    // 番号が分からなくても、入室はできる
    console.warn('ovice-helper: スペースの番号を読めませんでした', error);
  }
  allowJoin(current);
}

function updateConfirmation() {
  if (!confirmation || findPrompt()) return;
  if (confirmation.step === 'entering') {
    confirmation.step = 'leaving';
    confirmation.card = createConfirmCard();
    document.body.append(confirmation.card);
    leaveAndConfirm(confirmation);
  }
  if (confirmation.step === 'leaving' || findReturnButton() || isFocusMode(confirmation.spaceId)) return;
  // 入室したとき。ルームに入ったときや、ovice のメニューで戻したときも終える
  const { spaceId, wasWorking, hasJoined, card } = confirmation;
  card.remove();
  confirmation = null;
  forgetConfirming();
  // 前から作業中だった人は、作業中に戻す
  if (wasWorking && hasJoined && spaceId !== null) setFocusMode(spaceId, true);
  hideAvatarWhileConfirming(false);
}

async function handlePrompt(prompt) {
  if (entryAction === 'confirm') {
    try {
      const spaceId = await fetchSpaceId();
      if (!hideAvatarWhileConfirming(true)) throw new Error('アバターを透明にできません');
      // 確認の途中で再読み込みしたときの作業中は、確認のために切り替えたもの
      const wasWorking = unfinished ? Boolean(unfinished.wasWorking) : isFocusMode(spaceId);
      rememberConfirming(wasWorking);
      setFocusMode(spaceId, true);
      confirmation = { spaceId, wasWorking, step: 'entering', card: null };
    } catch (error) {
      // 確認なしで入室しないよう、ovice の案内を残す
      forgetConfirming();
      hideAvatarWhileConfirming(false);
      console.warn('ovice-helper: 入室前の確認を始められませんでした', error);
      return;
    }
  }
  if (prompt.isConnected && prompt.matches(SELECTORS.continueInBrowserButton)) prompt.click();
  updateConfirmation();
}

function update() {
  updateConfirmation();
  if (entryAction === undefined) return;
  const prompt = findPrompt();
  // 開いてから最初に出た画面で、一度だけ決める。あとから自分で離席したときは、ovice の画面のままにする
  if (!isOpeningHandled && (prompt || findReturnButton())) {
    isOpeningHandled = true;
    unfinished = readConfirming();
    const isRecent = unfinished && Date.now() - unfinished.startedAt < AWAY_LIMIT_MS;
    if (!prompt && entryAction === 'confirm' && isRecent) resumeConfirmation();
    else forgetConfirming();
  }
  // 案内が出たときの設定で、一度だけ動かす。別のタブで設定を変えても、待っている画面は入室させない
  if (!prompt || prompt === handledPrompt) return;
  handledPrompt = prompt;
  if (entryAction !== 'none') handlePrompt(prompt);
}

/** @type {import('./index.js').Choice} */
export const actionOnEntry = {
  key: STORAGE_KEYS.entryAction,
  defaultValue: 'confirm',
  label: '入室時の動き',
  options: [
    {
      value: 'confirm',
      label: 'デスクトップアプリの案内を省略し、参加者を確認してから入室',
      note: '入室前に、スペースの参加者を確認できます。「入室する」を押すまで、あなたのアバターはほかの人のマップに表示されず、周りの声も聞こえません。入室する位置は、自分のマップにだけピンで出ます。ドラッグで変えられます。ユーザーリストには「離席中」と出ます。',
    },
    {
      value: 'immediate',
      label: 'デスクトップアプリの案内を省略し、すぐに入室',
      note: '入室直後に音が鳴らないときは、画面を一度クリックしてください。',
    },
    { value: 'none', label: '何もしない', note: 'デスクトップアプリの案内を表示します。' },
  ],
  apply(action) {
    entryAction = action;
    if (isObserving) {
      update();
      return;
    }
    isObserving = true;
    // 案内が見える時間を短くするため、まとめずにすぐ確かめる
    onDomChange(update, { delay: 0 });
  },
};
