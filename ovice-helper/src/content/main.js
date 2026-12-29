// 機能の一覧。別々に読み込み、1 つ失敗してもほかの機能は動かす
const features = {
  リアクションバー: () => import('./features/menu-bar/index.js'),
  リアクション設定: () => import('./features/reaction-settings/index.js'),
  スペース設定: () => import('./features/space-settings/index.js'),
  離席中のスクロール: () => import('./features/away-scroll/index.js'),
  更新の案内: () => import('./features/onboarding/index.js'),
};

Object.entries(features).forEach(async ([name, load]) => {
  try {
    const feature = await load();
    feature.start();
  } catch (error) {
    console.error(`ovice-helper: ${name}を起動できませんでした`, error);
  }
});
