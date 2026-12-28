import { createElement } from '../../shared/dom.js';
import { sendMessage } from '../../shared/ovice-page.js';
import { describeReaction } from '../reactions/catalog.js';
import { buildReactionMessage } from './message.js';
import { getSize } from './size-selector.js';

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
  button.addEventListener('click', () => sendMessage(buildReactionMessage(reaction, getSize())));
  return button;
}
