import { STORAGE_KEYS } from '../shared/storage-keys.js';
import { isOlderVersion } from './version.js';

// リアクションバーと入室時の動きを変えた版。これより前から更新した人にだけ、案内を出す
const ONBOARDING_VERSION = '1.3.5';

chrome.runtime.onInstalled.addListener(({ reason, previousVersion }) => {
  if (reason === 'update' && previousVersion && isOlderVersion(previousVersion, ONBOARDING_VERSION)) {
    chrome.storage.local.set({ [STORAGE_KEYS.showOnboarding]: true });
  }
});
