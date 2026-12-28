// つまみのドラッグと ↑↓ キーで、行を並べ替える

const SCROLL_EDGE_PX = 40;
const SCROLL_STEP_PX = 8;

let isDragging = false;

function startDrag(event, row, onSort) {
  if (event.button !== 0 || isDragging) return;
  isDragging = true;
  const list = row.parentElement;
  const scroller = list.closest('.overflow-y-auto');
  const controller = new AbortController();
  let pointerY = event.clientY;
  let frame = 0;
  row.classList.add('ovh-row--dragging');

  const scrollNearEdge = () => {
    if (!scroller) return;
    const { top, bottom } = scroller.getBoundingClientRect();
    if (pointerY < top + SCROLL_EDGE_PX) scroller.scrollTop -= SCROLL_STEP_PX;
    else if (pointerY > bottom - SCROLL_EDGE_PX) scroller.scrollTop += SCROLL_STEP_PX;
  };
  const moveRow = () => {
    const next =
      [...list.children].find((other) => {
        if (other === row) return false;
        const { top, height } = other.getBoundingClientRect();
        return pointerY < top + height / 2;
      }) ?? null;
    if (row.nextElementSibling !== next) list.insertBefore(row, next);
  };
  const step = () => {
    scrollNearEdge();
    moveRow();
    frame = requestAnimationFrame(step);
  };
  const end = () => {
    cancelAnimationFrame(frame);
    controller.abort();
    row.classList.remove('ovh-row--dragging');
    isDragging = false;
    if (list.isConnected) onSort();
  };

  const listenerOptions = { capture: true, signal: controller.signal };
  window.addEventListener('pointermove', (e) => (pointerY = e.clientY), listenerOptions);
  window.addEventListener('pointerup', end, listenerOptions);
  window.addEventListener('pointercancel', end, listenerOptions);
  step();
}

/**
 * @param {HTMLElement} handle つまみ
 * @param {HTMLElement} row 動かす行
 * @param {() => void} onSort 並べ替えが終わったとき
 */
export function enableSorting(handle, row, onSort) {
  handle.addEventListener('pointerdown', (event) => startDrag(event, row, onSort));
  // 文字の選択が始まらないようにする
  handle.addEventListener('mousedown', (event) => event.preventDefault());
  handle.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'ArrowUp') row.previousElementSibling?.before(row);
    else row.nextElementSibling?.after(row);
    handle.focus();
    onSort();
  });
}
