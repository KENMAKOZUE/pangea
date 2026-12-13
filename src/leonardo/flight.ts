// Летательные замыслы Леонардо: парашют, воздушный винт, орнитоптер.
import { line, text } from '../draw.ts';
import { G } from '../physics.ts';
import { BLUE, GREEN, RED, YELLOW, blue, green, rad, red, vector, yellow, type P } from '../scenes/common.ts';
import { caption } from '../scenes/euclid.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import type { View } from '../draw.ts';
import { INK_DIM, IRON, LINEN, OAK, WOOD, beam, circlePoints, endGrain, ink, person, rope, shadow, sheet, solid } from './sketch.ts';

const AIR = 1.2; // плотность воздуха, кг/м³
const DRAG = 1; // коэффициент сопротивления пирамиды (принят)
const HEIGHT = 100; // м

/** Чем кончается приземление с такой скоростью. */
export const landing = (v: number) => (v <= 5 ? 'soft' : v <= 8 ? 'hard' : 'crash');

export const terminal = (side: number, m: number) => Math.sqrt((2 * m * G) / (AIR * DRAG * side * side));
/** Путь при падении из покоя с сопротивлением ∝ v². */
export const fallen = (t: number, vt: number) => ((vt * vt) / G) * Math.log(Math.cosh((G * t) / vt));
export const fallTime = (vt: number, height: number) => (vt / G) * Math.acosh(Math.exp((G * height) / (vt * vt)));

