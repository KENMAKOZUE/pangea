import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eccentricAnomaly, period, position } from '../src/orbit.ts';

const near = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);

test('уравнение Кеплера решается при любом эксцентриситете ползунка', () => {
  for (const e of [0, 0.3, 0.6, 0.8]) {
    for (let M = 0; M < 6.28; M += 0.1) {
      const E = eccentricAnomaly(M, e);
      near(E - e * Math.sin(E), M);
    }
  }
});

test('I: сумма расстояний до двух фокусов равна 2a', () => {
  const a = 5;
  const e = 0.6;
  for (let k = 0; k < 1; k += 0.07) {
    const p = position(a, e, k);
    near(p.r + Math.hypot(p.x + 2 * a * e, p.y), 2 * a);
  }
});

test('II: за равное время заметается равная площадь', () => {
  const area = (from: number) => {
    let s = 0;
    for (let i = 0; i < 400; i++) {
      const p = position(3, 0.7, from + (i * 0.125) / 400);
      const q = position(3, 0.7, from + ((i + 1) * 0.125) / 400);
      s += Math.abs(p.x * q.y - p.y * q.x) / 2;
    }
    return s;
  };
  near(area(0), area(0.4), 1e-3);
});

test('III: вчетверо большая орбита — в восемь раз длиннее год', () => {
  near(period(4), 8);
  near(period(9), 27);
});
