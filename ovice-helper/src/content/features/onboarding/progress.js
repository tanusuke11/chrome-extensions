// 案内のボタンを押した回数と、既読にする条件

/** 「閉じる」を押した回数を保存するときの名前。導線は項目の id で保存する */
export const CLOSE = 'close';

/**
 * すべての導線を 1 回以上押し、「閉じる」も含めて「導線の数 + 1」回以上押したら既読にする
 * @param {Record<string, number>} clicks ボタンごとの、押した回数
 * @param {string[]} topicIds 案内にある項目の id
 */
export function isSeen(clicks, topicIds) {
  const count = (id) => clicks[id] ?? 0;
  const total = [...topicIds, CLOSE].reduce((sum, id) => sum + count(id), 0);
  return topicIds.every((id) => count(id) >= 1) && total >= topicIds.length + 1;
}
