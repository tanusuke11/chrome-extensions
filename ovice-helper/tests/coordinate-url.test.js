import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toPositionName } from '../src/content/features/space-settings/coordinate-url.js';

const saved = { positionId: 'abc', domain: 'space', position: { x: 1500, y: 100 } };
const name = (options) => toPositionName({ enabled: true, id: 'abc', space: 'space', saved, ...options });

test('オンなら座標、オフなら元の表示にする', () => {
  assert.equal(name(), '@1500,100');
  assert.equal(name({ enabled: false }), '@pos-abc');
});

test('座標がないミーティングルームの中では、元の表示にする', () => {
  assert.equal(name({ saved: { ...saved, position: { roomId: 1 } } }), '@pos-abc');
});

test('ほかのタブやスペースの座標は使わない', () => {
  assert.equal(name({ id: 'other' }), null);
  assert.equal(name({ space: 'other' }), null);
  assert.equal(name({ saved: null }), null);
});
