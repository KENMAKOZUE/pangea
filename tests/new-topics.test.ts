import { test } from 'node:test';
import assert from 'node:assert/strict';
import { halving, record, start } from '../src/scenes/algorithms.ts';
import { MONTH, eclipse, lit } from '../src/scenes/astronomy.ts';
import { game } from '../src/scenes/chance.ts';
import { ELEMENTS, REACTIONS, cell, count, shells } from '../src/scenes/chemistry.ts';
import { motorState } from '../src/scenes/magnetism.ts';

test('фазы и затмения', () => {
  assert.ok(lit(0) < 1e-9);
  assert.ok(Math.abs(lit(MONTH / 4) - 0.5) < 1e-9);
  assert.ok(Math.abs(lit(MONTH / 2) - 1) < 1e-9);
  assert.equal(eclipse(1, 0), 'total');
  assert.equal(eclipse(1, 0.7), 'partial');
  assert.equal(eclipse(0, 1.2), 'partial');
  assert.equal(eclipse(0, 5), null);
});

test('мотор: больше напряжение — быстрее, перегрузка — стоит', () => {
  const base = { U: 6, B: 0.5, turns: 50, load: 0.1 };
  assert.ok(motorState({ ...base, U: 12 }).omega > motorState(base).omega);
  assert.equal(motorState({ ...base, load: 1 }).omega, 0);
});

test('Монти Холл: доли близки к 1/k и (k−1)/k', () => {
  for (const k of [3, 5, 10]) {
    let stay = 0;
    for (let i = 0; i < 20000; i++) {
      const g = game(i, k);
      assert.equal(g.choice === g.car ? g.other !== g.choice : g.other === g.car, true);
      if (g.choice === g.car) stay++;
    }
    assert.ok(Math.abs(stay / 20000 - 1 / k) < 0.02, `${k}: ${stay / 20000}`);
  }
});

test('сортировки действительно сортируют, поиск находит за log2', () => {
  for (const order of [0, 1, 2]) {
    for (const k of [0, 1, 2]) {
      const a = start(57, order);
      for (const [i, , v] of record(a, k)) if (v >= 0) a[i] = v;
      assert.deepEqual(a, Array.from({ length: 57 }, (_, i) => i + 1));
    }
  }
  for (let x = 1; x <= 1000; x++) {
    const tries = halving(1000, x);
    assert.equal(tries.at(-1)!.mid, x);
    assert.ok(tries.length <= 10);
  }
});

test('элементы: сумма по слоям равна номеру, клетки не совпадают', () => {
  const seen = new Set<string>();
  ELEMENTS.forEach((_, i) => {
    assert.equal(shells(i + 1).reduce((a, b) => a + b), i + 1);
    seen.add(cell(i + 1).join());
  });
  assert.equal(seen.size, 54);
  assert.deepEqual(cell(10), [18, 2]);
  assert.deepEqual(cell(31), [13, 4]);
});

test('реакции: ответы уравнивают атомы', () => {
  REACTIONS.forEach(({ answer }, i) => {
    const [a, b, c, d = 1] = answer;
    assert.ok(count({ r: i + 1, a, b, c, d }).balanced, `реакция ${i + 1}`);
  });
});