export const parachute: Scene = {
  section: 'Леонардо',
  nav: 'Парашют',
  title: 'Парашют-пирамида',
  subtitle: 'Полотняная пирамида на шестах. Чем шире основание, тем тише приземление. Высота 100 м.',
  params: [
    { key: 'a', label: 'Сторона основания', unit: 'м', color: RED, min: 3, max: 10, step: 0.5, value: 7 },
    { key: 'm', label: 'Масса с парашютом', unit: 'кг', color: BLUE, min: 60, max: 180, step: 5, value: 165 },
  ],
  legend: [[RED, 'полотно'], [BLUE, 'вес'], [GREEN, 'сопротивление воздуха'], [YELLOW, 'скорость']],

  makeTask() {
    const m = pick([80, 100, 130, 165]);
    const limit = pick([5, 6, 7]);
    let side = 3;
    while (terminal(side, m) > limit && side < 10) side += 0.5;
    return {
      text: `Масса ${m} кг. Сделай самый маленький парашют, чтобы приземлиться не быстрее ${limit} м/с.`,
      fixed: { m },
      target: side,
      hint: `v=\\sqrt{\\dfrac{2${blue('m')}g}{\\rho\\,C\\,${red('a')}^2}}`,
    };
  },

  formulas(p, task) {
    const law = `${blue('m')}g=\\tfrac12\\rho\\,C\\,${red('a')}^2\\,${yellow('v')}^2`;
    const speed = `${yellow('v')}=\\sqrt{\\dfrac{2${blue('m')}g}{\\rho C ${red('a')}^2}}`;
    if (task) return [law, speed];
    const vt = terminal(p.a, p.m);
    return [law, `${speed}=${yellow(n(vt))}\\,\\text{м/с}`, `\\text{это как прыжок с}\\;h=\\dfrac{v^2}{2g}=${n((vt * vt) / (2 * G), 2)}\\,\\text{м}`];
  },

  duration: () => 8,

  draw(view, p, t) {
    const { w, h } = view;
    sheet(view, 'paracadute');
    const vt = terminal(p.a, p.m);
    const total = fallTime(vt, HEIGHT);
    const real = (t / 8) * total;
    const drop = Math.min(HEIGHT, fallen(real, vt));
    const v = t >= 8 ? vt : vt * Math.tanh((G * real) / vt);
    const ground = h - 58;
    const size = 26 + p.a * 9; // размер пирамиды на экране
    const startY = 46 + size * 1.5;
    const feet = startY + ((ground - startY) * drop) / HEIGHT;
    const x = w / 2;
    // холмы и башня высотой 100 м
    const hill = (lift: number, phase: number): P[] => [[14, ground + 16], ...Array.from({ length: 25 }, (_, i): P => [14 + ((w - 28) * i) / 24, ground - lift - Math.sin(i * 0.5 + phase) * lift * 0.5]), [w - 14, ground + 16]];
    solid(view, hill(34, 1), ['#27322b', '#111813'], [0, ground - 50], [0, ground], '#2f3d33', 1);
    solid(view, hill(14, 4), ['#4a3d26', '#1b150c'], [0, ground - 20], [0, ground + 16], '#5a4a2e', 1);
    for (let k = 0; k < 4; k++) {
      const cx = ((k * 0.31 * w + t * 6) % (w + 120)) - 60;
      const cy = startY + (ground - startY) * (0.12 + 0.17 * k);
      for (const [dx, r] of [[0, 17], [18, 12], [-17, 11]]) solid(view, circlePoints([cx + dx, cy], r, 0, Math.PI * 2, 20, 0.55), ['#55606a', '#1c2229'], [cx, cy - r], [cx, cy + r], '#000', 0, 0.35);
    }
    const tower: P[] = [[w - 74, ground], [w - 70, startY - 8], [w - 46, startY - 8], [w - 42, ground]];
    solid(view, tower, ['#8a7a63', '#3b3226'], [w - 74, 0], [w - 42, 0], '#1f1910');
    for (let y = startY + 6, row = 0; y < ground - 8; y += 14, row++) {
      ink(view, [[w - 71, y], [w - 45, y]], '#2a2318', 0.8);
      ink(view, [[w - 64 + (row % 2) * 12, y], [w - 64 + (row % 2) * 12, y + 14]], '#2a2318', 0.8);
    }
    for (let k = 0; k < 3; k++) solid(view, [[w - 72 + k * 11, startY - 8], [w - 72 + k * 11, startY - 17], [w - 65 + k * 11, startY - 17], [w - 65 + k * 11, startY - 8]], ['#8a7a63', '#4b4030'], [w - 72, startY - 17], [w - 65, startY - 8], '#1f1910');
    // шкала высоты
    for (let m = 0; m <= HEIGHT; m += 25) {
      const y = ground - ((ground - startY) * m) / HEIGHT;
      line(view, 24, y, 34, y, INK_DIM);
      text(view, `${m} м`, 40, y + 4, undefined, 'left');
    }
    const man = 40;
    const base = feet - man - size * 0.55;
    // покачивание нарисовано для живости, в расчёт не входит
    const fate = t >= 8 ? landing(vt) : null;
    const sway = t > 0 && t < 8 ? Math.sin(t * 2.4) * size * 0.03 : 0;
    const apex: P = [x + sway * 2, base - size * 0.85];
    const l: P = [x - size / 2, base];
    const r: P = [x + size / 2, base];
    const back: P = [x + size * 0.16, base - size * 0.2];
    const front: P = [x - size * 0.1, base + size * 0.09];
    if (fate !== 'crash') rope(view, [back, [x, feet - man * 0.68]], 1.2);
    if (fate === 'crash') {
      // жёсткий удар: шесты ломаются, полотно накрывает землю
      const cloth: P[] = [[x - size * 0.75, ground], [x - size * 0.3, ground - size * 0.28], [x - size * 0.05, ground - size * 0.1], [x + size * 0.28, ground - size * 0.34], [x + size * 0.7, ground]];
      solid(view, cloth, LINEN, cloth[1], cloth[4], '#6b5632');
      beam(view, [x - size * 0.6, ground - 2], [x - size * 0.1, ground - size * 0.45], 4);
      beam(view, [x + size * 0.15, ground - size * 0.2], [x + size * 0.75, ground - 8], 4);
      ink(view, [[x + size * 0.5, ground - 4], [x + size * 0.5 + man * 0.7, ground - 6]], '#b5543c', 8);
      solid(view, circlePoints([x + size * 0.5 + man * 0.85, ground - 7], man * 0.1), ['#e8bd98', '#a06f50'], [x, ground - 12], [x, ground]);
      dust(view, [x, ground], size, 1);
    } else {
      // четыре грани полотняной пирамиды на шестах
      solid(view, [apex, back, r], ['#8d7b55', '#5b4d33'], apex, r, '#3a2c18', 1, 0.9);
      solid(view, [apex, l, back], ['#9d8a63', '#6a5a3c'], apex, l, '#3a2c18', 1, 0.75);
      solid(view, [apex, l, front], LINEN, apex, l, '#6b5632');
      solid(view, [apex, front, r], ['#e6d6ae', '#8a764f'], apex, r, '#6b5632');
      for (const [p, q] of [[l, front], [front, r]] as const) {
        for (const k of [0.33, 0.66]) ink(view, [[apex[0] + (p[0] - apex[0]) * k, apex[1] + (p[1] - apex[1]) * k], [apex[0] + (q[0] - apex[0]) * k, apex[1] + (q[1] - apex[1]) * k]], 'rgba(110,88,50,0.7)', 0.8);
      }
      for (const corner of [l, front, r]) ink(view, [apex, corner], RED, 1.8);
      ink(view, [l, front, r], RED, 2.2);
      for (const corner of [l, front, r]) {
        rope(view, [corner, [x, feet - man * 0.68]], 1.2);
        endGrain(view, corner, 3);
      }
      person(view, x, feet, man, 0.5 + sway * 0.2, [x, feet - man * 0.68]);
      if (fate === 'hard') dust(view, [x, ground], size * 0.5, 1);
    }
    const mid = feet - man / 2;
    const scale = 46 / (p.m * G);
    const drag = 0.5 * AIR * DRAG * p.a * p.a * v * v;
    if (fate === 'crash') {
      caption(view, `Разбился: купол слишком мал для такого веса (${ru(vt)} м/с, ${ru(total)} с)`);
      return;
    }
    vector(view, [x + 26, mid], [x + 26, mid + p.m * G * scale], BLUE);
    vector(view, [x + size / 2 + 12, base], [x + size / 2 + 12, base - drag * scale], GREEN);
    vector(view, [x - 26, mid], [x - 26, mid + v * 5], YELLOW);
    text(view, `${ru(v)} м/с`, x - 34, mid + 4, YELLOW, 'right');
    const word = { soft: 'Мягкая посадка', hard: 'Жёсткая посадка: можно сломать ноги', crash: 'Разбился: купол слишком мал для такого веса' }[landing(vt)];
    caption(view, t >= 8 ? `${word} (${ru(vt)} м/с, ${ru(total)} с)` : t === 0 ? 'Старт с высоты 100 м' : `Высота ${ru(HEIGHT - drop, 0)} м`);
  },

  judge(p, task) {
    return p.a === task.target
      ? { ok: true, message: `Мягкая посадка: ${ru(terminal(p.a, p.m))} м/с.` }
      : { ok: false, message: p.a < task.target ? `Слишком быстро: ${ru(terminal(p.a, p.m))} м/с.` : 'Садится мягко, но парашют можно сделать меньше.' };
  },
};

