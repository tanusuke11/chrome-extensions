// 座標の URL を再読み込みしたとき、ovice が読む前に元の「@pos-xxxxxxx」へ戻す。
// 戻すことで、接続していたオブジェクトへの再接続など、ovice 本来の復元が働く。
// 自分の最後の座標と同じときだけ戻すので、人から送られた座標の URL はそのまま開く
(() => {
  const [, base, space, x, y] = location.pathname.match(/^(\/ws\/([^/]+)\/)@(\d+),(\d+)$/) ?? [];
  if (!base) return;
  try {
    const saved = JSON.parse(localStorage.getItem('avatar-position'));
    if (saved?.domain !== space || !/^[0-9a-z]+$/.test(saved.positionId)) return;
    if (saved.position?.x !== Number(x) || saved.position?.y !== Number(y)) return;
    history.replaceState(history.state, '', `${base}@pos-${saved.positionId}${location.search}${location.hash}`);
  } catch {
    // 読めないときは、座標の URL のまま開く
  }
})();
