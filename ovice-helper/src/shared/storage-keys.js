// 保存データの版。chrome.storage.local のキーの先頭に付け、版ごとに分ける。
// 保存する形を変えて前の版のデータを読めなくなるときだけ、その拡張機能の版に変える。
// 変えると設定は初期値に戻るため、引き継ぐものは前の版のキーから移す
export const STORAGE_VERSION = '2.0.0';

const versioned = (name) => `${STORAGE_VERSION}/${name}`;

export const STORAGE_KEYS = {
  reactions: versioned('reactions'),
  messageSound: versioned('messageSound'),
  skipDesktopAppPrompt: versioned('skipDesktopAppPrompt'),
  entryStatus: versioned('entryStatus'),
  transparentAwayAvatar: versioned('transparentAwayAvatar'),
  translucentAwayDialog: versioned('translucentAwayDialog'),
  transparentWorkingAvatar: versioned('transparentWorkingAvatar'),
  showCoordinateUrl: versioned('showCoordinateUrl'),
};

/** 案内の既読。保存データの版ではなく、案内を出した拡張機能の版ごとに残す */
export const seenOnboardingKey = (extensionVersion) => `${extensionVersion}/seenOnboarding`;

/** 案内のボタンを押した回数 */
export const onboardingClicksKey = (extensionVersion) => `${extensionVersion}/onboardingClicks`;

/** 初めて入れたときの拡張機能の版。更新しても変わらないため、版ごとに分けない */
export const INSTALLED_VERSION_KEY = 'installedVersion';