/** Наименьшая мощность зависания по теории идеального винта. */
export const hoverPower = (m: number, R: number) => Math.sqrt((m * G) ** 3 / (2 * AIR * Math.PI * R * R));

/** Клубы пыли при ударе о землю. */
function dust(view: View, [x, y]: P, spread: number, strength: number) {
  for (let i = 0; i < 9; i++) {
    const dx = (i - 4) * spread * 0.22;
    const r = (5 + ((i * 7) % 9)) * (1 + spread / 160);
    solid(view, circlePoints([x + dx, y - r * 0.4], r, 0, Math.PI * 2, 18, 0.7), ['#b9a784', '#5d5037'], [x + dx, y - r], [x + dx, y], '#000', 0, 0.5 * strength);
  }
}

function cloud(view: View, [x, y]: P) {
  for (const [dx, r] of [[0, 17], [18, 12], [-17, 11]]) solid(view, circlePoints([x + dx, y], r, 0, Math.PI * 2, 20, 0.55), ['#55606a', '#1c2229'], [x, y - r], [x, y + r], '#000', 0, 0.45);
}

function powerBars(view: View, need: number, have: number) {
  const { w, h } = view;
  const max = Math.max(need, have);
  const width = Math.min(260, w * 0.6);
  const x = (w - width) / 2;
  for (const [i, value, color, name] of [[0, need, RED, 'нужно'], [1, have, GREEN, 'есть']] as const) {
    const y = h - 74 + i * 18;
    line(view, x, y, x + Math.max(2, (width * value) / max), y, color, 7);
    text(view, `${name} ${ru(value / 1000)} кВт`, x, y - 6, color, 'left');
  }
}

