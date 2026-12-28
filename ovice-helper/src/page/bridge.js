// ovice のページと同じ世界（world: MAIN）で動く、唯一のスクリプト。
// window.ovice はコンテンツスクリプトから見えないため、イベントで受け取って代わりに呼ぶ。
// イベント名は content/shared/ovice-page.js と同じにする
document.addEventListener('ovice-helper:send-message', (event) => {
  window.ovice.chat(event.detail);
  window.ovice.commitReaction();
});
