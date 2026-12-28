import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isInMeetingRoom } from '../src/content/shared/ovice-page.js';

const inRoom = (position, path = '/ws/space/@1,2') => isInMeetingRoom({ domain: 'space', position }, path);

test('ミーティングルームの中だけを対象にし、マップ上のオブジェクトは含めない', () => {
  assert.equal(inRoom({ roomId: 12 }), true);
  assert.equal(inRoom({ x: 1, y: 2, objectId: 'L1' }), false);
  assert.equal(inRoom({ x: 1, y: 2 }), false);
});

test('ほかのスペースの位置や、位置が分からないときは、ルームの中とみなさない', () => {
  assert.equal(inRoom({ roomId: 12 }, '/ws/other/@1,2'), false);
  assert.equal(isInMeetingRoom(null, '/ws/space/@1,2'), false);
});
