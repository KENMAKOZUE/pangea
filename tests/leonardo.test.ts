import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fallen, fallTime, flap, flight, landing, ornithopter, hoverPower, terminal } from '../src/leonardo/flight.ts';
import { bridgeForces, bridgeSize, cartRange, catapultStage, shot, armBreaks, bridgeFails, train } from '../src/leonardo/machines.ts';

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('мост: полукруг даёт пролёт 2R и высоту R', () => {
  const { R, span, rise } = bridgeSize(3, 12, 15);
  near(span, 2 * R);
  near(rise, R);
});

test('парашют: пройденный путь и время падения согласованы, скорость выходит на предел', () => {
  const vt = terminal(7, 165);
  near(fallen(fallTime(vt, 100), vt), 100);
  near((fallen(20.001, vt) - fallen(20, vt)) / 0.001, vt, 1e-4);
  near(0.5 * 1.2 * 1 * 49 * vt * vt, 165 * 9.81, 1e-6);
});

test('винт: вдвое больший радиус — вдвое меньшая мощность', () => {
  near(hoverPower(200, 4) / hoverPower(200, 2), 0.5);
});

test('катапульта и тележка: энергия сходится', () => {
  const s = shot(90, 2, 45);
  near(0.5 * 2 * s.v ** 2, 0.5 * s.energy);
  near(cartRange(8, 40) * 0.05 * 40 * 9.81, 0.5 * (16 * Math.PI) ** 2);
});

test('крылья: сила растёт как квадрат частоты, мощность — как куб', () => {
  near(flap(10, 2).lift / flap(10, 1).lift, 4);
  near(flap(10, 2).power / flap(10, 1).power, 8);
});

test('катапульта: камень уходит из чаши в точке выстрела и падает на уровень поля', () => {
  const view = { ctx: null as never, w: 940, h: 660 };
  for (const alpha of [30, 90, 120]) for (const angle of [15, 45, 75]) {
    const p = { alpha, angle, m: 2, d: 12 };
    const before = catapultStage(view, p, 0.6 - 1e-6);
    const after = catapultStage(view, p, 0.6 + 1e-6);
    near(before.stone[0], after.stone[0], 0.02);
    near(before.stone[1], after.stone[1], 0.02);
    near(before.stone[0], before.muzzle[0], 0.02);
    const end = catapultStage(view, p, 100);
    near(end.stone[1], end.field);
    near((end.stone[0] - end.muzzle[0]) / end.unit, end.s.range);
    // взведённая чаша не уходит под пол
    assert.ok(catapultStage(view, p, 0).tip[1] < end.floor - 15);
    // скорость чаши в момент выстрела направлена под заданным углом
    const a = catapultStage(view, p, 0.599).tip;
    near(Math.atan2(a[1] - before.tip[1], before.tip[0] - a[0]) * 180 / Math.PI, angle, 1);
  }
});

test('мост: распор трёхшарнирной арки с грузом посередине равен PS/4f', () => {
  const { span, rise } = bridgeSize(3, 8, 11);
  const empty = bridgeForces(3, 8, 11, 15, 0);
  const loaded = bridgeForces(3, 8, 11, 15, 100);
  near(loaded.H - empty.H, (100 * 9.81 * span) / (4 * rise), 1e-6);
  near(loaded.left + loaded.right, empty.W + 100 * 9.81);
  near(bridgeForces(3, 8, 11, 15, 100, 0.2).H, bridgeForces(3, 8, 11, 15, 100, 0.8).H, 1e-6);
});

test('крылья: слабые падают, сильные летят, тонкий брус ломается', () => {
  const weak = flight({ b: 8, f: 2, m: 150, d: 9, P: 0.3 });
  assert.ok(weak.falls && !weak.broken);
  assert.ok(weak.f < 2, 'человек не может махать так часто');
  near(weak.height(0), 30);
  near(weak.height(weak.landsAt), 0, 1e-6);
  assert.ok(landing(weak.speed(weak.landsAt)) === 'crash');
  const strong = flight({ b: 10, f: 3, m: 90, d: 12, P: 45 });
  assert.ok(!strong.falls && !strong.broken && strong.height(3) > 30);
  const thin = flight({ b: 12, f: 3, m: 90, d: 4, P: 45 });
  assert.ok(thin.broken && thin.falls);
});

test('поломки: рычаг, зуб, берега и брёвна ломаются только при перегрузке', () => {
  assert.ok(armBreaks(120, 5) && !armBreaks(90, 10));
  assert.ok(train(8, 8, 200, 200).broken && !train(12, 36, 20, 30).broken);
  assert.ok(train(36, 8, 5, 100).stall);
  const p = { L: 3, n: 8, theta: 11, d: 15, load: 80, mu: 1.5 };
  assert.equal(bridgeFails(p, p.load), null);
  assert.equal(bridgeFails({ ...p, mu: 0.3 }, p.load), 'slide');
  assert.equal(bridgeFails({ ...p, d: 8, mu: 3 }, 2000), 'break');
});

test('крылья: правильный ответ задачи действительно не падает', () => {
  for (let i = 0; i < 60; i++) {
    const task = ornithopter.makeTask();
    const s = flight({ ...task.fixed, f: task.target } as never);
    assert.ok(!s.falls && !s.broken, task.text);
  }
});
