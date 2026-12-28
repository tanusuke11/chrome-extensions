import { createElement } from '../../shared/dom.js';
import { sendMessage } from '../../shared/ovice-page.js';
import { describeReaction, isCustom } from '../reactions/catalog.js';
import { buildImageMessage, buildReactionMessage } from './message.js';
import { getSize } from './size-selector.js';

// 登録した画像は、クリップのアイコンから送る画像と同じ大きさで送る
function buildMessage(item, reaction) {
  const size = getSize();
  if (!isCustom(item)) return buildReactionMessage(reaction, size);
  const { image, width, height, sound } = reaction;
  return buildImageMessage({ src: image, naturalWidth: width, naturalHeight: height }, { size, sound });
}

export function createReactionButton(item) {
  const reaction = describeReaction(item);
  const button = createElement(
    'button',
    {
      type: 'button',
      className: 'ovh-button ovh-reaction',
      attributes: { 'aria-label': reaction.name },
      dataset: { id: reaction.id },
    },
    createElement('img', { src: reaction.icon, alt: '' })
  );
  button.addEventListener('click', () => sendMessage(buildMessage(item, reaction)));
  return button;
}
