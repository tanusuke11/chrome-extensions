import { seenOnboardingKey } from '../shared/storage-keys.js';

// 案内は変更のお知らせなので、初めて入れた人には、今の版の案内を既読にしておく
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.storage.local.set({ [seenOnboardingKey(chrome.runtime.getManifest().version)]: true });
  }
});
