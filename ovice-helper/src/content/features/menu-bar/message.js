// 吹き出しとして送る HTML を作る。ovice は許可していない指定を取り除くため、書き方を変えるときは実際の画面で確かめる

const BUBBLE = { width: 174, height: 72 };
const MIN_FONT_SIZE = 12;
const HTML_TAG = /<[a-z/][^>]*>/i;

// 相手の画面で鳴る音は、ovice がこの属性を見て決める
const soundAttribute = (sound) => `data-custom-icon-name="${sound}"`;

const atLeastOne = (value) => Math.max(1, value);

/** @param {{ image: string, sound: string, width: number, height: number, scale?: number }} reaction */
export function buildReactionMessage({ image, sound, width, height, scale = 1 }, size) {
  const ratio = (size.reaction * scale) / Math.max(width, height);
  // 高さが 72px を超えると「続きを表示」が出るため、画像の下に文字の分の余白が付かないようにする。
  // 吹き出しには最小の幅があるため、小さい画像は中央に寄せる
  const style = `display:block;margin:0 auto;width:${atLeastOne(Math.round(width * ratio))}px;height:${atLeastOne(Math.round(height * ratio))}px;`;
  return `<span class="break-space"><img ${soundAttribute(sound)} style="${style}" src="${image}" /></span>`;
}

/** @param {{ src: string, naturalWidth: number, naturalHeight: number }} image */
export function buildImageMessage({ src, naturalWidth, naturalHeight }, { size, sound }) {
  const width = naturalWidth || 1;
  const height = naturalHeight || 1;
  // 縦横比を保ったまま、吹き出しに収まる大きさにする
  const ratio = Math.min(size.image.width / width, size.image.height / height);
  const style = `width:${atLeastOne(Math.floor(width * ratio))}px;height:${atLeastOne(Math.floor(height * ratio))}px;`;
  return `<img class="break-space" ${soundAttribute(sound)} style="display:block;margin:0 auto;${style}" src="${src}"/>`;
}

// line-height は ovice に取り除かれるため、font でまとめて指定する
const fontStyle = (fontSize) => `font:${fontSize}px/1.2 sans-serif;font-family:inherit`;

// 黒い縁の白い文字。暗い背景でも、白い吹き出しでも読める。-webkit-text-stroke は ovice に取り除かれるため、影を 8 方向に重ねる
const OUTLINE_OFFSETS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const OUTLINE_STYLE = `;color:#fff;text-shadow:${OUTLINE_OFFSETS.map(([x, y]) => `${x}px ${y}px 0 #000`).join(',')}`;

/**
 * 吹き出しに収まる、いちばん大きい文字の大きさを探す
 * @param {{ wrap: boolean }} options wrap: 幅に合わせて折り返してよいか
 * @returns {number | null} いちばん小さくしても収まらなければ null
 */
function findFontSize(html, maxFontSize, { wrap }) {
  const measure = document.createElement('div');
  measure.className = 'break-space';
  measure.innerHTML = html;
  document.body.append(measure);
  const layout = wrap ? `max-width:${BUBBLE.width}px;overflow-wrap:break-word;white-space:normal` : 'white-space:nowrap';
  const fits = (fontSize) => {
    measure.style.cssText = `position:fixed;left:-9999px;width:max-content;${layout};${fontStyle(fontSize)}`;
    const { width, height } = measure.getBoundingClientRect();
    return height <= BUBBLE.height && (wrap || width <= BUBBLE.width);
  };
  let fontSize = maxFontSize;
  while (fontSize >= MIN_FONT_SIZE && !fits(fontSize)) fontSize -= 1;
  measure.remove();
  return fontSize >= MIN_FONT_SIZE ? fontSize : null;
}

/**
 * @param {string} text 入力した文字
 * @param {string[]} lines 入力欄に見えている行
 * @param {{ size: object, sound: string, outlined?: boolean }} options outlined: 黒い縁の白い文字にするか
 */
export function buildTextMessage(text, lines, { size, sound, outlined = false }) {
  // ovice は改行文字を無視するため、br で区切る
  let html = lines.join('<br>');
  let fontSize = findFontSize(html, size.font, { wrap: false });
  if (fontSize === null || HTML_TAG.test(text)) {
    // 長い文は、見えている行のままでは収まらないため、吹き出しの幅で折り返す。タグは途中で区切らない
    html = text.trimEnd().replaceAll('\n', '<br>');
    fontSize = findFontSize(html, size.font, { wrap: true }) ?? MIN_FONT_SIZE;
  }
  // 音の指定は img にしか付けられない（ほかのタグでは ovice に取り除かれる）ため、見えない img を添える
  const soundTag = `<img ${soundAttribute(sound)} style="display:none">`;
  return `<div class="break-space" style="${fontStyle(fontSize)}${outlined ? OUTLINE_STYLE : ''}">${html}${soundTag}</div>`;
}
