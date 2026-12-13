// Химия: равновесие и органические молекулы.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { GREEN, RED, YELLOW, red, yellow, type P } from './common.ts';
import { ball, flame, glow, stick } from './chem-art.ts';
import { caption } from './euclid.ts';
import { noise } from './sky.ts';
import { backdrop, motes, panel } from './themes.ts';

/** Константа равновесия N₂O₄ ⇌ 2NO₂ (моль/л), уравнение Вант-Гоффа. */
export const constant = (celsius: number) => 5.8e-3 * Math.exp((-57200 / 8.314) * (1 / (celsius + 273.15) - 1 / 298.15));

/** Доля распавшихся молекул N₂O₄ при начальной концентрации c. */
export function split(celsius: number, c: number) {
  const k = constant(celsius);
  return (-k + Math.sqrt(k * k + 16 * c * k)) / (8 * c);
}

export const equilibrium: Scene = {
  alive: true,
  section: 'Реакции',
  nav: 'Равновесие',
  title: 'Реакция идёт в обе стороны',
  subtitle: 'Бесцветный газ N₂O₄ распадается на бурый NO₂, а тот снова соединяется. Нагрей — и смесь потемнеет.',
  params: [
    { key: 'temp', label: 'Температура', unit: '°C', color: RED, min: 0, max: 120, step: 1, value: 25 },
    { key: 'c', label: 'Начальная концентрация N₂O₄', unit: 'М', color: GREEN, min: 0.02, max: 0.1, step: 0.02, value: 0.04 },
  ],
  legend: [['#e8ecff', 'N₂O₄ — бесцветный'], ['#c8601a', 'NO₂ — бурый']],

  makeTask() {
    const target = pick([25, 50, 75]);
    return { text: `Найди температуру, при которой распадается ${target}% молекул N₂O₄.`, fixed: { c: 0.04 }, target, hint: `\\text{тепло сдвигает равновесие к }NO_2` };
  },

  formulas(p, task) {
    const law = `N_2O_4\\rightleftharpoons 2\\,NO_2\\quad(\\Delta H>0)`;
    if (task) return [law];
    return [law, `K=\\dfrac{[NO_2]^2}{[N_2O_4]}=${yellow(n(constant(p.temp), 3))}`, `\\text{распалось }${red(n(split(p.temp, p.c) * 100, 0))}\\%`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#171016', '#070508', '#c8601a');
    const full = split(p.temp, p.c);
    // при запуске смесь идёт к равновесию из чистого N₂O₄
    const now = t > 0 ? full * (1 - Math.exp(-t / 1.4)) : full;
    const left = 24;
    const top = 40;
    const width = w - 48;
    const height = h * 0.56;
    const c = view.ctx;
    c.fillStyle = `rgba(200,96,26,${Math.min(0.75, 0.08 + now * p.c * 11)})`;
    c.beginPath();
    c.roundRect(left, top, width, height, 26);
    c.fill();
    c.strokeStyle = 'rgba(215,232,255,0.7)';
    c.lineWidth = 2.5;
    c.stroke();
    line(view, left + 14, top + 22, left + 14, top + height - 26, 'rgba(255,255,255,0.16)', 6);
    const total = Math.round(10 + p.c * 250);
    const broken = Math.round(total * now);
    const fast = 0.35 + p.temp / 150;
    const bounce = (v: number) => 1 - Math.abs((((v % 2) + 2) % 2) - 1);
    const spot = (i: number): P => [
      left + 24 + bounce(noise(i) * 2 + clock * fast * (0.12 + noise(i + 9) * 0.18)) * (width - 48),
      top + 24 + bounce(noise(i + 3) * 2 + clock * fast * (0.14 + noise(i + 13) * 0.2)) * (height - 48),
    ];
    const no2 = (at: P, a: number) => {
      const n1: P = [at[0] + Math.cos(a) * 10, at[1] + Math.sin(a) * 10];
      const n2: P = [at[0] + Math.cos(a + 2.3) * 10, at[1] + Math.sin(a + 2.3) * 10];
      glow(view, at, 20, '#ff8a3d', 0.35);
      stick(view, at, n1, 1, 2.5);
      stick(view, at, n2, 1, 2.5);
      ball(view, at, 6, '#5f9dff');
      ball(view, n1, 5.5, '#ff6b5e');
      ball(view, n2, 5.5, '#ff6b5e');
    };
    for (let i = 0; i < total; i++) {
      const at = spot(i);
      const a = clock * (1 + noise(i + 21)) + i;
      if (i < broken) {
        no2(at, a);
        no2(spot(i + 500), -a);
      } else {
        const d: P = [Math.cos(a) * 7, Math.sin(a) * 7];
        no2([at[0] - d[0], at[1] - d[1]], a + Math.PI - 1.15);
        no2([at[0] + d[0], at[1] + d[1]], a - 1.15);
        stick(view, [at[0] - d[0], at[1] - d[1]], [at[0] + d[0], at[1] + d[1]], 1, 2.5);
      }
    }
    for (let i = 0; i < 3; i++) flame(view, w * (0.3 + i * 0.2), top + height + 34, p.temp / 120, clock + i);
    const bar = h - 66;
    panel(view, 16, bar, w - 32, 18, '#ffffff', 0.05);
    c.fillStyle = '#c8601a';
    c.fillRect(20, bar + 4, (w - 40) * now, 10);
    text(view, `распалось ${ru(now * 100, 0)}%`, w / 2, bar - 7, '#e8c0a0');
    caption(view, task && t === 0 ? 'Нагревай и следи за долей' : `${p.temp} °C: прямая и обратная реакции идут с равной скоростью`);
  },

  judge(p, task) {
    const got = split(p.temp, 0.04) * 100;
    return Math.abs(got - task.target) <= 1.5
      ? { ok: true, message: `Верно: при ${p.temp} °C распалось ${ru(got, 0)}%.` }
      : { ok: false, message: `Сейчас распалось ${ru(got, 0)}%.` };
  },
};

const ROOTS = ['мет', 'эт', 'проп', 'бут', 'пент', 'гекс'];
export const FAMILIES = ['алканы', 'алкены', 'спирты'];

export function organicName(family: number, carbons: number) {
  const root = ROOTS[carbons - 1];
  if (family === 2) return carbons < 2 ? 'такого алкена нет' : `${root}ен`;
  return family === 1 ? `${root}ан` : `${root}анол`;
}

export function organicFormula(family: number, carbons: number) {
  if (family === 2 && carbons < 2) return '—';
  const c = carbons > 1 ? `C_{${carbons}}` : 'C';
  if (family === 1) return `${c}H_{${2 * carbons + 2}}`;
  if (family === 2) return `${c}H_{${2 * carbons}}`;
  return `${c}H_{${2 * carbons + 1}}OH`;
}

type Spot = [number, number, number];
export interface Model { atoms: { at: Spot; el: 'C' | 'H' | 'O' }[]; bonds: [number, number, number][] }

/** Зигзаг из атомов углерода, водороды — куда осталось место. */
export function model(family: number, carbons: number): Model {
  const atoms: Model['atoms'] = [];
  const bonds: Model['bonds'] = [];
  if (family === 2 && carbons < 2) return { atoms: [{ at: [0, 0, 0], el: 'C' }], bonds };
  const add = (at: Spot, el: 'C' | 'H' | 'O', to?: number, order = 1) => {
    atoms.push({ at, el });
    if (to !== undefined) bonds.push([to, atoms.length - 1, order]);
    return atoms.length - 1;
  };
  for (let i = 0; i < carbons; i++) {
    add([(i - (carbons - 1) / 2) * 1.25, i % 2 ? -0.42 : 0.42, 0], 'C', i ? i - 1 : undefined, family === 2 && i === 1 ? 2 : 1);
  }
  for (let i = 0; i < carbons; i++) {
    const [x, y] = atoms[i].at;
    const up = i % 2 ? -1 : 1;
    const used = bonds.filter(([a, b]) => a === i || b === i).reduce((sum, b) => sum + b[2], 0);
    let free = 4 - used;
    if (family === 3 && i === carbons - 1) {
      const o = add([x + 1.05, y - up * 0.55, 0], 'O', i);
      add([x + 1.7, y - up * 0.1, 0], 'H', o);
      free--;
    }
    const places: Spot[] = [[x, y + up * 0.55, 0.75], [x, y + up * 0.55, -0.75]];
    if (i === 0) places.push([x - 0.9, y - up * 0.3, 0]);
    if (i === carbons - 1) places.push([x + 0.9, y - up * 0.3, 0]);
    if (carbons === 1) places.push([x, y - up * 0.95, 0]);
    for (const at of places.slice(0, free)) add(at, 'H', i);
  }
  return { atoms, bonds };
}

export const organic: Scene = {
  alive: true,
  section: 'Вещества',
  nav: 'Органические молекулы',
  title: 'Конструктор из углерода',
  subtitle: 'Атомы углерода сцепляются в цепочки. От длины цепи и от того, что к ней прикреплено, зависит вещество.',
  params: [
    { key: 'family', label: 'Семейство: алканы, алкены, спирты', unit: '', color: YELLOW, min: 1, max: 3, step: 1, value: 1 },
    { key: 'n', label: 'Атомов углерода', unit: '', color: GREEN, min: 1, max: 6, step: 1, value: 2 },
  ],
  legend: [['#6d717d', 'углерод'], ['#dfe6f2', 'водород'], ['#ff6b5e', 'кислород']],

  makeTask() {
    const family = pick([1, 2, 3]);
    const carbons = pick([2, 3, 4, 5, 6]);
    return { text: `Собери вещество: ${organicName(family, carbons)}.`, fixed: {}, target: family * 10 + carbons, hint: `\\text{-ан — одинарные связи, -ен — есть двойная, -ол — спирт; мет 1, эт 2, проп 3, бут 4, пент 5, гекс 6}` };
  },

  formulas(p, task) {
    const law = [`C_nH_{2n+2}\\;\\text{алканы},\\;C_nH_{2n}\\;\\text{алкены}`, `C_nH_{2n+1}OH\\;\\text{спирты}`];
    if (task) return law;
    return [...law, `\\text{${organicName(p.family, p.n)}: }${yellow(organicFormula(p.family, p.n))}`];
  },

  duration: () => 6,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#14120a', '#060503', '#d8b848');
    motes(view, clock, '#e8d070', 14);
    const { atoms, bonds } = model(p.family, p.n);
    const spin = 0.45 * Math.sin(clock * 0.6) + (t > 0 && t < 6 ? (t / 6) * Math.PI * 2 : 0);
    const wide = Math.max(3.2, ...atoms.map((a) => Math.abs(a.at[0]) * 2 + 1));
    const unit = Math.min((w - 30) / wide, (h - 90) / 3.4, 95);
    const shown = atoms.map(({ at: [x, y, z], el }) => {
      const rx = x * Math.cos(spin) + z * Math.sin(spin);
      const depth = -x * Math.sin(spin) + z * Math.cos(spin);
      const k = 1 + depth * 0.07;
      return { at: [w / 2 + rx * unit * k, (h - 36) / 2 - (y * 0.93 + depth * 0.3) * unit * k] as P, depth, k, el };
    });
    glow(view, [w / 2, (h - 36) / 2], Math.min(w, h) * 0.45, '#d8b848', 0.12);
    const order = shown.map((_, i) => i).sort((a, b) => shown[a].depth - shown[b].depth);
    for (const i of order) {
      for (const [a, b, count] of bonds) {
        const other = a === i ? b : b === i ? a : -1;
        if (other < 0 || shown[other].depth < shown[i].depth) continue;
        stick(view, shown[i].at, shown[other].at, count, unit * 0.07);
      }
      const { at, el, k } = shown[i];
      ball(view, at, unit * k * (el === 'H' ? 0.17 : 0.27), el === 'H' ? '#dfe6f2' : el === 'O' ? '#ff6b5e' : '#6d717d');
    }
    const name = organicName(p.family, p.n);
    caption(view, task ? 'Подбери семейство и длину цепи' : `${name[0].toUpperCase()}${name.slice(1)} · ${FAMILIES[p.family - 1]}`);
  },

  judge(p, task) {
    return p.family * 10 + p.n === task.target
      ? { ok: true, message: `Верно: это ${organicName(p.family, p.n)}.` }
      : { ok: false, message: `Это ${organicName(p.family, p.n)}.` };
  },
};
