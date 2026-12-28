/** 拡張機能に同梱したアイコンの URL。自分の画面だけに表示するものに使う */
export const iconUrl = (fileName) => chrome.runtime.getURL(`icon/${fileName}`);
