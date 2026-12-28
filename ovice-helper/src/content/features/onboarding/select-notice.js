// どの版の案内を出すかを決める

/** 版を比べる。a が古ければ負、同じなら 0、新しければ正（例: 2.0.9 は 2.0.10 より古い） */
export function compareVersions(a, b) {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

/**
 * まだ読んでいない案内のうち、いちばん古い版を返す。なければ undefined。
 * 版を飛ばして更新しても、読んでいない案内は古い順にすべて出す
 * @param {object} options
 * @param {string[]} options.versions 案内のある版
 * @param {string} options.current 今の拡張機能の版
 * @param {string} [options.installed] 初めて入れたときの版。これより後の変更だけを案内する
 * @param {string[]} options.seen 既読の版
 */
export function selectNoticeVersion({ versions, current, installed, seen }) {
  return versions
    .filter((version) => compareVersions(version, current) <= 0)
    .filter((version) => !installed || compareVersions(version, installed) > 0)
    .filter((version) => !seen.includes(version))
    .sort(compareVersions)[0];
}
