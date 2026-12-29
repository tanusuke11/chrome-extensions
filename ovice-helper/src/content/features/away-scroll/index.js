// 離席中も、マップをホイールやトラックパッドで動かせるようにする。
// ovice は画面全体に幕をかけて操作を止めるため、スクロールとズームだけを後ろのマップに渡す。
// 幕を素通しにすると、離席中にクリックで移動などができてしまうため、クリックは渡さない

import { AWAY_BACKDROP } from '../../shared/ovice-page.js';

function findScroller(element) {
  for (let e = element; e; e = e.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(e);
    const scrollsX = e.scrollWidth > e.clientWidth && /auto|scroll/.test(overflowX);
    const scrollsY = e.scrollHeight > e.clientHeight && /auto|scroll/.test(overflowY);
    if (scrollsX || scrollsY) return e;
  }
  return null;
}

function passToMap(event) {
  // 渡したイベントは幕ではなくマップに届くため、ここで止まり、繰り返さない
  if (!(event.target instanceof Element) || !event.target.matches(AWAY_BACKDROP)) return;
  const behind = document.elementsFromPoint(event.clientX, event.clientY).filter((e) => e !== event.target);
  const target = behind[0];
  if (!target) return;
  const { deltaX, deltaY, deltaMode, clientX, clientY, ctrlKey, metaKey, shiftKey } = event;
  const copy = new WheelEvent('wheel', {
    ...{ deltaX, deltaY, deltaMode, clientX, clientY, ctrlKey, metaKey, shiftKey },
    bubbles: true,
    cancelable: true,
  });
  // ovice が自分で処理したとき（ズームなど）は、重ねて動かさない
  if (!target.dispatchEvent(copy)) {
    event.preventDefault();
    return;
  }
  if (ctrlKey || metaKey) return;
  const scroller = behind.map(findScroller).find(Boolean);
  if (!scroller) return;
  event.preventDefault();
  const isSideways = shiftKey && deltaX === 0;
  scroller.scrollBy({ left: isSideways ? deltaY : deltaX, top: isSideways ? 0 : deltaY, behavior: 'instant' });
}

export function start() {
  document.addEventListener('wheel', passToMap, { capture: true, passive: false });
}
