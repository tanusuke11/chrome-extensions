import { onDomChange } from './dom.js';
import { SELECTORS } from './ovice-page.js';

/**
 * ovice の設定画面を開いている間だけ、公式の欄の下に独自の欄を出す
 * @param {{ contentSelector: string, create: () => HTMLElement }} options
 *   contentSelector: 対象の設定画面を見分ける目印 / create: 欄を作る関数。画面を開くたびに呼ぶ
 */
export function mountSettingsSection({ contentSelector, create }) {
  let section = null;
  onDomChange(() => {
    const container = document
      .querySelector(contentSelector)
      ?.closest(SELECTORS.settingsScroller)?.firstElementChild;
    if (!container) {
      section?.remove();
      section = null;
      return;
    }
    if (section && container.lastElementChild === section) return;
    section ??= create();
    container.append(section);
  });
}
