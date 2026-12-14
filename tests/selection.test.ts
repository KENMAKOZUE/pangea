import assert from 'node:assert/strict';
import { test } from 'node:test';
import { noticeable } from '../src/scenes/life.ts';

test('птица замечает только тех, кто отличается от коры', () => {
  assert.deepEqual([noticeable(1, false), noticeable(1, true)], [true, false]);
  assert.deepEqual([noticeable(2, false), noticeable(2, true)], [false, true]);
  assert.deepEqual([noticeable(3, false), noticeable(3, true)], [true, true]);
});
