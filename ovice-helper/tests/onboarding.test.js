import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSeen } from '../src/content/features/onboarding/progress.js';

const topics = ['a', 'b'];

test('案内は、すべての導線を押し、合わせて「導線の数 + 1」回以上押すと既読になる', () => {
  assert.equal(isSeen({}, topics), false);
  assert.equal(isSeen({ a: 1, b: 1 }, topics), false);
  assert.equal(isSeen({ a: 5, close: 5 }, topics), false);
  assert.equal(isSeen({ close: 5 }, topics), false);
  assert.equal(isSeen({ a: 1, b: 1, close: 1 }, topics), true);
  assert.equal(isSeen({ a: 2, b: 1 }, topics), true);
});

test('今の案内にない項目の回数は数えない', () => {
  assert.equal(isSeen({ a: 1, b: 1, old: 3 }, topics), false);
});
