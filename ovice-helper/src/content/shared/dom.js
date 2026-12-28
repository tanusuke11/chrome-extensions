/**
 * 要素を作る。文字列の子はテキストとして入るため、HTML として解釈されない
 * @param {string} tag
 * @param {{ attributes?: Record<string, string>, dataset?: Record<string, string> } & Record<string, unknown>} options
 * @param {...(Node | string)} children
 */
export function createElement(tag, { attributes = {}, dataset = {}, ...properties } = {}, ...children) {
  const element = document.createElement(tag);
  Object.assign(element, properties);
  Object.assign(element.dataset, dataset);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  element.append(...children);
  return element;
}

/**
 * 画面の部品が増減したときに callback を呼ぶ。最初に一度、すぐに呼ぶ
 * @param {() => void} callback
 * @param {{ delay?: number }} options delay: 続けて変わったときにまとめる時間（ミリ秒）。0 なら、そのたびに呼ぶ
 */
export function onDomChange(callback, { delay = 100 } = {}) {
  let timer = 0;
  new MutationObserver(() => {
    if (delay === 0) {
      callback();
      return;
    }
    if (timer) return;
    timer = setTimeout(() => {
      timer = 0;
      callback();
    }, delay);
  }).observe(document.body, { childList: true, subtree: true });
  callback();
}

/** find が要素を返すまで待つ。約 5 秒で見つからなければ null */
export async function waitForElement(find) {
  for (let i = 0; i < 50; i++) {
    const element = find();
    if (element) return element;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return null;
}

/**
 * target の上に、画面からはみ出さないように置く。矢印の位置は --arrow-offset で渡す
 * @param {HTMLElement} element
 * @param {number} center 指し示す位置（画面の左からの距離）
 */
export function placeHorizontally(element, center) {
  const half = element.offsetWidth / 2 + 8;
  const left = Math.max(Math.min(center, window.innerWidth - half), half);
  element.style.left = `${left}px`;
  element.style.setProperty('--arrow-offset', `${center - left}px`);
}
