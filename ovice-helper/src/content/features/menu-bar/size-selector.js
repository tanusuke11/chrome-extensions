// 吹き出しの大きさ（小・大）の選択

import { createElement } from '../../shared/dom.js';

// 大きさは px。ovice の吹き出しは幅 174、高さ 72 まで
const SIZES = [
  { label: '小', reaction: 24, font: 16, image: { width: 96, height: 40 } },
  { label: '大', reaction: 64, font: 28, image: { width: 174, height: 72 } },
];
const HIDE_DELAY_MS = 300;

// SIZES と同じ順の、小さい A と大きい A。選んでいるほうを目立たせる
const ICON = `
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path class="ovh-size-letter" d="M1.5 19L5 10l3.5 9M2.7 16h4.6"/>
    <path class="ovh-size-letter" d="M10.5 19L16.5 4l6 15M12.5 14h8"/>
  </svg>`;

let currentSize = SIZES[0];
let sizeButton = null;
let options = null;
let hideTimer = 0;

export const getSize = () => currentSize;

export function hideSizeOptions() {
  options?.removeAttribute('data-show');
}

// 選んでいる大きさを、アイコンと選択肢の両方に出す
function renderCurrentSize() {
  sizeButton.setAttribute('aria-label', `フキダシのサイズ設定（現在：${currentSize.label}）`);
  [sizeButton.querySelectorAll('.ovh-size-letter'), options.children].forEach((elements) => {
    [...elements].forEach((element, i) => element.toggleAttribute('data-selected', SIZES[i] === currentSize));
  });
  [...options.children].forEach((option) => {
    option.setAttribute('aria-pressed', String(option.hasAttribute('data-selected')));
  });
}

function showOptions() {
  clearTimeout(hideTimer);
  const rect = sizeButton.getBoundingClientRect();
  options.style.left = `${rect.left + rect.width / 2}px`;
  options.style.bottom = `${window.innerHeight - rect.top}px`;
  options.setAttribute('data-show', '');
}

// アイコンから選択肢へ移る途中で少し外れても、消えないようにする
function hideOptionsLater() {
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hideSizeOptions, HIDE_DELAY_MS);
}

function createOptions() {
  const buttons = SIZES.map((size) => {
    const button = createElement('button', { type: 'button', className: 'ovh-size-option' }, size.label);
    button.addEventListener('click', () => {
      currentSize = size;
      renderCurrentSize();
    });
    return button;
  });
  return createElement('div', { id: 'ovice-helper-size-selector', className: 'ovh-size-options' }, ...buttons);
}

export function createSizeButton() {
  sizeButton = createElement('button', { type: 'button', className: 'ovh-button', innerHTML: ICON });
  // メニューの枠で切り取られないように、選択肢は body の直下に出す
  options?.remove();
  options = createOptions();
  document.body.append(options);
  renderCurrentSize();

  [sizeButton, options].forEach((element) => {
    element.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') showOptions();
    });
    element.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') hideOptionsLater();
    });
  });
  sizeButton.addEventListener('click', (event) => {
    // マウスではホバーで開いているため、閉じない。タッチとキーボードでは開閉する
    if (event.pointerType !== 'mouse' && options.hasAttribute('data-show')) hideSizeOptions();
    else showOptions();
  });
  return sizeButton;
}
