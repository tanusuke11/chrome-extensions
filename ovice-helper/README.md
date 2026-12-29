# ovice helper

A Chrome / Edge extension that adds a customizable reaction bar, text and image bubbles, and a few convenience settings to [ovice](https://www.ovice.com/). This is an unofficial extension and is not affiliated with oVice, Inc.

## Release notes

### 2.0.0

Changes since 1.3.4.

**New**

- Choose which reactions appear in the bar, reorder them, and add your own images, in the "ovice helper" section of ovice's reaction settings.
- Choose a sound for each reaction, and one for text and images. These replace the single sound menu in the menu bar.
- Choose what happens when you enter a space: skip the desktop app prompt and confirm before entering (default), skip it and enter right away, or do nothing. While confirming, you can see who is in the space; your avatar is not on the map, you cannot hear others, and the user list shows you as away.
- Hide your avatar and away memo from the map while you are away. The user list still shows them. On by default.
- Hide your avatar from the map while your status is working. Others see you as available, not working, in the user list. Off by default.
- While your avatar is hidden, a pin that only you can see shows where you are. Drag the pin to choose where you come back.
- Make the background of ovice's away dialog translucent, so that you can see the space behind it. On by default.
- Scroll and zoom the map while you are away.
- Show coordinates such as `@1500,100` in the URL instead of `@pos-xxxxxxx`. On by default, except in meeting rooms.
- Send text with Cmd + Enter on a Mac, in addition to Ctrl + Enter.
- Show a notice about what changed after an update, with a "New" label on the related settings tabs.

The entry, avatar, away dialog, and coordinate settings are in the "ovice helper" section of ovice's space settings.

**Changed**

- Reactions are in a new default order. The X, drum, and kusa reactions are hidden at first.
- The bubble size has two options, small and large, instead of three, and the icon shows which one is selected.
- The thumbs-up, heart, question mark, clap, party popper, and raised hand are animated.
- The reaction buttons in the bar are slightly larger.
- Text shown over the dark background in meetings is white with a black outline. Outside meeting rooms, only people with this extension see the outline. Text in speech bubbles stays black.
- The exclamation and kusa images have a transparent background.
- Requires Chrome or Edge 111 or later, and the `storage` permission to save settings.

**Fixed**

- Text keeps the line breaks shown in the input box, except for long text that would not fit in the bubble.
- Images and text are scaled to fit in the bubble instead of being cut off.

## Structure

Plain ES modules with no build step or dependencies.

```
manifest.json
src/
  background/            Service worker. Saves the version at the first install
  page/bridge.js         The only script that runs in the page's own world. Calls window.ovice
  content/
    loader.js            Entry point. Imports main.js, since content scripts cannot use static imports
    main.js              List of features. Each one is loaded separately, so one failure does not stop the others
    restore-position.js  Runs before ovice loads and restores the original URL on reload
    shared/              Helpers used by several features
      ovice-page.js      Everything that depends on ovice's DOM and saved data
    features/
      menu-bar/          Bubble size, text and image input, and reaction buttons
      reactions/         Built-in reactions, the saved list, and the sound for text and images
      reaction-settings/ "ovice helper" section in ovice's reaction settings
      space-settings/    "ovice helper" section in ovice's space settings
      onboarding/        Notices about changes in each version, shown until they are marked as read
  shared/                Storage keys used by both the service worker and content scripts
  styles/                One stylesheet per area. All classes start with "ovh-"
icon/, favicon/          Images bundled with the extension
image/                   Not used by the current version (see "Files that must stay")
tests/                   Unit tests for logic that does not need a browser
```

## Common changes

- **ovice changed its layout and something stopped working:** start with `src/content/shared/ovice-page.js`.
- **Add an on/off setting:** create a file like `space-settings/coordinate-url.js` and add it to `SETTINGS` in `space-settings/index.js`.
- **Show a notice after an update:** add the text to `onboarding/notices.js` under the new extension version. Keep the older notices: unread ones are shown one at a time, oldest first, even to people who skipped a version. People who installed the extension later only see notices for versions after the one they installed.
- **Add a built-in reaction:** add it to `PRESETS` in `reactions/catalog.js`, and its images to `icon/` and the [assets repository](https://github.com/tanusuke11/chrome-extensions-assets).

## Saved data

Settings are saved in `chrome.storage.local`. Each key starts with the storage version, such as `2.0.0/reactions`. The keys and the version are defined in `src/shared/storage-keys.js`.

- The storage version is separate from the extension version. Change it only when the new version cannot read the old data. Settings then return to their defaults unless you copy them from the old keys.
- The notice is marked as read after every topic's button is pressed at least once and the total, including "close", reaches the number of topics plus one (`onboarding/progress.js`). Until then, the matching settings tabs show a "New" label (`onboarding/new-label.js`), and clicking those tabs counts as pressing the topic's button. This is saved per extension version, not per storage version. To see it again, reload the ovice tab after running `chrome.storage.local.remove(['2.0.0/seenOnboarding', '2.0.0/onboardingClicks'])` in the service worker console.

## Files that must stay

Version 1.3.4 and earlier load the files in `icon/` and `image/` directly from this repository on GitHub. Do not rename, replace, or remove them, even if the current version no longer uses them (for example, `icon/size.png` and `icon/music.png`).

## Development

1. Open `chrome://extensions`, turn on Developer mode, and load this folder with "Load unpacked".
2. After changing `manifest.json`, CSS, or the service worker, press the reload button on that page, then reload the ovice tab. For other files, reloading the ovice tab is enough.

```
npm test          # Run the unit tests
npm run package   # Create ../ovice-helper.zip for the Chrome Web Store
```

To release a new version:

1. Update `version` in `manifest.json` and add the changes to "Release notes".
2. If users need to know about a change, add a notice (see "Common changes").
3. Run the tests, create the zip, and upload it to the Chrome Web Store.
