// 入力欄に見えている行を読み取る

const COPIED_STYLES = ['width', 'font', 'letterSpacing', 'wordBreak', 'overflowWrap', 'lineBreak', 'tabSize'];

/**
 * 入力した改行と、幅に合わせた折り返しの両方で区切る
 * @param {HTMLTextAreaElement} textarea
 * @returns {string[]}
 */
export function getDisplayedLines(textarea) {
  const text = textarea.value.trimEnd();
  if (!text) return [];
  // 入力欄からは折り返しの位置を読めないため、同じ幅と文字で写しを作って測る
  const copy = document.createElement('div');
  const style = getComputedStyle(textarea);
  COPIED_STYLES.forEach((name) => (copy.style[name] = style[name]));
  Object.assign(copy.style, {
    position: 'fixed',
    left: '-9999px',
    boxSizing: 'content-box',
    whiteSpace: 'pre-wrap',
    // 文字の種類で高さが違っても、行を見分けられるように間をあける
    lineHeight: '3',
  });
  copy.textContent = text;
  document.body.append(copy);

  const node = copy.firstChild;
  const range = document.createRange();
  const lines = [''];
  let bottom = null;
  let index = 0;
  for (const character of text) {
    if (character === '\n') {
      lines.push('');
      bottom = null;
    } else {
      range.setStart(node, index);
      range.setEnd(node, index + character.length);
      const rect = range.getBoundingClientRect();
      // 前の文字より完全に下にあれば、折り返した次の行
      if (bottom !== null && rect.top >= bottom) lines.push('');
      if (rect.height) bottom = rect.bottom;
      lines[lines.length - 1] += character;
    }
    index += character.length;
  }
  copy.remove();
  return lines.map((line) => line.trimEnd());
}
