import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STORAGE_KEYS, STORAGE_VERSION, seenOnboardingKey } from '../src/shared/storage-keys.js';

test('保存データのキーは、すべて保存データの版で始まり、重ならない', () => {
  const keys = Object.values(STORAGE_KEYS);
  assert.ok(keys.every((key) => key.startsWith(`${STORAGE_VERSION}/`)));
  assert.equal(new Set(keys).size, keys.length);
});

test('案内の既読は、拡張機能の版ごとに分ける', () => {
  assert.equal(seenOnboardingKey('2.1.0'), '2.1.0/seenOnboarding');
});