export const screw: Scene = {
  section: 'Леонардо',
  nav: 'Воздушный винт',
  title: 'Воздушный винт',
  subtitle: 'Полотняная спираль должна была ввинтиться в воздух. Посчитаем, хватит ли на это людей.',
  params: [
    { key: 'R', label: 'Радиус винта', unit: 'м', color: RED, min: 1, max: 8, step: 0.1, value: 2.5 },
    { key: 'm', label: 'Масса с экипажем', unit: 'кг', color: BLUE, min: 60, max: 400, step: 10, value: 300 },
    { key: 'P', label: 'Мощность двигателя', unit: 'кВт', color: GREEN, min: 0.5, max: 16, step: 0.5, value: 1 },
  ],
  legend: [[RED, 'винт и нужная мощность'], [BLUE, 'груз'], [GREEN, 'доступная мощность']],

  makeTask() {
    const [m, P] = pick([[100, 4], [200, 8], [120, 3], [80, 2], [160, 6]]);
    let R = 1;
    while (hoverPower(m, R) > P * 1000 && R < 8) R = Math.round((R + 0.1) * 10) / 10;
    return {
      text: `Дадим винту современный мотор на ${P} кВт. Масса ${m} кг. Какой наименьший радиус позволит взлететь?`,
      fixed: { m, P },
      target: R,
      hint: `P=\\sqrt{\\dfrac{(${blue('m')}g)^3}{2\\rho\\,\\pi ${red('R')}^2}}`,
    };
  },

  formulas(p, task) {
    const law = `P_{\\min}=\\sqrt{\\dfrac{(${blue('m')}g)^3}{2\\rho\\,\\pi ${red('R')}^2}}`;
    if (task) return [law];
    const need = hoverPower(p.m, p.R) / 1000;
    return [`${law}=${red(n(need))}\\,\\text{кВт}`, `${green('P')}=${green(n(p.P))}\\,\\text{кВт}`,
      `\\text{четверо людей}\\approx 1{,}2\\,\\text{кВт}`];
  },

  duration: () => 6,

  draw(view, p, t) {
    const { w, h } = view;
    sheet(view, 'vite aerea');
    const need = hoverPower(p.m, p.R);
    const flies = p.P * 1000 >= need;
    const ratio = Math.min(2, (p.P * 1000) / need);
    // избыток мощности идёт на подъём: v = (P − P_min) / mg
    const climb = flies ? (p.P * 1000 - need) / (p.m * G) : 0;
    const height = climb * Math.max(0, t - 1);
    const lift = flies ? Math.min(h * 0.16, t * t * 5 + height * 6) : 0;
    const tired = !flies && p.P <= 2.4 && t > 3.5; // людей надолго не хватает
    const x = w / 2;
    const ground = h - 104 - lift;
    const size = Math.min(w * 0.32, 40 + p.R * 22);
    const spin = tired ? 3.5 * 5 * ratio + (1 - Math.exp(-(t - 3.5))) * 5 * ratio : t * 5 * ratio;
    ink(view, [[14, h - 104], [w - 14, h - 104]], INK_DIM);
    // площадка: деревянный круг с бортом и стойками
    const floor = ground - 12;
    if (lift < 2) shadow(view, [x, h - 100], size * 0.95);
    const disc = (y: number, r: number) => circlePoints([x, y], r, 0, Math.PI * 2, 48, 0.2);
    solid(view, disc(floor + 10, size * 0.82), OAK, [x - size, floor], [x + size, floor + 20]);
    solid(view, disc(floor, size * 0.82), WOOD, [x - size, floor - 10], [x + size, floor + 10]);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + spin * 0.3;
      ink(view, [[x, floor], [x + Math.cos(a) * size * 0.82, floor + Math.sin(a) * size * 0.164]], 'rgba(40,22,8,0.6)', 0.8);
    }
    const top = Math.max(58, floor - 50 - size * 1.15);
    const low = floor - 54;
    // спиральный парус: полосы между мачтой и кромкой, сначала дальние
    const at = (f: number, outer: number): P => {
      const a = f * Math.PI * 4 + spin;
      const r = (size - f * size * 0.45) * outer;
      return [x + r * Math.cos(a), low - f * (low - top) + r * 0.26 * Math.sin(a)];
    };
    const strips = Array.from({ length: 72 }, (_, i) => ({ i, depth: Math.sin(((i + 0.5) / 72) * Math.PI * 4 + spin) }));
    const sail = (near: boolean) => {
      for (const { i, depth } of strips.filter((q) => (q.depth >= 0) === near).sort((a, b) => a.depth - b.depth)) {
        const f0 = i / 72;
        const f1 = (i + 1) / 72;
        const shade = Math.round(150 + 75 * depth);
        const color = `rgb(${shade + 12},${shade - 4},${shade - 40})`;
        const quad = [at(f0, 0.12), at(f0, 1), at(f1, 1), at(f1, 0.12)];
        solid(view, quad, [color, color], quad[0], quad[1], '#000', 0, 0.94);
        ink(view, [at(f0, 1), at(f1, 1)], RED, 2.4);
        if (i % 6 === 0) ink(view, [at(f0, 0.12), at(f0, 1)], '#6b5632', 1);
      }
    };
    sail(false);
    beam(view, [x, floor], [x, top - 14], 9);
    sail(true);
    // растяжки от кромки к основанию мачты
    for (const fk of [0.08, 0.33, 0.58, 0.83]) rope(view, [at(fk, 1), [x, floor - 6]], 1);
    endGrain(view, [x, top - 14], 6);
    // экипаж толкает перекладины ворота
    beam(view, [x - size * 0.55, floor - 24], [x + size * 0.55, floor - 24], 6, OAK);
    for (const dx of [-0.52, -0.22, 0.22, 0.52]) person(view, x + dx * size, floor + (tired ? 12 : 4), tired ? 34 : 42, (tired ? 0 : t * 6 * ratio) + dx * 5, [x + dx * size * 0.8, floor - 24]);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      if (Math.sin(a) > 0.2) beam(view, [x + Math.cos(a) * size * 0.82, floor + Math.sin(a) * size * 0.164 + 10], [x + Math.cos(a) * size * 0.82, floor + Math.sin(a) * size * 0.164 - 3], 3, OAK);
    }
    powerBars(view, need, p.P * 1000);
    if (flies && height > 0) {
      // облака уходят вниз: машина поднимается
      for (let k = 0; k < 3; k++) cloud(view, [w * (0.16 + 0.34 * k), 50 + ((height * 14 + k * 90) % (h - 190))]);
    }
    caption(view, flies && height === 0 ? 'Мощности хватает: отрывается' : flies ? `Взлетел! Высота ${ru(height)} м (идеальная модель)` : tired ? 'Экипаж выдохся: винт так и не оторвался' : `Не взлетит: мощности нужно в ${ru(need / (p.P * 1000))} раза больше`);
  },

  judge(p, task) {
    return Math.abs(p.R - task.target) < 0.05
      ? { ok: true, message: `Да! Радиуса ${ru(task.target)} м достаточно.` }
      : { ok: false, message: p.R < task.target ? 'Мощности не хватает: винт мал.' : 'Взлетит, но винт можно сделать меньше.' };
  },
};

