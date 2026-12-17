// Цвета в короткой записи #rgb не должны превращаться в NaN: это ломало градиенты и карточки целого раздела.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blend, shade, tint } from '../src/scenes/chem-art.ts';

test('короткий HEX понимают tint, shade и blend', () => {
  assert.equal(tint('#fff', 0.5), 'rgba(255,255,255,0.5)');
  assert.equal(shade('#fff', 0.5), 'rgb(128,128,128)');
  assert.equal(blend('#000', '#fff', 1), '#ffffff');
  assert.equal(tint('#ffd36a', 1), 'rgba(255,211,106,1)');
});
