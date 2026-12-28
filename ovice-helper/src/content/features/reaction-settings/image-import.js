// 選んだ画像ファイルを、リアクションとして保存できる形にする

import { readAsDataUrl } from '../../shared/files.js';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/svg+xml', 'image/gif'];
const MAX_GIF_BYTES = 500 * 1024;
const MAX_SIDE = 128;

async function decode(src) {
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    throw new Error('画像を読み込めませんでした。');
  }
  return image;
}

function resize(image, { enlarge }) {
  const naturalWidth = image.naturalWidth || MAX_SIDE;
  const naturalHeight = image.naturalHeight || MAX_SIDE;
  const ratio = MAX_SIDE / Math.max(naturalWidth, naturalHeight);
  const scale = enlarge ? ratio : Math.min(1, ratio);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(naturalHeight * scale));
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { image: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height };
}

/**
 * @param {File} file
 * @throws {Error} 使えない画像のとき。message は利用者にそのまま見せる
 */
export async function createCustomReaction(file) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('対応形式は JPEG、PNG、SVG、GIF です。');
  const isGif = file.type === 'image/gif';
  if (isGif && file.size > MAX_GIF_BYTES) throw new Error('GIF は 500KB までです。');

  const source = await readAsDataUrl(file);
  const decoded = await decode(source);
  // 送信のたびに画像ごと送るため、表示に十分な大きさまで縮める。GIF は動きが消えるため、そのまま使う
  const picture = isGif
    ? { image: source, width: decoded.naturalWidth || MAX_SIDE, height: decoded.naturalHeight || MAX_SIDE }
    : resize(decoded, { enlarge: file.type === 'image/svg+xml' });

  return {
    id: `custom-${crypto.randomUUID()}`,
    name: file.name.replace(/\.[^.]+$/, '') || '画像',
    ...picture,
    sound: 'positive',
    visible: true,
  };
}
