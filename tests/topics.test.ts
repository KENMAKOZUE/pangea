// Физика, биология и Земля в новых темах считаются верно.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ride, spinRate, natural, response, venturi, efficiency } from '../src/scenes/motion.ts';
import { critical, escape, threshold, multiply } from '../src/scenes/quantum.ts';
import { brightness, depth, level, recession, tideRange } from '../src/scenes/cosmos.ts';
import { alveolar, bands, illness, urine, whereAt } from '../src/scenes/body.ts';
import { GENES, limiter, mutate, rate, translate } from '../src/scenes/cell.ts';
import { bend, oxbow, snowline, terminus } from '../src/scenes/rocks.ts';
import { scenes } from '../src/scenes/index.ts';

const close = (a: number, b: number, e = 0.01) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('горки: без трения скорость следует из высоты, выше старта тележка не поднимется', () => {
  for (const t of [1, 2, 3, 4]) {
    const now = ride(14, 10, 0, t);
    close(now.v, Math.sqrt(2 * 9.81 * (14 - now.height)), 0.15);
  }
  for (let t = 0; t < 14; t += 0.5) assert.ok(ride(8, 16, 0, t).x < 36, 'высокую горку не перевалить');
});

test('вращение, резонанс, Бернулли и Карно', () => {
  assert.ok(spinRate(0, 1) > spinRate(100, 1));
  close(spinRate(100, 1.5), 1.5);
  close(natural(40, 1), 1.0066);
  assert.ok(response(1, 1, 10) > 4.9 && response(3, 1, 10) < 0.2);
  close(venturi(10, 50).fast, 20);
  close(venturi(10, 50).drop, 180);
  close(efficiency(600, 300), 0.5);
});

test('свет и ядро: пороги и коэффициент размножения', () => {
  close(critical(1.5), 41.81);
  assert.ok(escape(400, 2) > 0 && escape(700, 2) < 0);
  close(threshold(1), 590.4, 0.1);
  close(multiply(60), 1);
});

test('космос: транзит, приливы, закон Хаббла', () => {
  close(depth(10.9), 1, 0.001);
  close(brightness(0, 10.9), 0.99, 0.0001);
  assert.equal(brightness(2, 10.9), 1);
  close(tideRange(0), 1.46);
  close(tideRange(29.5 / 4), 0.54);
  close(level(0, 0), 1.46);
  assert.equal(recession(70, 100), 7000);
});

test('тело и клетка', () => {
  close(alveolar(12, 0.5), 4.2);
  close(bands(2.4).light, 0.8);
  close(urine(99), 1.8);
  assert.equal(whereAt(1)[0], 1);
  assert.ok(illness(true).peak < illness(false).peak);
  assert.ok(illness(false).virus(21) < 0.5);
  assert.equal(rate(100, 100), 100);
  assert.equal(limiter(20, 90), 1);
  assert.equal(limiter(90, 20), 2);
  for (const gene of GENES) {
    assert.equal(translate(gene).length, 6);
    for (let spot = 2; spot <= 6; spot++) {
      const broken = mutate(gene, spot);
      if (broken !== gene) assert.equal(translate(broken).length, spot - 1);
    }
  }
});

test('Земля: ледник отступает в тепле, изгиб реки растёт и прорывается', () => {
  assert.ok(terminus(1, 100) > terminus(0, 100));
  assert.equal(terminus(1, 100) - terminus(0, 100), 300);
  assert.ok(snowline(0, 140) < snowline(0, 100));
  assert.ok(bend(70) > bend(20));
  assert.ok(oxbow(90) && !oxbow(50));
});

test('задачи новых тем решаемы ползунками', () => {
  for (const scene of scenes.slice(-22)) {
    for (let round = 0; round < 40; round++) {
      const task = scene.makeTask();
      const free = scene.params.filter((p) => !(p.key in task.fixed));
      let values = [Object.fromEntries(scene.params.map((p) => [p.key, p.value]))];
      Object.assign(values[0], task.fixed);
      for (const p of free) {
        values = values.flatMap((v) => Array.from({ length: Math.round((p.max - p.min) / p.step) + 1 }, (_, i) => ({ ...v, [p.key]: +(p.min + i * p.step).toFixed(4) })));
        if (values.length > 5000) break;
      }
      assert.ok(values.some((v) => scene.judge(v, task).ok), `${scene.nav}: ${task.text}`);
    }
  }
});
