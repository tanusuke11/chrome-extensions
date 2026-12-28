import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildImageMessage, buildReactionMessage } from '../src/content/features/menu-bar/message.js';

const size = { reaction: 64, image: { width: 174, height: 72 } };

test('リアクションは、長いほうの辺を選んだ大きさに合わせる', () => {
  const html = buildReactionMessage({ image: 'a.png', sound: 'love', width: 128, height: 64 }, size);
  assert.match(html, /display:block;margin:0 auto;width:64px;height:32px;/);
  assert.match(html, /data-custom-icon-name="love"/);
});

test('倍率を指定したリアクションは、その分大きくする', () => {
  const html = buildReactionMessage({ image: 'a.png', sound: 'love', width: 1, height: 1, scale: 1.125 }, size);
  assert.match(html, /width:72px;height:72px;/);
});

test('画像は、縦横比を保って吹き出しに収める', () => {
  const html = (naturalWidth, naturalHeight) => buildImageMessage({ src: 'a.png', naturalWidth, naturalHeight }, { size, sound: 'love' });
  assert.match(html(300, 100), /data-custom-icon-name="love"/);
  assert.match(html(300, 100), /width:174px;height:57px;/);
  assert.match(html(100, 300), /width:24px;height:72px;/);
  assert.match(html(10000, 1), /height:1px;/);
});
