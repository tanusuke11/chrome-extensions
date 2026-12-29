// 自分のアバターを透明にする設定。入室前の確認の間は、設定に関係なく透明にする

import { STORAGE_KEYS } from '../../../shared/storage-keys.js';
import { hideAvatar } from '../../shared/ovice-page.js';

let hidesAway = false;
let hidesWorking = false;
let isConfirmingEntry = false;
let isUsed = false;

function update() {
  const away = hidesAway || isConfirmingEntry;
  const working = hidesWorking || isConfirmingEntry;
  // 一度も使っていなければ、ovice の処理に触れない
  if (!away && !working && !isUsed) return true;
  isUsed = true;
  return hideAvatar({ away, working });
}

/** @returns {boolean} 切り替えられたか */
export function hideAvatarWhileConfirming(isConfirming) {
  isConfirmingEntry = isConfirming;
  return update();
}

/** @type {import('./index.js').Toggle} */
export const transparentAwayAvatar = {
  key: STORAGE_KEYS.transparentAwayAvatar,
  defaultValue: true,
  label: '離席中のアバターを透明にする',
  note: 'ほかの人のマップに、自分のアバターが表示されなくなります。自分のマップにだけ、戻る位置のピンが出ます。ピンをドラッグすると、戻る位置を変えられます。離席メモもマップには表示されませんが、どちらもユーザーリストには出ます。離席中にオンにしたときは、次に離席したときから変わります。',
  apply(enabled) {
    hidesAway = enabled;
    update();
  },
};

/** @type {import('./index.js').Toggle} */
export const transparentWorkingAvatar = {
  key: STORAGE_KEYS.transparentWorkingAvatar,
  defaultValue: false,
  label: '作業中のアバターを透明にする',
  note: 'ほかの人のマップに、自分のアバターが表示されなくなります。自分のマップにだけ、戻る位置のピンが出ます。ピンのドラッグかマップのクリックで、位置を変えられます。オンの間、ほかの人のユーザーリストには「作業中」ではなく「応対可」と出ます。',
  apply(enabled) {
    hidesWorking = enabled;
    update();
  },
};
