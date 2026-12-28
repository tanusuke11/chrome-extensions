// まだ読んでいない案内を、版の古い順に 1 つずつ、既読になるまで出す

import { INSTALLED_VERSION_KEY, onboardingClicksKey, seenOnboardingKey } from '../../../shared/storage-keys.js';
import { createElement, placeHorizontally } from '../../shared/dom.js';
import { loadValue, onValueChange, saveValue } from '../../shared/storage.js';
import { hideNewLabels, showNewLabels } from './new-label.js';
import { NOTICES } from './notices.js';
import { CLOSE, isSeen } from './progress.js';
import { selectNoticeVersion } from './select-notice.js';

const PLACE_INTERVAL_MS = 500;
// リアクションバーとの間（矢印の分）
const GAP = 14;

let noticeVersion;
let guide = null;
let timer = 0;

function hide() {
  clearInterval(timer);
  window.removeEventListener('resize', place);
  guide?.remove();
  guide = null;
}

/** @param {string} button 項目の id か CLOSE */
async function recordClick(button) {
  const clicksKey = onboardingClicksKey(noticeVersion);
  const topicIds = NOTICES[noticeVersion].map(({ id }) => id);
  try {
    const clicks = { ...(await loadValue(clicksKey)) };
    clicks[button] = (clicks[button] ?? 0) + 1;
    await saveValue(clicksKey, clicks);
    if (isSeen(clicks, topicIds)) await saveValue(seenOnboardingKey(noticeVersion), true);
  } catch (error) {
    console.warn('ovice-helper: 案内の状態を保存できませんでした', error);
  }
}

// 押すと今の画面では消える。既読になるまでは、次に開いたときにまた出す
function createButton(id, label, run) {
  const button = createElement('button', { type: 'button', dataset: { id } }, label);
  button.addEventListener('click', () => {
    hide();
    recordClick(id);
    run?.();
  });
  return button;
}

function createTopic({ id, title, html, action }) {
  const topic = createElement('section', { className: 'ovh-guide-topic' });
  topic.innerHTML = `<p class="ovh-guide-title">${title}</p>${html}`;
  topic.append(createButton(id, action.label, action.run));
  return topic;
}

function createGuide() {
  const header = createElement('header', { className: 'ovh-guide-header' });
  header.innerHTML = '<p class="ovh-guide-source">拡張機能「ovice helper」からのお知らせ</p>';
  return createElement(
    'div',
    {
      id: 'ovice-helper-guide',
      className: 'ovh-guide',
      attributes: { role: 'dialog', 'aria-label': '拡張機能「ovice helper」からのお知らせ' },
    },
    header,
    createElement('div', { className: 'ovh-guide-topics' }, ...NOTICES[noticeVersion].map(createTopic)),
    createElement('footer', { className: 'ovh-guide-footer' }, createButton(CLOSE, '閉じる'))
  );
}

// リアクションバーの上に置く。バーがまだないときは、出るまで待つ
function place() {
  const buttons = document.querySelectorAll('.ovh-reaction');
  if (buttons.length === 0) {
    guide?.remove();
    return;
  }
  guide ??= createGuide();
  if (!guide.isConnected) document.body.append(guide);
  const first = buttons[0].getBoundingClientRect();
  const last = buttons[buttons.length - 1].getBoundingClientRect();
  // 折り返して 2 行になったときは、先頭のボタンを指す
  placeHorizontally(guide, (first.left + (first.top === last.top ? last.right : first.right)) / 2);
  guide.style.bottom = `${window.innerHeight - first.top + GAP}px`;
  // 低い画面でも、見出しと「閉じる」が隠れないようにする
  guide.style.maxHeight = `${first.top - GAP - 8}px`;
}

function show() {
  hide();
  // バーの位置は画面幅や表示数で変わるため、出している間は繰り返し合わせる
  timer = setInterval(place, PLACE_INTERVAL_MS);
  window.addEventListener('resize', place);
  place();
}

/** @returns {Promise<string | undefined>} 出す案内の版 */
async function findNoticeVersion() {
  const versions = Object.keys(NOTICES);
  const isRead = await Promise.all(versions.map((version) => loadValue(seenOnboardingKey(version))));
  return selectNoticeVersion({
    versions,
    current: chrome.runtime.getManifest().version,
    installed: await loadValue(INSTALLED_VERSION_KEY),
    seen: versions.filter((_, i) => isRead[i]),
  });
}

export async function start() {
  // 続きの案内があっても、既読にした直後には出さず、次に開いたときに出す
  noticeVersion = await findNoticeVersion();
  if (!noticeVersion) return;
  // ほかのタブで既読になったときは、こちらも閉じる
  const showAll = () => {
    show();
    showNewLabels(NOTICES[noticeVersion].map(({ id }) => id), recordClick);
  };
  const hideAll = () => {
    hide();
    hideNewLabels();
  };
  onValueChange(seenOnboardingKey(noticeVersion), (seen) => (seen ? hideAll() : showAll()));
  showAll();
}
