/** @returns {boolean} version が target より古いか（例: 1.3.4 は 1.3.5 より古い） */
export function isOlderVersion(version, target) {
  const a = version.split('.').map(Number);
  const b = target.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference !== 0) return difference < 0;
  }
  return false;
}
