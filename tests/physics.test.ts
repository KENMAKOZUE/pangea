import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, acceleration, coast, pushed, recoil, stopTime } from '../src/physics.ts';

const near = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);

test('I: без трения скорость постоянна', () => {
  near(coast(3, 0, 10).v, 3);
  near(coast(3, 0, 10).x, 30);
});

test('I: тормозной путь v²/(2μg) и тело не едет назад', () => {
  const end = coast(4, 0.1, stopTime(4, 0.1) + 5);
  near(end.x, 16 / (2 * 0.1 * G));
  near(end.v, 0);
});

test('II: a = F/m, вдвое больше масса — вдвое меньше ускорение', () => {
  near(acceleration(20, 4, 0), 5);
  near(acceleration(20, 8, 0), 2.5);
  near(pushed(20, 4, 0, 2).x, 10);
});

test('II: сила слабее трения не сдвигает тело', () => {
  near(acceleration(3, 5, 0.2), 0);
});

test('III: суммарный импульс пары равен нулю', () => {
  for (const t of [0.2, 0.5, 3]) near(60 * recoil(120, 60, 0.5, t).v - 90 * recoil(120, 90, 0.5, t).v, 0);
});
