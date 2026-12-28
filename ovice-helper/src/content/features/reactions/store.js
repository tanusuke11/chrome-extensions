// リアクションの一覧。バーと設定画面は、ここを通して読み書きする

import { STORAGE_KEYS } from '../../../shared/storage-keys.js';
import { loadValue, onValueChange, saveValue } from '../../shared/storage.js';
import { isCustom, normalizeReactions } from './catalog.js';

let state = normalizeReactions();
const listeners = new Set();

const notify = (change) => listeners.forEach((listener) => listener(change));

// 画面にはすぐ反映し、保存の失敗は呼び出し元に伝える
async function commit(next) {
  state = { ...state, ...next };
  notify({ external: false });
  await saveValue(STORAGE_KEYS.reactions, state);
}

export const reactionStore = {
  /** 保存した一覧を読み終えると解決する */
  ready: loadValue(STORAGE_KEYS.reactions)
    .catch((error) => console.warn('ovice-helper: リアクションの設定を読み込めませんでした', error))
    .then((saved) => {
      state = normalizeReactions(saved);
    }),

  get items() {
    return state.items;
  },
  get customCount() {
    return state.items.filter(isCustom).length;
  },
  get hasRemovedPresets() {
    return state.removed.length > 0;
  },

  /** @param {(change: { external: boolean }) => void} listener external: ほかのタブで変わったか */
  subscribe(listener) {
    listeners.add(listener);
  },

  add: (item) => commit({ items: [...state.items, item] }),

  update: (id, patch) =>
    commit({ items: state.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) }),

  remove(id) {
    const target = state.items.find((item) => item.id === id);
    return commit({
      items: state.items.filter((item) => item !== target),
      removed: isCustom(target) ? state.removed : [...state.removed, id],
    });
  },

  /** @param {string[]} ids 新しい並び順 */
  async reorder(ids) {
    if (ids.every((id, i) => state.items[i]?.id === id)) return;
    await commit({ items: [...state.items].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) });
  },

  restorePresets: () => commit(normalizeReactions({ items: state.items })),
};

// 操作中のタブには自分の保存も通知されるため、ほかのタブでの変更だけを反映する
onValueChange(STORAGE_KEYS.reactions, (saved) => {
  if (!saved || document.hasFocus()) return;
  state = normalizeReactions(saved);
  notify({ external: true });
});
