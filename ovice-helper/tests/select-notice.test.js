import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareVersions, selectNoticeVersion } from '../src/content/features/onboarding/select-notice.js';

const versions = ['2.0.10', '2.0.0', '2.0.2'];
const select = (options) => selectNoticeVersion({ versions, seen: [], ...options });

test('版は数として比べる', () => {
  assert.ok(compareVersions('2.0.9', '2.0.10') < 0);
  assert.ok(compareVersions('2.1', '2.0.9') > 0);
  assert.equal(compareVersions('2.0', '2.0.0'), 0);
});

test('版を飛ばして更新しても、未読の案内を古い順に出す', () => {
  assert.equal(select({ current: '2.0.10' }), '2.0.0');
  assert.equal(select({ current: '2.0.10', seen: ['2.0.0'] }), '2.0.2');
  assert.equal(select({ current: '2.0.10', seen: ['2.0.0', '2.0.2'] }), '2.0.10');
  assert.equal(select({ current: '2.0.10', seen: versions }), undefined);
});

test('案内のない版でも、前の版の未読の案内を出す', () => {
  assert.equal(select({ current: '2.0.1' }), '2.0.0');
});

test('今より新しい版の案内は出さない', () => {
  assert.equal(select({ current: '2.0.1', seen: ['2.0.0'] }), undefined);
});

test('初めて入れた人には、入れた版より後の案内だけを出す', () => {
  assert.equal(select({ current: '2.0.0', installed: '2.0.0' }), undefined);
  assert.equal(select({ current: '2.0.10', installed: '2.0.0' }), '2.0.2');
});
