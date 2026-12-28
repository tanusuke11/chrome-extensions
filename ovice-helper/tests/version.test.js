import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOlderVersion } from '../src/background/version.js';

test('数字として比べる', () => {
  assert.equal(isOlderVersion('1.3.4', '1.3.5'), true);
  assert.equal(isOlderVersion('1.2.10', '1.3.5'), true);
  assert.equal(isOlderVersion('1.3', '1.3.5'), true);
  assert.equal(isOlderVersion('1.3.5', '1.3.5'), false);
  assert.equal(isOlderVersion('1.10.0', '1.3.5'), false);
});
