// 画面下のメニューバーに、サイズの選択・入力欄・リアクションのボタンを足す

import { createElement, onDomChange } from '../../shared/dom.js';
import { SELECTORS, findMenuBar } from '../../shared/ovice-page.js';
import { messageSound } from '../reactions/message-sound.js';
import { reactionStore } from '../reactions/store.js';
import { createComposer } from './composer.js';
import { createReactionButton } from './reaction-button.js';
import { createSizeButton, hideSizeOptions } from './size-selector.js';
import { hideTooltip } from './tooltip.js';

// メニューバーに足した部品の目印
const ITEM_CLASS = 'ovh-item';

const MENU_BAR_STYLE = {
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  alignItems: 'center',
  overflow: 'visible',
  maxWidth: 'calc(100vw - 32px)',
};

const createDivider = () => createElement('div', { className: 'ovh-divider' });

function append(menuBar, ...elements) {
  elements.forEach((element) => element.classList.add(ITEM_CLASS));
  menuBar.append(...elements);
}

function renderReactions() {
  const menuBar = findMenuBar();
  if (!menuBar?.querySelector(`.${ITEM_CLASS}`)) return;
  menuBar.querySelectorAll('.ovh-reaction').forEach((button) => button.remove());
  append(menuBar, ...reactionStore.items.filter((item) => item.visible).map(createReactionButton));
}

// ovice がメニューを作り直すと足した部品も消えるため、今のメニューになければ足す
function mount() {
  const menuBar = findMenuBar();
  if (menuBar?.querySelector(`.${ITEM_CLASS}`)) return;
  hideTooltip();
  hideSizeOptions();
  if (!menuBar) return;

  // 画面幅に収まらないときは、隠れないように折り返す
  // クラスを足すと ovice の描き直しで消えるため、style で指定する
  menuBar.parentElement.style.maxWidth = 'calc(100vw - 24px)';
  Object.assign(menuBar.style, MENU_BAR_STYLE);
  [SELECTORS.statusMenuButton, SELECTORS.reactionsMenuButton].forEach((selector) => {
    menuBar.querySelector(selector)?.addEventListener('click', hideSizeOptions);
  });
  append(menuBar, createDivider(), createSizeButton(), ...createComposer(), createDivider());
  renderReactions();
}

export async function start() {
  await Promise.all([reactionStore.ready, messageSound.ready]);
  reactionStore.subscribe(renderReactions);
  onDomChange(mount);
}
