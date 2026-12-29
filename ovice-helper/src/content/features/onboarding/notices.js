// 案内の文面。キーは、その変更を入れた拡張機能の版（manifest.json の version）。
// 版を飛ばして更新した人にも出すため、古い版の案内も残しておく

import { iconUrl } from '../../shared/assets.js';
import { openReactionSettings } from '../reaction-settings/index.js';
import { PRESETS } from '../reactions/catalog.js';
import { openSpaceSettings } from '../space-settings/index.js';

/**
 * @typedef {object} Topic 案内の 1 項目
 * @property {string} id 押した回数を保存するときの名前
 * @property {string} title
 * @property {string} html
 * @property {{ label: string, run: () => void }} action 項目ごとの導線
 */

const hiddenIcons = PRESETS.filter((preset) => !preset.visible)
  .map(({ icon, name }) => `<img src="${iconUrl(icon)}" alt="${name}">`)
  .join('');

/** @type {Record<string, Topic[]>} */
export const NOTICES = {
  '2.0.0': [
    {
      id: 'reactionSettings',
      title: 'リアクションを選べるようになりました',
      html: `
        <p>よく使う順に並べ替え、次のリアクションは最初は非表示にしました。</p>
        <div class="ovh-guide-icons">${hiddenIcons}</div>
        <p>「リアクション設定」の「ovice helper」で、いつでも表示に戻せます。並べ替えや、好きな画像の追加もできます。</p>`,
      action: { label: 'リアクション設定を開く', run: openReactionSettings },
    },
    {
      id: 'spaceSettings',
      title: '入室前に参加者を確認できます',
      html: `
        <p>スペースを開くと、入室の前に確認が出るようになりました。「入室する」を押すまで、あなたのアバターはほかの人のマップに表示されません。</p>
        <p>離席中のアバターと離席メモも、ほかの人のマップに表示されなくなりました。ユーザーリストには出ます。離席中のダイアログは半透明になり、後ろのスペースが見えます。</p>
        <p>どれも「スペース設定」の「ovice helper」で、元の動きに戻せます。</p>`,
      action: { label: 'スペース設定を開く', run: openSpaceSettings },
    },
  ],
};
