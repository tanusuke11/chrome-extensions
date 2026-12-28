// 最初から入っているリアクションと、選べる音

import { iconUrl } from '../../shared/assets.js';

// 相手の画面にも表示されるため、公開 URL を使う。版はタグで固定する
const REACTION_IMAGE_BASE_URL =
  'https://raw.githubusercontent.com/tanusuke11/chrome-extensions-assets/v9/ovice-helper/reactions/';

// ovice のカスタムリアクションで使える音。キーは ovice 側の名前と同じにする
export const SOUNDS = {
  positive: 'ポジティブ１',
  clapping: 'ポジティブ２',
  negative: 'ネガティブ１',
  negative_nope: 'ネガティブ２',
  surprised: '効果音１',
  question: '効果音２',
  sword: '効果音３',
  wait: '効果音４',
  love: '効果音５',
  haha: '効果音６',
  drum: '効果音７',
  tada: '効果音８',
  no_sound: '効果音なし',
};

// よく使う順。visible: 初期表示。あまり使わないものは、最初は隠しておく
// scale: 送る大きさの倍率。大サイズの 64px が、吹き出しの高さ 72px に収まる 1.125 まで
export const PRESETS = [
  { id: 'good', name: 'いいね', icon: 'good.png', image: 'good-animated.png', sound: 'positive', visible: true, scale: 1.125 },
  { id: 'love', name: 'ハート', icon: 'love.png', image: 'love-animated.png', sound: 'love', visible: true, scale: 1.125 },
  { id: 'sweat', name: '汗', icon: 'sweat.png', image: 'sweat.gif', sound: 'haha', visible: true },
  { id: 'exclamation', name: 'びっくり', icon: 'exclamation.png', image: 'exclamation.png', sound: 'surprised', visible: true },
  { id: 'question', name: 'はてな', icon: 'question.png', image: 'question-animated.png', sound: 'love', visible: true, scale: 1.125 },
  { id: 'clap', name: '拍手', icon: 'clap.png', image: 'clap-animated.png', sound: 'clapping', visible: true, scale: 1.125 },
  { id: 'tada', name: 'クラッカー', icon: 'tada.png', image: 'tada-animated.png', sound: 'tada', visible: true, scale: 1.125 },
  { id: 'hand', name: '挙手', icon: 'hand.png', image: 'hand-animated.png', sound: 'sword', visible: true, scale: 1.125 },
  { id: 'nope', name: 'バツ', icon: 'nope.png', image: 'nope.png', sound: 'negative_nope', visible: false },
  { id: 'drum', name: 'ドラム', icon: 'drum.png', image: 'drum.png', sound: 'drum', visible: false },
  { id: 'kusa', name: '草', icon: 'kusa.png', image: 'kusa.png', sound: 'drum', visible: false },
];

const findPreset = (id) => PRESETS.find((preset) => preset.id === id);

/** 利用者が登録したリアクションか。登録したものだけが画像そのものを持つ */
export const isCustom = (item) => Boolean(item.image);

/** 保存データを、表示と送信に使う形にする */
export function describeReaction(item) {
  const { id, sound } = item;
  if (isCustom(item)) {
    const { name, image, width, height } = item;
    return { id, sound, name, icon: image, image, width, height };
  }
  const preset = findPreset(id);
  return { id, sound, name: preset.name, icon: iconUrl(preset.icon), image: REACTION_IMAGE_BASE_URL + preset.image, width: 1, height: 1, scale: preset.scale };
}

/**
 * 保存データを、今の版の内容に合わせる
 * @param {{ items?: object[], removed?: string[] } | undefined} saved
 *   items: 並び順どおりの一覧 / removed: 削除した初期リアクションの id
 */
export function normalizeReactions(saved) {
  const removed = saved?.removed ?? [];
  const items = (saved?.items ?? []).filter((item) => isCustom(item) || findPreset(item.id));
  // 今後の版で増えた初期リアクションも、末尾に出す
  const added = PRESETS.filter(({ id }) => !removed.includes(id) && !items.some((item) => item.id === id));
  return { items: [...items, ...added.map(({ id, sound, visible }) => ({ id, sound, visible }))], removed };
}
