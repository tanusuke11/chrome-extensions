// 入力欄からテキストや画像を送ったときの音

import { STORAGE_KEYS } from '../../../shared/storage-keys.js';
import { loadValue, onValueChange, saveValue } from '../../shared/storage.js';
import { SOUNDS } from './catalog.js';

const DEFAULT_SOUND = 'love';

let current = DEFAULT_SOUND;
const listeners = new Set();

const toSound = (value) => (value in SOUNDS ? value : DEFAULT_SOUND);

export const messageSound = {
  /** 保存した設定を読み終えると解決する */
  ready: loadValue(STORAGE_KEYS.messageSound)
    .catch((error) => console.warn('ovice-helper: 送信音の設定を読み込めませんでした', error))
    .then((saved) => {
      current = toSound(saved);
    }),

  get value() {
    return current;
  },

  async set(sound) {
    current = sound;
    await saveValue(STORAGE_KEYS.messageSound, sound);
  },

  /** ほかのタブで変わったときに呼ぶ */
  subscribe(listener) {
    listeners.add(listener);
  },
};

onValueChange(STORAGE_KEYS.messageSound, (saved) => {
  const sound = toSound(saved);
  if (sound === current) return;
  current = sound;
  listeners.forEach((listener) => listener());
});