const SWING = rad(60); // полный размах взмаха
const PLATE = 1.2; // коэффициент давления на крыло (принят)
const PINE = 500; // плотность сосны, кг/м³
const STRENGTH = 40e6; // прочность сосны на изгиб, Па
const START = 30; // высота старта, м
const SNAP = 0.8; // когда ломается слишком тонкий брус, с

export function flap(span: number, f: number) {
  const area = (span * span) / 8; // удлинение крыльев 8
  const v = 2 * SWING * f * (span / 3); // скорость на 2/3 полукрыла
  const force = 0.5 * AIR * PLATE * area * v * v; // во время взмаха вниз
  return { area, v, lift: force / 2, power: (force * v) / 2 };
}

export interface Wings { b: number; f: number; m: number; d: number; P: number }

/** Всё, что происходит с крыльями при этих значениях. */
export function flight(p: Wings) {
  const spar = p.b * ((Math.PI * (p.d / 100) ** 2) / 4) * PINE;
  const total = p.m + spar;
  const wanted = flap(p.b, p.f);
  // мощность растёт как куб частоты: не хватает сил — машешь реже
  const f = p.f * Math.min(1, Math.cbrt((p.P * 1000) / wanted.power));
  const real = flap(p.b, f);
  const moment = (real.lift * p.b) / 4; // половина силы взмаха на плече b/4
  const stress = (32 * moment) / (Math.PI * (p.d / 100) ** 3);
  const broken = stress > STRENGTH;
  const net = broken ? -total * G : real.lift - total * G;
  // сопротивление при падении: раскрытые крылья тормозят, сломанные почти нет
  const drag = 0.5 * AIR * (broken ? 0.7 : PLATE * real.area);
  const g = Math.abs(net) / total;
  const lambda = total / drag;
  const moved = (t: number) => (g < 1e-6 ? 0 : lambda * Math.log(Math.cosh(t * Math.sqrt(g / lambda))));
  const speed = (t: number) => Math.sqrt(g * lambda) * Math.tanh(t * Math.sqrt(g / lambda));
  const falls = net < -1e-6;
  const delay = broken ? SNAP : 0;
  const landsAt = falls ? delay + Math.sqrt(lambda / g) * Math.acosh(Math.exp(START / lambda)) : Infinity;
  return {
    spar, total, f, stress, broken, falls, landsAt, lift: real.lift, need: wanted.power, stroke: real,
    height: (t: number) => Math.max(0, START + Math.sign(net) * moved(Math.max(0, t - delay))),
    speed: (t: number) => speed(Math.max(0, Math.min(t, landsAt) - delay)),
  };
}

