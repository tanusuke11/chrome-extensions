// chrome.storage.local の読み書き

export async function loadValue(key) {
  return (await chrome.storage.local.get(key))[key];
}

export const saveValue = (key, value) => chrome.storage.local.set({ [key]: value });

export const removeValue = (key) => chrome.storage.local.remove(key);

/** 値が変わったときに呼ぶ。ほかのタブや、このタブで変えたときも呼ばれる */
export function onValueChange(key, callback) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[key]) callback(changes[key].newValue);
  });
}
