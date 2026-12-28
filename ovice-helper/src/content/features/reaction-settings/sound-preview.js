// 効果音の試聴。同時に鳴らすのは 1 つだけにする

import { readDeviceSettings } from '../../shared/ovice-page.js';

const SOUND_BASE_URL = 'https://app.ovice.com/assets/reaction/sound/';

/** @type {{ owner: object, audio: HTMLAudioElement, stop: () => void } | null} */
let current = null;

export function stopPreview() {
  current?.stop();
}

/**
 * 音を鳴らす。鳴らしている途中なら止める
 * @param {object} owner 鳴らした部品。もう一度押されたかを見分ける
 * @param {string} sound ovice の音の名前
 * @param {{ onStart: () => void, onPlay: (remainingMs: number) => void, onStop: () => void }} handlers
 * @throws 再生できなかったとき
 */
export async function togglePreview(owner, sound, { onStart, onPlay, onStop }) {
  const wasPlaying = current?.owner === owner;
  stopPreview();
  if (wasPlaying || sound === 'no_sound') return;

  const { speakerId, volume = 1 } = readDeviceSettings();
  const audio = new Audio(`${SOUND_BASE_URL}${sound}.mp3`);
  audio.volume = Math.min(Math.max(volume, 0), 1);
  const preview = {
    owner,
    audio,
    stop() {
      if (current !== preview) return;
      current = null;
      audio.pause();
      onStop();
    },
  };
  current = preview;
  audio.addEventListener('ended', preview.stop);
  audio.addEventListener('pause', preview.stop);
  onStart();

  try {
    // 出力先を指定しないと、ovice で選んだスピーカーではなく PC の標準の出力先で鳴る
    if (speakerId && speakerId !== 'default') {
      await audio
        .setSinkId?.(speakerId)
        .catch((error) => console.warn('ovice-helper: 出力先を変えられませんでした', error));
    }
    if (current !== preview) return;
    await audio.play();
    if (current === preview) onPlay((audio.duration - audio.currentTime) * 1000);
  } catch (error) {
    // 続けて別の音を押したときの中断は、失敗として扱わない
    if (current !== preview) return;
    preview.stop();
    throw error;
  }
}
