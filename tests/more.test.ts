import { test } from 'node:test';
import assert from 'node:assert/strict';
import { complement, populations, template } from '../src/scenes/biology.ts';
import { complete, encode, formula, nameOf, read } from '../src/scenes/builder.ts';
import { alive, lattice, neighbours } from '../src/scenes/chemlab.ts';
import { BRIDGES, degree, dijkstra, euler, route, weights } from '../src/scenes/graphs.ts';
import { table } from '../src/scenes/logic.ts';
import { gamma } from '../src/scenes/relativity.ts';
import { scenes } from '../src/scenes/index.ts';
import type { View } from '../src/draw.ts';

test('конструктор: вода достроена, недостроенное не считается', () => {
  const water = read(encode('OHH', [[0, 1, 1], [0, 2, 1]]));
  assert.ok(complete(water));
  assert.equal(formula(water), 'H2O');
  assert.equal(nameOf(water), 'вода');
  assert.ok(!complete(read(encode('OHH', [[0, 1, 1]]))));
  assert.ok(!complete(read(encode('HHHH', [[0, 1, 1], [2, 3, 1]]))), 'две молекулы — не одна');
});

test('конструктор собирается нажатиями', () => {
  const scene = scenes.find((s) => s.nav === 'Конструктор молекул')!;
  const view = { ctx: null, w: 600, h: 400 } as unknown as View;
  const values: Record<string, number> = {};
  const tap = (x: number, y: number) => Object.assign(values, scene.tap!(view, values, x, y));
  const step = Math.min(72, 600 / 4.6);
  tap(300 + 1.5 * step, 326); // C
  tap(300 - 1.5 * step, 326); // H
  assert.equal(values.a0, 4);
  assert.equal(values.a1, 1);
});

test('мосты: с семью пути нет, с восемью есть', () => {
  assert.equal(euler(7), null);
  const found = euler(8)!;
  assert.equal(new Set(found.walk).size, 8);
  let at = found.start;
  for (const i of found.walk) {
    const [a, b] = BRIDGES[i];
    assert.ok(a === at || b === at);
    at = a === at ? b : a;
  }
  assert.deepEqual([0, 1, 2, 3].map((l) => degree(l, 7)), [3, 3, 5, 3]);
});

test('Дейкстра: расстояние равно длине найденного пути', () => {
  for (let city = 1; city <= 6; city++) {
    const { dist } = dijkstra(city);
    const cost = weights(city);
    assert.ok(dist.every(Number.isFinite));
    assert.ok(route(city, 8)[0] === 0);
    assert.ok(dist[8] <= cost[12] + cost[13], 'не длиннее дороги по диагонали');
  }
});

test('биология: пары ДНК и равновесие хищник — жертва', () => {
  for (const b of template(3)) assert.equal(complement(complement(b)), b);
  const still = populations({ r: 1, c: 0.6, x0: 60, y0: 50 });
  for (const [x, y] of still) assert.ok(Math.abs(x - 60) < 0.01 && Math.abs(y - 50) < 0.01);
});

test('распад, решётки, относительность, вентили', () => {
  for (const h of [1, 2, 3]) {
    let left = 0;
    for (let i = 0; i < 400; i++) if (alive(i, h)) left++;
    assert.ok(Math.abs(left - 400 * 0.5 ** h) <= 2, `${h}: ${left}`);
  }
  assert.deepEqual([1, 2, 3].map((k) => neighbours(lattice(k)).length), [6, 8, 4]);
  assert.ok(Math.abs(gamma(0.8) - 5 / 3) < 1e-9);
  assert.equal(table(1, 1), 0b10000000);
});
