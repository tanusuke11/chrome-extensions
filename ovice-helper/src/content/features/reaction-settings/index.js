// 「リアクション設定」に出す「ovice helper」の欄

import { waitForElement } from '../../shared/dom.js';
import { SELECTORS } from '../../shared/ovice-page.js';
import { mountSettingsSection } from '../../shared/settings-section.js';
import { messageSound } from '../reactions/message-sound.js';
import { reactionStore } from '../reactions/store.js';
import { ICONS } from './icons.js';
import { IMAGE_TYPES, createCustomReaction } from './image-import.js';
import { createRow } from './row.js';
import { createSoundPicker } from './sound-picker.js';

const SECTION_ID = 'ovice-helper-settings';
const MAX_CUSTOM_REACTIONS = 20;

function createSection() {
  const root = document.createElement('section');
  root.id = SECTION_ID;
  root.className = 'ovh-settings';
  root.innerHTML = `
    <div class="ovh-settings-header">
      <p class="ovh-settings-title">ovice helper</p>
      <button type="button" class="ovh-add" aria-label="ovice helper にリアクションを追加" title="対応形式：JPEG, PNG, SVG, GIF（GIF は 500KB まで）">${ICONS.add}</button>
    </div>
    <p class="ovh-settings-description">リアクションバーのリアクションを追加・編集・削除できます。左のつまみをドラッグすると、並び順を変えられます。</p>
    <p class="ovh-settings-message" role="alert"></p>
    <div class="ovh-message-sound"><p>テキスト・画像を送ったときの音</p></div>
    <div class="ovh-columns"><span></span><span></span><span>音</span><span>表示</span><span>削除</span></div>
    <div class="ovh-rows"></div>
    <button type="button" class="ovh-restore" hidden>削除した初期リアクションを元に戻す</button>
    <input type="file" accept="${IMAGE_TYPES.join(',')}" hidden>`;
  const rows = root.querySelector('.ovh-rows');
  const message = root.querySelector('.ovh-settings-message');
  const messageSoundRow = root.querySelector('.ovh-message-sound');
  const restore = root.querySelector('.ovh-restore');
  const fileInput = root.querySelector('input');

  const showMessage = (text) => {
    message.textContent = text;
  };
  const save = async (saving) => {
    try {
      await saving;
    } catch (error) {
      console.warn('ovice-helper: 設定を保存できませんでした', error);
      showMessage('設定を保存できませんでした。ページを再読み込みして、もう一度お試しください。');
    }
  };
  const renderMessageSound = () => {
    messageSoundRow.querySelector('.ovh-sound')?.remove();
    messageSoundRow.append(
      createSoundPicker({
        name: 'テキスト・画像を送ったとき',
        value: messageSound.value,
        onMessage: showMessage,
        onChange: (sound) => save(messageSound.set(sound)),
      })
    );
  };
  const renderRows = () => {
    rows.replaceChildren(
      ...reactionStore.items.map((item) =>
        createRow(item, {
          onMessage: showMessage,
          onUpdate: (patch) => save(reactionStore.update(item.id, patch)),
          onSort: () => save(reactionStore.reorder([...rows.children].map((row) => row.dataset.id))),
          onRemove: () => {
            showMessage('');
            save(reactionStore.remove(item.id));
            renderRows();
          },
        })
      )
    );
    restore.hidden = !reactionStore.hasRemovedPresets;
  };
  const render = () => {
    renderMessageSound();
    renderRows();
  };
  const addReaction = async (file) => {
    showMessage('');
    try {
      if (reactionStore.customCount >= MAX_CUSTOM_REACTIONS) {
        throw new Error(`追加できるのは ${MAX_CUSTOM_REACTIONS} 個までです。`);
      }
      const reaction = await createCustomReaction(file);
      save(reactionStore.add(reaction));
      renderRows();
      rows.lastElementChild.scrollIntoView({ block: 'nearest' });
    } catch (error) {
      showMessage(error.message);
    }
  };

  root.querySelector('.ovh-add').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const [file] = fileInput.files;
    if (file) await addReaction(file);
    fileInput.value = '';
  });
  restore.addEventListener('click', () => {
    save(reactionStore.restorePresets());
    renderRows();
  });
  render();
  renderCurrentSection = render;
  return root;
}

// 開いている欄を描き直す。ほかのタブで変わったときに使う
let renderCurrentSection = () => {};

export async function start() {
  await Promise.all([reactionStore.ready, messageSound.ready]);
  reactionStore.subscribe(({ external }) => {
    if (external) renderCurrentSection();
  });
  messageSound.subscribe(() => renderCurrentSection());
  mountSettingsSection({ contentSelector: SELECTORS.reactionSettingsContent, create: createSection });
}

/** ovice の設定画面を開き、「ovice helper」の欄まで移動する */
export async function openReactionSettings() {
  const findTab = () => document.querySelector(SELECTORS.reactionSettingsTab);
  if (!findTab()) document.querySelector(SELECTORS.settingsButton)?.click();
  (await waitForElement(findTab))?.click();
  const section = await waitForElement(() => document.getElementById(SECTION_ID));
  section?.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
