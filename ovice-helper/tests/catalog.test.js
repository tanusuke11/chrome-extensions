import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRESETS, SOUNDS, normalizeReactions } from '../src/content/features/reactions/catalog.js';

const ids = ({ items }) => items.map((item) => item.id);

test('保存データがなければ、初期リアクションを決めた順に並べる', () => {
  assert.deepEqual(ids(normalizeReactions()), PRESETS.map((preset) => preset.id));
});

test('保存した順番と設定を保ち、足りない初期リアクションを末尾に足す', () => {
  const result = normalizeReactions({ items: [{ id: 'kusa', sound: 'tada', visible: true }] });
  assert.deepEqual(result.items[0], { id: 'kusa', sound: 'tada', visible: true });
  assert.equal(result.items.length, PRESETS.length);
});

test('削除した初期リアクションは戻さない', () => {
  assert.equal(ids(normalizeReactions({ items: [], removed: ['good'] })).includes('good'), false);
});

test('登録した画像は残し、今の版にない初期リアクションは取り除く', () => {
  const custom = { id: 'custom-1', image: 'data:image/png;base64,', sound: 'love', visible: true };
  const result = ids(normalizeReactions({ items: [custom, { id: 'unknown', sound: 'love', visible: true }] }));
  assert.equal(result[0], 'custom-1');
  assert.equal(result.includes('unknown'), false);
});

test('初期リアクションの音は、選べる音の中にある', () => {
  PRESETS.forEach(({ sound }) => assert.ok(sound in SOUNDS));
});
