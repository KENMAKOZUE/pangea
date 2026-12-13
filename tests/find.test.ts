import { test } from 'node:test';
import assert from 'node:assert/strict';
import { find } from '../src/find.ts';
import { scenes } from '../src/scenes/index.ts';

test('поиск: по названию, без учёта регистра и ё', () => {
  assert.equal(find(scenes, '').length, scenes.length);
  assert.equal(find(scenes, 'маятник')[0].nav, 'Маятник');
  assert.equal(find(scenes, 'ТВЕРДОЕ')[0].nav, 'Твёрдое, жидкое, газ');
  assert.ok(find(scenes, 'луна').some((s) => s.nav === 'Фазы Луны'));
  assert.ok(find(scenes, 'химия лодка').length === 0);
});
