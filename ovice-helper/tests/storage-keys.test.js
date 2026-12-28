import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STORAGE_KEYS, STORAGE_VERSION } from '../src/shared/storage-keys.js';

test('保存データのキーは、すべて保存データの版で始まり、重ならない', () => {
  const keys = Object.values(STORAGE_KEYS);
  assert.ok(keys.every((key) => key.startsWith(`${STORAGE_VERSION}/`)));
  assert.equal(new Set(keys).size, keys.length);
});
