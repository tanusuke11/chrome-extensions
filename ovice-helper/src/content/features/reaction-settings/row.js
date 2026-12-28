// 設定画面の、リアクション 1 つ分の行

import { describeReaction, isCustom } from '../reactions/catalog.js';
import { enableSorting } from './drag-sort.js';
import { ICONS } from './icons.js';
import { createSoundPicker } from './sound-picker.js';

/**
 * @param {object} item
 * @param {{ onUpdate: (patch: object) => void, onRemove: () => void, onSort: () => void, onMessage: (text: string) => void }} handlers
 */
export function createRow(item, { onUpdate, onRemove, onSort, onMessage }) {
  const { name, icon } = describeReaction(item);
  const row = document.createElement('div');
  row.className = 'ovh-row';
  row.dataset.id = item.id;
  row.innerHTML = `
    <button type="button" class="ovh-handle" title="ドラッグして並べ替え（↑↓ キーでも移動）">${ICONS.grip}</button>
    <img class="ovh-row-image" alt="">
    <div class="ovh-cell"><button type="button" role="switch" class="ovh-switch"></button></div>
    <div class="ovh-cell"><button type="button" class="ovh-trash">${ICONS.trash}</button></div>`;
  const find = (selector) => row.querySelector(selector);
  const handle = find('.ovh-handle');
  const image = find('.ovh-row-image');
  const toggle = find('.ovh-switch');
  const trash = find('.ovh-trash');

  // 名前は登録したファイル名を含むため、HTML に埋め込まず属性として入れる
  handle.setAttribute('aria-label', `${name}を並べ替え`);
  toggle.setAttribute('aria-label', `${name}をリアクションバーに表示`);
  trash.setAttribute('aria-label', `${name}を削除`);
  image.src = icon;
  image.title = name;
  toggle.setAttribute('aria-checked', String(item.visible));

  image.after(
    createSoundPicker({ name, value: item.sound, onMessage, onChange: (sound) => onUpdate({ sound }) })
  );
  toggle.addEventListener('click', () => {
    const visible = toggle.getAttribute('aria-checked') !== 'true';
    toggle.setAttribute('aria-checked', String(visible));
    onUpdate({ visible });
  });
  trash.addEventListener('click', () => {
    // 登録した画像は元に戻せないため、確かめてから消す
    if (isCustom(item) && !window.confirm(`「${name}」を削除しますか？登録した画像は元に戻せません。`)) return;
    onRemove();
  });
  enableSorting(handle, row, onSort);
  return row;
}
