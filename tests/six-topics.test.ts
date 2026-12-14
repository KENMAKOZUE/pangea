// Физика шести тем: поле, индукция, две щели, нерв, вулканы, чёрная дыра.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { axisField, brightness, emf, fringe, peak } from '../src/scenes/fields.ts';
import { CRITICAL, eruption, horizon, membrane, ray } from '../src/scenes/nature.ts';

test('поле двух зарядов гаснет там, где силы равны', () => {
  for (const [q1, q2, x] of [[4, 1, 20], [1, 4, 10], [9, 4, 18], [4, 4, 15]]) assert.ok(Math.abs(axisField(q1, q2, x)) < 1e-6);
  assert.ok(axisField(4, -4, 15) > 0); // от плюса к минусу
});

test('напряжение меняет знак посередине и растёт со скоростью', () => {
  assert.equal(emf(300, 1, 1, 0), 0);
  assert.equal(emf(300, 1, 1, -0.02), -emf(300, 1, 1, 0.02));
  assert.ok(Math.abs(peak(300, 2, 1) - 2 * peak(300, 1, 1)) < 1e-9);
  for (const x of [0.005, 0.03, 0.08]) assert.ok(emf(300, 1, 1, x) * 1000 <= peak(300, 1, 1));
});

test('полосы: максимум в центре и через λL/d', () => {
  assert.equal(brightness(0, 550, 2, 0.5, 0.05), 1);
  const step = fringe(550, 2, 0.5);
  assert.ok(Math.abs(step - 2.2) < 1e-9);
  assert.ok(brightness(step / 2, 550, 2, 0.5, 0.05) < 1e-9);
  assert.ok(brightness(step, 550, 2, 0.5, 0.05) > 0.9);
});

test('слабый сигнал не даёт импульса, сильный даёт всегда один и тот же', () => {
  assert.ok(membrane(1, 14) < -55);
  assert.equal(membrane(1, 15), 40);
  assert.equal(membrane(1, 30), 40);
});

test('тип извержения', () => {
  assert.equal(eruption(48, 1), 1);
  assert.equal(eruption(60, 4), 2);
  assert.equal(eruption(72, 4), 3);
});

test('луч захватывается ближе критического прицела, а далёкий отклоняется на 2r_s/b', () => {
  assert.ok(Math.abs(CRITICAL - 2.598) < 0.001);
  assert.equal(ray(CRITICAL - 0.05).captured, true);
  assert.equal(ray(CRITICAL + 0.05).captured, false);
  const far = (ray(40).bend * Math.PI) / 180;
  assert.ok(Math.abs(far - 2 / 40) < 0.006, `${far}`);
  assert.ok(Math.abs(horizon(10) - 29.5) < 1e-9);
});
