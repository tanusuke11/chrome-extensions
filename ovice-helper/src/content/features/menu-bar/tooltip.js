// メニューの枠で切り取られないように、ツールチップは body の直下に出す

import { createElement, placeHorizontally } from '../../shared/dom.js';

let tooltip = null;

function showTooltip(target, text) {
  if (!tooltip) {
    tooltip = createElement('div', { className: 'ovh-tooltip', attributes: { role: 'tooltip' } });
    document.body.append(tooltip);
  }
  tooltip.textContent = text;
  const rect = target.getBoundingClientRect();
  placeHorizontally(tooltip, rect.left + rect.width / 2);
  tooltip.style.top = `${rect.top - 8}px`;
  tooltip.setAttribute('data-show', '');
}

export function hideTooltip() {
  tooltip?.removeAttribute('data-show');
}

export function attachTooltip(element, text) {
  element.addEventListener('mouseenter', () => showTooltip(element, text));
  element.addEventListener('mouseleave', hideTooltip);
  element.addEventListener('click', hideTooltip);
}