export const ornithopter: Scene = {
  section: 'Леонардо',
  nav: 'Крылья',
  title: 'Орнитоптер: машущие крылья',
  subtitle: 'Прыжок с 30 метров на машущих крыльях. Взлетишь, спланируешь или разобьёшься — решают твои значения.',
  params: [
    { key: 'b', label: 'Размах крыльев', unit: 'м', color: RED, min: 6, max: 12, step: 0.5, value: 10 },
    { key: 'f', label: 'Взмахов в секунду', unit: 'Гц', color: GREEN, min: 0.5, max: 3, step: 0.1, value: 1 },
    { key: 'm', label: 'Человек и рама', unit: 'кг', color: BLUE, min: 60, max: 150, step: 5, value: 90 },
    { key: 'd', label: 'Толщина главного бруса', unit: 'см', color: YELLOW, min: 4, max: 14, step: 1, value: 9 },
    { key: 'P', label: 'Мощность (человек ≈ 0,3)', unit: 'кВт', color: GREEN, min: 0.3, max: 45, step: 0.1, value: 0.3 },
  ],
  legend: [[RED, 'крылья'], [BLUE, 'вес'], [YELLOW, 'подъёмная сила'], [GREEN, 'частота и мощность']],

  makeTask() {
    const [b, m] = pick([[10, 100], [12, 100], [11, 90], [12, 120], [10, 80]]);
    const d = 12;
    let f = 0.5;
    while (flap(b, f).lift < flight({ b, f, m, d, P: 40 }).total * G && f < 3) f = Math.round((f + 0.1) * 10) / 10;
    return {
      text: `Мотор на 40 кВт, размах ${b} м, человек и рама ${m} кг, брус ${d} см. С какой наименьшей частотой махать, чтобы не упасть?`,
      fixed: { b, m, d, P: 40 },
      target: f,
      hint: `\\tfrac14\\rho C S v^2\\ge (m+m_{\\text{бруса}})g,\\quad v=2\\beta ${green('f')}\\,\\dfrac{${red('b')}}{3}`,
    };
  },

  formulas(p, task) {
    const law = `F_{\\text{ср}}=\\tfrac14\\rho C S v^2,\\quad S=\\dfrac{${red('b')}^2}{8}`;
    const speed = `v=2\\beta\\,${green('f')}\\,\\dfrac{${red('b')}}{3},\;\\beta=\\dfrac{\\pi}{3}`;
    if (task) return [law, speed];
    const s = flight(p as unknown as Wings);
    return [law,
      `${yellow('F')}=${n(s.lift, 0)}\\,\\text{Н},\\quad ${blue('mg')}=${n(s.total * G, 0)}\\,\\text{Н}`,
      `\\text{для }${n(p.f)}\\text{ Гц нужно }${n(s.need / 1000)}\\,\\text{кВт}`,
      `\\text{получается }${green(n(s.f, 2))}\\,\\text{Гц}`,
      `\\sigma_{\\text{бруса}}=${n(s.stress / 1e6, 0)}\\,\\text{МПа}\;(\\text{ломается при }40)`];
  },

  duration: (p) => Math.min(8, flight(p as unknown as Wings).landsAt + 1.5),

  draw(view, p, t) {
    const { w, h } = view;
    sheet(view, 'ornitottero');
    const s = flight(p as unknown as Wings);
    const ground = h - 62;
    const high = s.height(t);
    const landed = s.falls && t >= s.landsAt;
    const impact = s.speed(s.landsAt);
    const fate = landed ? landing(impact) : null;
    // камера: от земли до 45 м; выше машина остаётся у верхнего края
    const unit = (ground - 110) / 45;
    const x = w / 2;
    const y = ground - 40 - Math.min(high, 45) * unit;
    const scroll = Math.max(0, high - 45) * unit;
    const hills: P[] = [[14, ground], ...Array.from({ length: 25 }, (_, i): P => [14 + ((w - 28) * i) / 24, ground - 24 - Math.sin(i * 0.6 + 2) * 16]), [w - 14, ground]];
    if (scroll < 60) solid(view, hills.map(([a, c]): P => [a, c + scroll]), ['#27322b', '#101611'], [0, ground - 50], [0, ground], '#2f3d33', 1);
    ink(view, [[14, ground], [w - 14, ground]], INK_DIM);
    for (let k = 0; k < 3; k++) cloud(view, [w * (0.14 + 0.36 * k), 44 + ((k * 70 + scroll) % (h - 150))]);
    for (let m = 0; m <= 30; m += 10) {
      const at = ground - 40 - m * unit;
      if (!scroll) {
        line(view, 18, at, 28, at, INK_DIM);
        text(view, `${m} м`, 33, at + 4, undefined, 'left');
      }
    }

    const half = Math.min(w * 0.4, p.b * w * 0.035, (h - 140) * 0.55);
    const phase = 2 * Math.PI * s.f * t;
    const snapped = s.broken && t >= SNAP;
    shadow(view, [x, ground], half * 0.7 * Math.max(0.2, 1 - high / 45));
    const pilotAt: P = [x, y + 22];
    for (const side of [-1, 1]) {
      // плечо и кисть машут с запаздыванием, как у летучей мыши
      let inner = Math.sin(phase) * (SWING / 2);
      let outer = Math.sin(phase - 0.8) * (SWING / 2) * 1.5;
      if (snapped) {
        inner = rad(35) + Math.sin(t * 9 + side) * 0.12;
        outer = rad(100) + Math.sin(t * 13 + side * 2) * 0.25;
      }
      if (landed && fate !== 'soft') {
        inner = rad(5);
        outer = rad(-4);
      }
      const root: P = [x + side * 12, landed && fate !== 'soft' ? ground - half * 0.14 : y];
      const wrist: P = [root[0] + side * half * 0.5 * Math.cos(inner), root[1] - half * 0.5 * Math.sin(inner)];
      const tip: P = [wrist[0] + side * half * 0.5 * Math.cos(outer), wrist[1] - half * 0.5 * Math.sin(outer)];
      const gap = snapped && !(landed && fate === 'soft') ? half * 0.07 : 0; // излом бруса
      const start: P = [wrist[0] + side * gap, wrist[1] + gap];
      const end: P = [tip[0] + side * gap, tip[1] + gap];
      const mix = (a: P, c: P, k: number, sag = 0): P => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k + sag];
      const drop = half * (landed && fate !== 'soft' ? 0.13 : 0.3);
      // перепонка: выпуклая передняя кромка и зубчатая задняя
      const skin: P[] = [root, mix(root, wrist, 0.5, -half * 0.05), wrist, start, mix(start, end, 0.5, -half * 0.045), end,
        mix(start, end, 0.82, drop * 0.3), mix(start, end, 0.66, drop * 0.62), mix(start, end, 0.45, drop * 0.45), mix(start, end, 0.25, drop * 0.95), mix(root, wrist, 1, drop * 0.66),
        mix(root, wrist, 0.66, drop), mix(root, wrist, 0.45, drop * 0.72), mix(root, wrist, 0.2, drop * 0.98), mix(root, wrist, 0, drop * 0.5)];
      solid(view, skin, ['#eadcb6', '#7f6b47'], mix(root, wrist, 0.5, -20), mix(root, wrist, 0.5, drop), '#5a4526', 1, snapped ? 0.75 : 0.93);
      for (const [from, to] of [[wrist, mix(root, wrist, 0.66, drop)], [wrist, mix(root, wrist, 0.2, drop * 0.98)], [start, mix(start, end, 0.66, drop * 0.62)], [start, mix(start, end, 0.25, drop * 0.95)]] as [P, P][]) {
        beam(view, from, to, Math.max(2, p.d * 0.22), WOOD);
      }
      const thick = 3 + p.d * 0.7;
      beam(view, root, mix(root, wrist, 0.52, -half * 0.05), thick, OAK);
      beam(view, mix(root, wrist, 0.5, -half * 0.05), wrist, thick * 0.9, OAK);
      beam(view, start, mix(start, end, 0.52, -half * 0.045), thick * 0.7, OAK);
      beam(view, mix(start, end, 0.5, -half * 0.045), end, thick * 0.55, OAK);
      endGrain(view, root, thick * 0.55);
      if (!snapped) endGrain(view, wrist, thick * 0.45);
      ink(view, [root, mix(root, wrist, 0.5, -half * 0.05), wrist], RED, 1.6);
      ink(view, [start, mix(start, end, 0.5, -half * 0.045), end], RED, 1.6);
      if (!snapped) rope(view, [pilotAt, mix(root, wrist, 0.7)], 1.3);
    }

    if (landed && fate !== 'soft') {
      ink(view, [[x - 26, ground - 6], [x + 14, ground - 8]], '#b5543c', 9);
      solid(view, circlePoints([x + 24, ground - 9], 6), ['#e8bd98', '#a06f50'], [x, ground - 15], [x, ground - 3]);
      beam(view, [x - 34, ground - 4], [x + 8, ground - 30], 5);
      dust(view, [x, ground], half * (fate === 'crash' ? 1.1 : 0.6), Math.max(0.35, 1 - (t - s.landsAt) / 2));
    } else {
      // лодка-рама и пилот, лежащий в ней, как на листе Леонардо
      for (const [a, c] of [[[x - 30, y + 2], [x - 20, y + 34]], [[x + 30, y + 2], [x + 20, y + 34]], [[x - 24, y + 34], [x + 24, y + 34]], [[x - 32, y + 2], [x + 32, y + 2]]] as [P, P][]) beam(view, a, c, 5);
      person(view, x, y + 40, 46, s.f ? phase : 0, [x, y + 6]);
      const scale = 44 / (s.total * G);
      vector(view, [x + 52, y + 14], [x + 52, y + 14 + s.total * G * scale], BLUE);
      if (!snapped) vector(view, [x - 52, y + 14], [x - 52, y + 14 - Math.min(s.lift, 1.8 * s.total * G) * scale], YELLOW);
    }
    const tired = s.f < p.f - 0.05 ? `Сил хватает лишь на ${ru(s.f)} взмаха в секунду. ` : '';
    caption(view, landed ? { soft: 'Спланировал и мягко сел', hard: `Жёсткая посадка, ${ru(impact)} м/с: крылья и ноги пострадали`, crash: `Разбился: удар на скорости ${ru(impact)} м/с` }[fate!]
      : snapped ? 'Брус сломался: крылья не держат' : s.broken ? 'Брус слишком тонкий: трещит при первом взмахе' : s.falls ? `${tired}Падает: сила ${ru((s.lift / (s.total * G)) * 100, 0)}% от веса`
      : `Летит! Высота ${ru(high, 0)} м`);
  },

  judge(p, task) {
    return Math.abs(p.f - task.target) < 0.05
      ? { ok: true, message: `Верно, держится. Но это ${ru(flight(p as unknown as Wings).need / 1000)} кВт: человек столько не даст.` }
      : { ok: false, message: p.f < task.target ? 'Крылья не держат вес: падение.' : 'Летит, но можно махать реже.' };
  },
};
