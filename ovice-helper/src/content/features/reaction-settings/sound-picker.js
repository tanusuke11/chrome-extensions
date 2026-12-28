// 音の選択と試聴ボタン

import { SOUNDS } from '../reactions/catalog.js';
import { ICONS } from './icons.js';
import { stopPreview, togglePreview } from './sound-preview.js';

const OPTIONS = Object.entries(SOUNDS)
  .map(([key, label]) => `<option value="${key}">${label}</option>`)
  .join('');

/**
 * @param {{ name: string, value: string, onChange: (sound: string) => void, onMessage: (text: string) => void }} options
 *   name: 何の音か（読み上げ用）
 */
export function createSoundPicker({ name, value, onChange, onMessage }) {
  const root = document.createElement('div');
  root.className = 'ovh-sound';
  root.innerHTML = `
    <span class="ovh-progress"></span>
    <button type="button" class="ovh-play">${ICONS.play}</button>
    <select>${OPTIONS}</select>`;
  const progress = root.querySelector('.ovh-progress');
  const play = root.querySelector('.ovh-play');
  const select = root.querySelector('select');
  play.setAttribute('aria-label', `${name}の音を試聴`);
  select.setAttribute('aria-label', `${name}の音`);
  select.value = value;

  const preview = async () => {
    let animation = null;
    onMessage('');
    try {
      await togglePreview(root, select.value, {
        onStart: () => (play.innerHTML = ICONS.pause),
        // 再生時間に合わせて、バーを左から右へ伸ばす
        onPlay: (duration) => {
          animation = progress.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
            duration,
            fill: 'forwards',
          });
        },
        onStop: () => {
          animation?.cancel();
          play.innerHTML = ICONS.play;
        },
      });
    } catch (error) {
      console.warn('ovice-helper: 音声を再生できませんでした', error);
      onMessage(`音声を再生できませんでした（${error.name}）。`);
    }
  };

  play.addEventListener('click', preview);
  select.addEventListener('change', () => {
    stopPreview();
    preview();
    onChange(select.value);
  });
  return root;
}
