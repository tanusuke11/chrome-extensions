// テキストと画像の入力欄。あとから入力したほうを送る

import { iconUrl } from '../../shared/assets.js';
import { createElement } from '../../shared/dom.js';
import { readAsDataUrl } from '../../shared/files.js';
import { isInMeetingRoom, sendMessage } from '../../shared/ovice-page.js';
import { messageSound } from '../reactions/message-sound.js';
import { getDisplayedLines } from './displayed-lines.js';
import { buildImageMessage, buildTextMessage } from './message.js';
import { getSize } from './size-selector.js';
import { attachTooltip } from './tooltip.js';

/** @returns {HTMLElement[]} メニューバーに並べる部品 */
export function createComposer() {
  const textarea = createElement('textarea', { className: 'ovh-text' });
  const textBox = createElement('div', { className: 'ovh-text-box' }, textarea);
  const preview = createElement('img', { alt: '' });
  const imageButton = createElement(
    'button',
    { type: 'button', className: 'ovh-image-button', attributes: { 'aria-label': '画像を選択' } },
    createElement('span', { className: 'ovh-image-preview' }, preview)
  );
  const fileInput = createElement('input', { type: 'file', accept: 'image/*', hidden: true });
  const sendButton = createElement(
    'button',
    { type: 'button', className: 'ovh-button', attributes: { 'aria-label': 'テキスト・画像を送信' } },
    createElement('img', { src: iconUrl('send-message.png'), width: 24, height: 24, alt: '' })
  );
  attachTooltip(textBox, 'Ctrl / ⌘ + Enter でテキスト送信');
  attachTooltip(imageButton, '画像を選択');
  attachTooltip(sendButton, 'テキスト・画像を送信');

  const hasImage = () => preview.hasAttribute('src');
  const send = () => {
    const options = { size: getSize(), sound: messageSound.value, outlined: isInMeetingRoom() };
    sendMessage(hasImage() ? buildImageMessage(preview, options) : buildTextMessage(textarea.value, getDisplayedLines(textarea), options));
  };

  textarea.addEventListener('input', () => {
    textarea.classList.add('ovh-text--active');
    preview.removeAttribute('src');
    fileInput.value = '';
  });
  textarea.addEventListener('keydown', (event) => {
    // 日本語の変換を確定する Enter では送らない
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.isComposing) return;
    event.preventDefault();
    send();
  });
  imageButton.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const [file] = fileInput.files;
    if (!file?.type.startsWith('image/')) return;
    preview.src = await readAsDataUrl(file);
    textarea.classList.remove('ovh-text--active');
  });
  sendButton.addEventListener('click', send);

  return [fileInput, textBox, imageButton, sendButton];
}
