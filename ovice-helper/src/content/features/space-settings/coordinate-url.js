// URL の「@pos-xxxxxxx」を「@1500,100」のような座標の表示に替える。
// @pos- の ID は座標と無関係な目印で、実際の座標は ovice が localStorage に保存している。
// 替えるのは表示だけで、ovice が覚えている URL は @pos- のまま変わらない。
// 再読み込みのときは、content/restore-position.js が元の URL に戻す

import { STORAGE_KEYS } from '../../../shared/storage-keys.js';
import { readAvatarPosition } from '../../shared/ovice-page.js';

const URL_PATTERN = /^(\/ws\/([^/]+)\/)@(?:pos-([0-9a-z]+)|\d+,\d+)$/;
// localStorage の変化は同じタブに通知されないため、定期的に確かめる
const SYNC_INTERVAL_MS = 500;

let isEnabled = false;
let timer = 0;
// このタブの ID。保存された座標は全タブで共有のため、ほかのタブの座標を出さないように見分ける
let ownId = null;
let ownSpace = null;

const isCoordinate = (value) => Number.isInteger(value) && value >= 0;

/**
 * URL の末尾に出す文字列を決める
 * @returns {string | null} 今のタブの座標が分からないときは null（表示を変えない）
 */
export function toPositionName({ enabled, id, space, saved }) {
  const original = `@pos-${id}`;
  if (!enabled) return original;
  if (saved?.positionId !== id || saved.domain !== space) return null;
  const { x, y } = saved.position ?? {};
  // ミーティングルームの中では座標がないため、元の表示にする
  return isCoordinate(x) && isCoordinate(y) ? `@${x},${y}` : original;
}

function syncUrl() {
  const { pathname, search, hash } = window.location;
  const [, base, space, id] = pathname.match(URL_PATTERN) ?? [];
  if (!base) return;
  if (id) {
    ownId = id;
    ownSpace = space;
  }
  if (!ownId || ownSpace !== space) return;
  const name = toPositionName({ enabled: isEnabled, id: ownId, space, saved: readAvatarPosition() });
  if (name && base + name !== pathname) {
    window.history.replaceState(window.history.state, '', base + name + search + hash);
  }
}

/** @type {import('./index.js').Toggle} */
export const coordinateUrl = {
  key: STORAGE_KEYS.showCoordinateUrl,
  defaultValue: true,
  label: 'URL に座標を表示',
  note: 'アドレスバーの「@pos-…」を「@1500,100」のような座標にします。ミーティングルームの中では元の表示になります。',
  apply(enabled) {
    isEnabled = enabled;
    clearInterval(timer);
    if (enabled) timer = setInterval(syncUrl, SYNC_INTERVAL_MS);
    syncUrl();
  },
};
