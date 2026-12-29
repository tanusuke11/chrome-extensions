// 「スペース設定」に出す「ovice helper」の欄。設定を足すときは SETTINGS に加える

import { SELECTORS } from '../../shared/ovice-page.js';
import { mountSettingsSection, openSettingsSection } from '../../shared/settings-section.js';
import { loadValue, onValueChange, saveValue } from '../../shared/storage.js';
import { transparentAwayAvatar, transparentWorkingAvatar } from './avatar.js';
import { translucentAwayDialog } from './away-dialog.js';
import { coordinateUrl } from './coordinate-url.js';
import { desktopAppPrompt, statusOnEntry } from './entry.js';

const SECTION_ID = 'ovice-helper-space-settings';

/**
 * @typedef {object} Toggle
 * @property {string} key chrome.storage.local のキー
 * @property {boolean} defaultValue
 * @property {string} label
 * @property {string} note
 * @property {(enabled: boolean) => void} apply 保存した設定を読み終えたときと、値が変わったときに呼ぶ
 */

/**
 * @typedef {object} Choice ラジオボタンで 1 つ選ぶ設定。key・label・apply は Toggle と同じ
 * @property {string} key
 * @property {string} defaultValue
 * @property {string} label
 * @property {{ value: string, label: string, note: string }[]} options
 * @property {(value: string) => void} apply
 */

/** @type {(Toggle | Choice)[]} */
const SETTINGS = [
  desktopAppPrompt,
  statusOnEntry,
  transparentAwayAvatar,
  translucentAwayDialog,
  transparentWorkingAvatar,
  coordinateUrl,
];

const values = new Map(SETTINGS.map(({ key, defaultValue }) => [key, defaultValue]));
let section = null;

function renderValues() {
  section?.querySelectorAll('.ovh-switch').forEach((button) => {
    button.setAttribute('aria-checked', String(values.get(button.dataset.key)));
  });
  section?.querySelectorAll('.ovh-choice input').forEach((input) => {
    input.checked = values.get(input.name) === input.value;
  });
}

function setValue(setting, value) {
  values.set(setting.key, value);
  setting.apply(value);
  renderValues();
}

const createToggle = ({ key, label, note }) => `
  <div class="ovh-toggle">
    <div>
      <p class="ovh-toggle-label" id="ovice-helper-label-${key}">${label}</p>
      <p class="ovh-toggle-note">${note}</p>
    </div>
    <button type="button" role="switch" class="ovh-switch" data-key="${key}" aria-labelledby="ovice-helper-label-${key}"></button>
  </div>`;

const createChoice = ({ key, label, options }) => `
  <fieldset class="ovh-choice">
    <legend class="ovh-toggle-label">${label}</legend>
    ${options
      .map(
        (option) => `
    <label class="ovh-choice-option">
      <input type="radio" name="${key}" value="${option.value}">
      <span>${option.label}<span class="ovh-toggle-note">${option.note}</span></span>
    </label>`
      )
      .join('')}
  </fieldset>`;

const createField = (setting) => ('options' in setting ? createChoice(setting) : createToggle(setting));

function createSection() {
  section = document.createElement('section');
  section.id = SECTION_ID;
  section.className = 'ovh-settings';
  section.innerHTML = `
    <p class="ovh-settings-title">ovice helper</p>
    <div class="ovh-toggles">${SETTINGS.map(createField).join('')}</div>
    <p class="ovh-settings-message" role="alert"></p>`;
  const message = section.querySelector('.ovh-settings-message');
  async function change(key, value) {
    const setting = SETTINGS.find((e) => e.key === key);
    const previous = values.get(key);
    message.textContent = '';
    setValue(setting, value);
    try {
      await saveValue(key, value);
    } catch (error) {
      console.warn('ovice-helper: 設定を保存できませんでした', error);
      setValue(setting, previous);
      message.textContent = '設定を保存できませんでした。ページを再読み込みして、もう一度お試しください。';
    }
  }
  section.addEventListener('click', (event) => {
    const key = event.target.closest('.ovh-switch')?.dataset.key;
    if (key) change(key, !values.get(key));
  });
  section.addEventListener('change', ({ target }) => {
    if (target.matches('.ovh-choice input')) change(target.name, target.value);
  });
  renderValues();
  return section;
}

export function start() {
  SETTINGS.forEach(async (setting) => {
    const { key, defaultValue } = setting;
    onValueChange(key, (value) => setValue(setting, value ?? defaultValue));
    try {
      setValue(setting, (await loadValue(key)) ?? defaultValue);
    } catch (error) {
      // オフにした人の画面を変えないよう、読めないときは何もしない
      console.warn('ovice-helper: 設定を読み込めませんでした', error);
    }
  });
  mountSettingsSection({ contentSelector: SELECTORS.spaceSettingsContent, create: createSection });
}

export const openSpaceSettings = () =>
  openSettingsSection({ tabSelector: SELECTORS.spaceSettingsTab, sectionId: SECTION_ID });
