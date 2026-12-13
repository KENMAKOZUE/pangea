import { test } from 'node:test';
import assert from 'node:assert/strict';
import { energy, motion, pair } from '../src/scenes/chaos.ts';
import { image, trace } from '../src/scenes/optics.ts';

const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('двойной маятник: энергия сохраняется', () => {
  for (const theta of [1, 2, 2.9]) {
    const p = { L1: 1, L2: 0.7, m2: 2, theta: 0, delta: 0 };
    const frames = motion(p, theta);
    const start = energy(frames[0], p);
    for (const s of frames) near(energy(s, p), start, 0.02);
  }
});

test('двойной маятник: хаос при большом угле и спокойствие при малом', () => {
  const p = { L1: 1, L2: 1, m2: 1, delta: 0.1 };
  assert.ok(pair({ ...p, theta: 120 }).apart < 20);
  assert.equal(pair({ ...p, theta: 20 }).apart, Infinity);
});

test('линза: лучи из одной точки сходятся в изображении', () => {
  for (const [f, d] of [[15, 40], [10, 15], [30, 80], [-10, 25]]) {
    const di = image(f, d);
    const h = 8;
    for (const hit of [8, 0, -5]) {
      const path = trace(-d, h, (hit - h) / d, [[0, f]], 100);
      const [, y] = path[1];
      const u = (path[2][1] - y) / 100;
      near(y + u * di, (-h * di) / d);
    }
  }
});

test('телескоп: при L = F1 + F2 пучок выходит параллельным, увеличение F1/F2', () => {
  for (const [F, f] of [[50, -10], [40, 20]]) {
    const out = [-5, 5].map((y) => {
      const path = trace(-20, y, -0.03, [[0, F], [F + f, f]], 200);
      return (path[3][1] - path[2][1]) / (200 - F - f);
    });
    near(out[0], out[1]);
    near(out[0] / -0.03, -F / f);
  }
});
