// ovice のページと同じ世界（world: MAIN）で動く、唯一のスクリプト。
// window.ovice はコンテンツスクリプトから見えないため、イベントで受け取って代わりに呼ぶ。
// イベント名は content/shared/ovice-page.js と同じにする
document.addEventListener('ovice-helper:send-message', (event) => {
  window.ovice.chat(event.detail);
  window.ovice.commitReaction();
});

// これから 10 秒の間に離席するとき、サーバーへ送る位置を 0 にする。
// ovice は、位置が 0 のときは離席中のアイコンを描かない。位置を外すだけでは、前に離席した位置が残ることがある。メンバー一覧には「離席中」と出る
document.addEventListener('ovice-helper:hide-away-icon', (event) => {
  const originalFetch = window.fetch;
  const restore = () => {
    if (window.fetch === fetchWithZeroPosition) window.fetch = originalFetch;
  };
  function fetchWithZeroPosition(input, init) {
    if (!String(input?.url ?? input).endsWith('/api/v1/workspaceUser/away/workspace')) {
      return originalFetch.call(this, input, init);
    }
    try {
      const body = JSON.stringify({ ...JSON.parse(init.body), position: { x: 0, y: 0 } });
      return originalFetch.call(this, input, { ...init, body });
    } catch {
      // 送る形が変わったときは、そのまま送る（アイコンは出る）
      return originalFetch.call(this, input, init);
    }
  }
  window.fetch = fetchWithZeroPosition;
  // 準備ができたことを、送り元に知らせる
  event.preventDefault();
  setTimeout(restore, 10000);
});
