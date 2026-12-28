// 案内が未読の間、ovice の設定のタブに「New」を出す。
// タブは ovice が作り直すことがあるため、要素は足さず、html の属性を目印に styles/onboarding.css で描く

import { SELECTORS } from '../../shared/ovice-page.js';

// 案内の項目の id と、対応するタブ
const TABS = {
  reactionSettings: SELECTORS.reactionSettingsTab,
  spaceSettings: SELECTORS.spaceSettingsTab,
};

let controller = null;

/**
 * @param {string[]} topicIds 案内の項目の id
 * @param {(topicId: string) => void} onTabClick 「New」の付いたタブを押したとき
 */
export function showNewLabels(topicIds, onTabClick) {
  hideNewLabels();
  document.documentElement.dataset.ovhNew = topicIds.join(' ');
  controller = new AbortController();
  document.addEventListener(
    'click',
    ({ target, isTrusted }) => {
      // 案内のボタンもタブを押して開くため、利用者が直接押したときだけ数える
      if (!isTrusted) return;
      const topicId = topicIds.find((id) => TABS[id] && target.closest?.(TABS[id]));
      if (topicId) onTabClick(topicId);
    },
    { capture: true, signal: controller.signal }
  );
}

export function hideNewLabels() {
  controller?.abort();
  controller = null;
  delete document.documentElement.dataset.ovhNew;
}
