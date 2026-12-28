# ovice Helper

A Chrome / Edge extension that adds a customizable reaction bar, text and image bubbles, and a few convenience settings to [ovice](https://www.ovice.com/). This is an unofficial extension and is not affiliated with oVice, Inc.

## Structure

Plain ES modules with no build step or dependencies.

```
manifest.json
src/
  background/            Service worker. Decides who sees the update notice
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
      onboarding/        One-time notice after an update
  shared/                Storage keys used by both the service worker and content scripts
  styles/                One stylesheet per area. All classes start with "ovh-"
icon/, favicon/          Images bundled with the extension
image/                   Not used by the current version (see "Files that must stay")
tests/                   Unit tests for logic that does not need a browser
```

## Common changes

- **ovice changed its layout and something stopped working:** start with `src/content/shared/ovice-page.js`.
- **Add an on/off setting:** create a file like `space-settings/coordinate-url.js` and add it to `TOGGLES` in `space-settings/index.js`.
- **Add a built-in reaction:** add it to `PRESETS` in `reactions/catalog.js`, and its images to `icon/` and the [assets repository](https://github.com/tanusuke11/chrome-extensions-assets).

## Files that must stay

Version 1.3.4 and earlier load the files in `icon/` and `image/` directly from this repository on GitHub. Do not rename, replace, or remove them, even if the current version no longer uses them (for example, `icon/size.png` and `icon/music.png`).

## Development

1. Open `chrome://extensions`, turn on Developer mode, and load this folder with "Load unpacked".
2. After changing `manifest.json`, CSS, or the service worker, press the reload button on that page, then reload the ovice tab. For other files, reloading the ovice tab is enough.

```
npm test          # Run the unit tests
npm run package   # Create ../ovice-helper.zip for the Chrome Web Store
```
