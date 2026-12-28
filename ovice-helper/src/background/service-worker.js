import { INSTALLED_VERSION_KEY } from '../shared/storage-keys.js';

// 案内は変更のお知らせなので、初めて入れた人には、入れた版までの案内を出さない
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.storage.local.set({ [INSTALLED_VERSION_KEY]: chrome.runtime.getManifest().version });
  }
});
