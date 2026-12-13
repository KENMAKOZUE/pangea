import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caesar, explore, maze, value } from '../src/scenes/codes.ts';
import { daylight, lag, quake } from '../src/scenes/earth.ts';
import { darkShare, whiteShare } from '../src/scenes/life.ts';
import { model, organicName, split } from '../src/scenes/organic.ts';
import { bow, heard, ray } from '../src/scenes/sights.ts';
import { giants } from '../src/home.ts';

test('название расшифровано по буквам', () => {
  assert.equal(giants.map((g) => g.letter).join(''), 'PANGEA');
  assert.ok(giants.every((g) => g.scene));
});

test('радуга: максимум около 42° у красного и 40° у фиолетового', () => {
  const best = (index: number) => Math.max(...Array.from({ length: 100 }, (_, i) => bow(i / 100, index)));
  assert.ok(Math.abs(best(1.331) - 42.3) < 0.3);
  assert.ok(Math.abs(best(1.344) - 40.5) < 0.3);
  const { out } = ray(0.86, 1.331);
  assert.ok(out[0] < 0 && out[1] > 0, 'свет уходит назад и вниз');
  assert.ok(Math.abs((Math.atan2(out[1], -out[0]) * 180) / Math.PI - bow(0.86, 1.331)) < 0.01);
});

test('Доплер, землетрясение, длина дня', () => {
  assert.equal(heard(500, 68), 625);
  assert.ok(Math.abs(lag(420) - 50) < 0.01);
  assert.ok(quake.judge({ d: 420, ans: 420 }, { text: '', fixed: {}, target: 420, hint: '' }).ok);
  assert.ok(Math.abs(daylight(0, 6) - 12) < 0.01);
  assert.ok(daylight(55, 6) > 17 && daylight(55, 12) < 7.5);
});

test('наследственность и отбор', () => {
  assert.equal(whiteShare(2, 2), 0.25);
  assert.equal(whiteShare(2, 3), 0.5);
  assert.equal(whiteShare(1, 3), 0);
  for (const [share, generation] of [[0.5, 3], [0.75, 5], [0.9, 7]]) {
    assert.ok(darkShare(1, generation) > share && darkShare(1, generation - 1) <= share);
  }
});

test('шифр и двоичные числа', () => {
  assert.equal(caesar('ЭВРИКА', 3), 'АЕУЛНГ');
  assert.equal(caesar(caesar('ПАНГЕЯ', 17), -17), 'ПАНГЕЯ');
  assert.equal(value({ b0: 1, b5: 1 }), 33);
});

test('лабиринт: выход всегда есть, поиск в ширину кратчайший', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const wide = explore(seed, 1);
    const deep = explore(seed, 2);
    const open = maze(seed);
    assert.ok(wide.path.length > 5 && wide.path.length <= deep.path.length);
    assert.ok(wide.path.every((i) => open[i]));
  }
});

test('органика и равновесие', () => {
  assert.equal(organicName(3, 2), 'этанол');
  const count = (family: number, carbons: number) => ['C', 'H', 'O'].map((el) => model(family, carbons).atoms.filter((a) => a.el === el).length);
  for (let k = 1; k <= 6; k++) {
    assert.deepEqual(count(1, k), [k, 2 * k + 2, 0]);
    if (k > 1) assert.deepEqual(count(2, k), [k, 2 * k, 0]);
    assert.deepEqual(count(3, k), [k, 2 * k + 2, 1]);
  }
  assert.ok(split(25, 0.04) > 0.15 && split(25, 0.04) < 0.25);
  for (const target of [25, 50, 75]) {
    assert.ok(Array.from({ length: 121 }, (_, i) => i).some((temp) => Math.abs(split(temp, 0.04) * 100 - target) <= 1.5), `${target}`);
  }
});
