// 保存データの版。chrome.storage.local のキーの先頭に付け、版ごとに分ける。
// 保存する形を変えて前の版のデータを読めなくなるときだけ、その拡張機能の版に変える。
// 変えると設定は初期値に戻るため、引き継ぐものは前の版のキーから移す
export const STORAGE_VERSION = '2.0.0';

const versioned = (name) => `${STORAGE_VERSION}/${name}`;

export const STORAGE_KEYS = {
  reactions: versioned('reactions'),
  messageSound: versioned('messageSound'),
  showOnboarding: versioned('showReactionBarGuide'),
  skipDesktopAppPrompt: versioned('skipDesktopAppPrompt'),
  showCoordinateUrl: versioned('showCoordinateUrl'),
};
