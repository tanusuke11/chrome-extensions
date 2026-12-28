// コンテンツスクリプトは import 文を使えないため、動的に main.js を読み込む
import(chrome.runtime.getURL('src/content/main.js')).catch((error) => {
  console.error('ovice-helper: 起動できませんでした', error);
});
