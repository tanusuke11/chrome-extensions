import { onDomChange, waitForElement } from './dom.js';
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

/**
 * ovice の設定画面を開き、独自の欄まで移動する
 * @param {{ tabSelector: string, sectionId: string }} options
 */
export async function openSettingsSection({ tabSelector, sectionId }) {
  const findTab = () => document.querySelector(tabSelector);
  if (!findTab()) document.querySelector(SELECTORS.settingsButton)?.click();
  (await waitForElement(findTab))?.click();
  const section = await waitForElement(() => document.getElementById(sectionId));
  section?.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
