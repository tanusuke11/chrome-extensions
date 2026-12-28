// 機能の一覧。別々に読み込み、1 つ失敗してもほかの機能は動かす
const features = {
  リアクションバー: () => import('./features/menu-bar/index.js'),
};

Object.entries(features).forEach(async ([name, load]) => {
  try {
    const feature = await load();
    feature.start();
  } catch (error) {
    console.error(`ovice-helper: ${name}を起動できませんでした`, error);
  }
});
