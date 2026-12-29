// 離席中のダイアログを半透明にして、後ろのスペースを見えるようにする。文字やボタンは透かさない

import { STORAGE_KEYS } from '../../../shared/storage-keys.js';
import { AWAY_BACKDROP, AWAY_DIALOG } from '../../shared/ovice-page.js';

const styleSheet = new CSSStyleSheet();

// !important は、ovice の指定と表示のアニメーションより優先するために付ける
const CSS = `
  ${AWAY_DIALOG} { background-color: rgb(255 255 255 / 0.5) !important; transition: background-color 0.15s; }
  ${AWAY_BACKDROP} { opacity: 0.5 !important; }
  /* 読むときと離席メモを書いている間は、元の濃さにする */
  ${AWAY_DIALOG}:is(:hover, :has(textarea:focus)) { background-color: white !important; }`;

/** @type {import('./index.js').Toggle} */
export const translucentAwayDialog = {
  key: STORAGE_KEYS.translucentAwayDialog,
  defaultValue: true,
  label: '離席中のダイアログを半透明にする',
  note: '「一時的にスペースから離席しています。」の白い背景と、後ろを暗くする幕を薄くします。文字やボタンはそのままです。マウスを載せている間は、白い背景に戻ります。',
  apply(enabled) {
    styleSheet.replaceSync(enabled ? CSS : '');
    if (!document.adoptedStyleSheets.includes(styleSheet)) document.adoptedStyleSheets.push(styleSheet);
  },
};
