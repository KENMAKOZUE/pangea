import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flowSquare } from '../src/scenes/euclid.ts';
import { treeSquares } from '../src/scenes/numbers.ts';

type P = [number, number];
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const area = (p: P[]) => Math.abs(p.reduce((s, [x, y], i) => {
  const [u, v] = p[(i + 1) % p.length];
  return s + x * v - u * y;
}, 0)) / 2;
const side = (p: P[], i: number) => Math.hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]);
const legs = [2, 3, 4, 5, 6.5, 8];

test('I.47: в начале это настоящие квадраты на катетах', () => {
  for (const a of legs) for (const b of legs) {
    for (const leg of ['a', 'b'] as const) {
      const q = flowSquare(a, b, leg, 0);
      const len = leg === 'a' ? a : b;
      for (let i = 0; i < 4; i++) near(side(q, i), len);
      near(area(q), len * len);
    }
  }
});

test('I.47: площадь не меняется ни в один момент построения', () => {
  for (const a of legs) for (const b of legs) {
    for (let t = 0; t <= 9; t += 0.05) {
      near(area(flowSquare(a, b, 'a', t)), a * a);
      near(area(flowSquare(a, b, 'b', t)), b * b);
    }
  }
});

test('I.47: две части вместе ровно заполняют квадрат на гипотенузе', () => {
  for (const a of legs) for (const b of legs) {
    const c = Math.hypot(a, b);
    const xs = (p: P[]) => [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0]))];
    const ys = (p: P[]) => [Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
    const qb = flowSquare(a, b, 'b', 9);
    const qa = flowSquare(a, b, 'a', 9);
    near(xs(qb)[0], 0);
    near(xs(qb)[1], (b * b) / c);
    near(xs(qa)[0], (b * b) / c);
    near(xs(qa)[1], c);
    for (const q of [qa, qb]) {
      near(ys(q)[0], -c);
      near(ys(q)[1], 0);
    }
  }
});

test('Дерево Пифагора: все фигуры — квадраты, на каждом этаже сумма площадей равна стволу', () => {
  for (const deg of [25, 45, 65]) {
    const floors = new Map<number, number>();
    for (const { level, points } of treeSquares((deg * Math.PI) / 180, 8)) {
      const len = side(points, 0);
      for (let i = 1; i < 4; i++) near(side(points, i), len);
      floors.set(level, (floors.get(level) ?? 0) + area(points));
    }
    for (const sum of floors.values()) near(sum, 1);
  }
});
