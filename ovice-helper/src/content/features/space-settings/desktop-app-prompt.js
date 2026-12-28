// 入室時に出るデスクトップアプリの案内を省き、「ブラウザでの利用を継続」を自動で選ぶ

import { STORAGE_KEYS } from '../../../shared/storage-keys.js';
import { onDomChange } from '../../shared/dom.js';
import { SELECTORS } from '../../shared/ovice-page.js';

let isEnabled = false;
let isObserving = false;
let pressedButton = null;

function continueInBrowser() {
  if (!isEnabled) return;
  const button = document.querySelector(SELECTORS.continueInBrowserButton);
  // 押しても閉じないときに押し続けないよう、同じボタンは一度だけ押す
  if (!button || button === pressedButton) return;
  pressedButton = button;
  button.click();
}

/** @type {import('./index.js').Toggle} */
export const desktopAppPrompt = {
  key: STORAGE_KEYS.skipDesktopAppPrompt,
  defaultValue: true,
  label: 'デスクトップアプリの案内を省略',
  note: '入室時の案内を出さず、「ブラウザでの利用を継続」を自動で選びます。入室直後に音が鳴らないときは、画面を一度クリックしてください。',
  apply(enabled) {
    isEnabled = enabled;
    if (isObserving) {
      continueInBrowser();
      return;
    }
    isObserving = true;
    // 案内が見える前に押すため、まとめずにすぐ確かめる
    onDomChange(continueInBrowser, { delay: 0 });
  },
};
