import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BONDS, outerAfter } from '../src/scenes/bonds.ts';
import { family } from '../src/scenes/chemistry.ts';
import { halfTime, product, state } from '../src/scenes/matter.ts';
import { acidity, gases } from '../src/scenes/solutions.ts';

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('после связи внешний слой заполнен', () => {
  for (const bond of BONDS) {
    const after = outerAfter(bond);
    for (const [i, atom] of [bond.a, bond.b].entries()) assert.equal(after[i], atom.symbol === 'H' ? 2 : 8, bond.name);
  }
});

test('состояния вещества', () => {
  assert.equal(state(1, -10), 0);
  assert.equal(state(1, 20), 1);
  assert.equal(state(1, 120), 2);
  assert.equal(state(3, -200), 1);
});

test('скорость реакции: половина за t½, +10° вдвое быстрее', () => {
  const p = { T: 20, count: 40, cat: 0 };
  near(product(p, halfTime(p)), 20);
  near(halfTime({ ...p, T: 30 }), halfTime(p) / 2);
});

test('pH и электролиз', () => {
  near(acidity(0.1, 0), 1);
  near(acidity(0.1, 20), 7);
  assert.ok(acidity(0.1, 19.5) < 4 && acidity(0.1, 20.5) > 10);
  const { hydrogen, oxygen } = gases({ I: 1, minutes: 10 });
  near(hydrogen, 2 * oxygen);
  near(hydrogen, 76.02, 0.05);
});

test('семейства элементов', () => {
  assert.equal(family(1)[0], 'неметалл');
  assert.equal(family(11)[0], 'щелочной металл');
  assert.equal(family(17)[0], 'галоген');
  assert.equal(family(26)[0], 'переходный металл');
  assert.equal(family(54)[0], 'благородный газ');
});
