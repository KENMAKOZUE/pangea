// Три состояния вещества и скорость реакции.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, curve, red, ring, yellow, type P } from './common.ts';
import { ball, drift, flame, glow, molecule, stick, tint } from './chem-art.ts';
import { caption, step } from './euclid.ts';
import { noise } from './sky.ts';

const bounce = (x: number) => 1 - Math.abs((((x % 2) + 2) % 2) - 1);

/** [название, цвет, плавление, кипение] в °C при обычном давлении. */
export const SUBSTANCES: [string, string, number, number][] = [
  ['Вода', '#6cc0ff', 0, 100],
  ['Железо', '#b8bcc8', 1538, 2862],
  ['Азот', '#8f9dff', -210, -196],
  ['Ртуть', '#d9d4c4', -39, 357],
  ['Спирт', '#c8f0a0', -114, 78],
];
const STATES = ['твёрдое', 'жидкость', 'газ'];

export function state(substance: number, T: number) {
  const [, , melt, boil] = SUBSTANCES[substance - 1];
  return T < melt ? 0 : T < boil ? 1 : 2;
}

export const states: Scene = {
  alive: true,
  section: 'Вещества',
  nav: 'Твёрдое, жидкое, газ',
  title: 'Три состояния вещества',
  subtitle: 'Частицы одни и те же. Меняется только то, насколько быстро они движутся и удерживают ли друг друга.',
  params: [
    { key: 'sub', label: 'Вещество: вода, железо, азот, ртуть, спирт', unit: '', color: YELLOW, min: 1, max: 5, step: 1, value: 1 },
    { key: 'T', label: 'Температура', unit: '°C', color: RED, min: -230, max: 3000, step: 5, value: 20 },
  ],
  legend: [[RED, 'температура и нагрев'], [BLUE, 'точка плавления'], [PURPLE, 'точка кипения']],

  makeTask() {
    const sub = pick([1, 2, 3, 4, 5]);
    const target = pick([0, 1, 2]);
    const name = SUBSTANCES[sub - 1][0].toLowerCase();
    return {
      text: `Сделай так, чтобы ${name} было в состоянии «${STATES[target]}».`,
      fixed: { sub },
      target,
      hint: `T_{\\text{пл}}=${SUBSTANCES[sub - 1][2]}^\\circ,\\quad T_{\\text{кип}}=${SUBSTANCES[sub - 1][3]}^\\circ`,
    };
  },

  formulas(p, task) {
    const law = `T_{\\text{К}}=t_{^\\circ\\text{C}}+273{,}15`;
    if (task) return [law];
    const [name, , melt, boil] = SUBSTANCES[p.sub - 1];
    return [law, `\\text{${name}: }T_{\\text{пл}}=${melt}^\\circ,\\;T_{\\text{кип}}=${boil}^\\circ`,
      `${red(p.T)}^\\circ\\text{C}=${n(p.T + 273.15, 0)}\\,\\text{К: ${STATES[state(p.sub, p.T)]}}`];
  },

  duration: () => 8,


  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const [name, color, melt, boil] = SUBSTANCES[p.sub - 1];
    // при запуске вещество греется (или остывает) от комнатной температуры
    const now = t > 0 ? 20 + (p.T - 20) * step(t, 0, 6.5) : p.T;
    const spread = Math.min(60, Math.abs(p.T - now)); // частицы тают по одной, а не все разом
    const left = 20;
    const right = w - 92;
    const top = 24;
    const floor = h - 92;
    const c = view.ctx;
    const shell = c.createLinearGradient(0, top, 0, floor);
    shell.addColorStop(0, 'rgba(120,150,200,0.03)');
    shell.addColorStop(1, 'rgba(120,150,200,0.12)');
    c.fillStyle = shell;
    c.beginPath();
    c.roundRect(left, top, right - left, floor - top, 18);
    c.fill();
    c.strokeStyle = 'rgba(215,232,255,0.45)';
    c.lineWidth = 2;
    c.stroke();
    const kelvin = Math.max(3, now + 273);
    const cols = 10;
    const count = 50;
    const r = Math.min((right - left) / (cols * 2.5), (floor - top) / 13);
    const flow = drift('liquid', clock, 0.6 + Math.max(0, now - melt) / Math.max(1, boil - melt));
    const fly = drift('gas', clock, 70 * Math.sqrt(kelvin / 373));
    const list = Array.from({ length: count }, (_, i) => {
      const phase = state(p.sub, now + (noise(i + 77) - 0.5) * spread);
      let at: P;
      let before: P | null = null;
      if (phase === 0) { // решётка: частицы дрожат на месте
        const shake = r * 0.3 * Math.min(1, kelvin / (melt + 273));
        const row = Math.floor(i / cols);
        const x = (left + right) / 2 + ((i % cols) - (cols - 1) / 2 + (row % 2) * 0.25) * r * 2.15;
        const y = floor - r - 6 - row * r * 1.95;
        at = [x + shake * Math.sin(clock * 21 + i * 7), y + shake * Math.cos(clock * 17 + i * 3)];
      } else if (phase === 1) { // жидкость: плавно переливается
        const span = right - left - 2 * r - 8;
        const perRow = Math.max(1, Math.floor(span / (r * 1.55)));
        const x = bounce((i % perRow + noise(i + 11) * 0.8) / perRow + flow * (0.02 + noise(i + 23) * 0.05) * (i % 2 ? 1 : -1));
        const depth = Math.floor(i / perRow);
        at = [left + r + 4 + x * span, floor - r - 6 - depth * r * 1.5 + Math.sin(flow * 3 + i * 1.7) * r * 0.45];
      } else { // газ: летят по всему сосуду
        const angle = noise(i + 31) * 6.283;
        const place = (path: number): P => [
          left + r + 3 + bounce(noise(i + 41) + (Math.cos(angle) * path) / (right - left)) * (right - left - 2 * r - 6),
          top + r + 3 + bounce(noise(i + 51) + (Math.sin(angle) * path) / (floor - top)) * (floor - top - 2 * r - 6),
        ];
        at = place(fly);
        before = place(fly - 16);
      }
      return { at, before, phase };
    });
    // «тело» вещества: мягкие пятна слипаются в жидкость, у решётки видны связи
    for (const { at, phase } of list) if (phase === 1) glow(view, at, r * 2.3, color, 0.3);
    list.forEach(({ at, before, phase }, i) => {
      if (phase === 0) {
        for (const j of [i + 1, i + cols]) {
          if (j < count && list[j].phase === 0 && (j !== i + 1 || j % cols)) stick(view, at, list[j].at, 1, 1.5);
        }
      }
      if (before && Math.hypot(before[0] - at[0], before[1] - at[1]) < 30) {
        c.lineCap = 'round';
        line(view, ...before, ...at, tint(color, 0.3), r);
      }
    });
    for (const { at, phase } of list) ball(view, at, phase === 1 ? r * 1.05 : r * 0.92, color);
    // горелка греет, снежинки падают, когда холодно
    const hot = Math.min(1, Math.max(0, (now + 50) / 1500));
    if (now > 0) for (let i = 1; i <= 3; i++) flame(view, left + ((right - left) * i) / 4, floor + 52, hot, clock + i);
    else {
      for (let i = 0; i < 14; i++) {
        const x = left + noise(i + 5) * (right - left) + Math.sin(clock + i) * 6;
        const y = floor + 6 + ((clock * (0.25 + noise(i + 8) * 0.2) + noise(i)) % 1) * 46;
        ball(view, [x, y], 1.5 + noise(i + 2) * 1.5, '#aee4ff');
      }
    }
    // термометр с отметками плавления и кипения
    const tx = w - 56;
    const max = Math.max(boil * 1.15, p.T, 100);
    const min = Math.min(melt - 40, p.T, -20);
    const py = (value: number) => floor - ((floor - top) * (value - min)) / (max - min);
    c.lineCap = 'round';
    line(view, tx, floor, tx, top, '#23232a', 12);
    line(view, tx, floor, tx, py(now), RED, 6);
    ball(view, [tx, floor + 8], 12, '#ff6b5e');
    for (const [value, mark] of [[melt, BLUE], [boil, PURPLE]] as const) {
      line(view, tx - 11, py(value), tx + 11, py(value), mark, 2);
      text(view, `${value}°`, tx + 14, py(value) + 4, mark, 'left');
    }
    c.lineCap = 'butt';
    caption(view, `${name} при ${Math.round(now)} °C: ${STATES[state(p.sub, now)]}`);
  },

  judge(p, task) {
    const got = state(p.sub, p.T);
    return got === task.target
      ? { ok: true, message: `Верно: ${STATES[got]}.` }
      : { ok: false, message: `Сейчас ${STATES[got]}. ${got < task.target ? 'Нагрей сильнее.' : 'Охлади.'}` };
  },
};

const K0 = 1 / 160;

/** Константа скорости: +10 °C — вдвое быстрее, катализатор — втрое. */
export const rateK = (p: Values) => K0 * 2 ** ((p.T - 20) / 10) * (p.cat ? 3 : 1);
/** Сколько молекул продукта к моменту t из count пар. */
export const product = (p: Values, t: number) => p.count - p.count / (1 + rateK(p) * p.count * t);
export const halfTime = (p: Values) => 1 / (rateK(p) * p.count);

export const rate: Scene = {
  alive: true,
  section: 'Реакции',
  nav: 'Скорость реакции',
  title: 'Отчего реакция идёт быстрее',
  subtitle: 'Частицы реагируют, только когда сталкиваются достаточно сильно. Жар, концентрация и катализатор помогают.',
  params: [
    { key: 'T', label: 'Температура', unit: '°C', color: RED, min: 0, max: 60, step: 10, value: 20 },
    { key: 'count', label: 'Концентрация (пар частиц)', unit: '', color: BLUE, min: 20, max: 100, step: 10, value: 40 },
    { key: 'cat', label: 'Катализатор: 0 нет, 1 есть', unit: '', color: PURPLE, min: 0, max: 1, step: 1, value: 0 },
  ],
  legend: [[RED, 'вещество A'], [BLUE, 'вещество B'], [GREEN, 'продукт AB'], [YELLOW, 'половина прореагировала']],

  makeTask() {
    const count = pick([40, 80]);
    const cat = pick([0, 1]);
    const target = pick([10, 30, 40, 50]);
    const half = halfTime({ T: target, count, cat });
    return {
      text: `Подбери температуру так, чтобы половина веществ прореагировала за ${ru(half, 2)} с.`,
      fixed: { count, cat },
      target,
      hint: `\\text{на каждые }10^\\circ\\text{ скорость растёт вдвое; сейчас при }20^\\circ: ${n(halfTime({ T: 20, count, cat }), 2)}\\,\\text{с}`,
    };
  },

  formulas(p, task) {
    const law = `v=k\\,[A][B],\\qquad k\\sim 2^{(${red('T')}-20)/10}`;
    if (task) return [law];
    return [law, `t_{1/2}=\\dfrac{1}{k\\,c_0}=${yellow(n(halfTime(p), 2))}\\,\\text{с}`];
  },

  duration: () => 10,


  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const top = 16;
    const floor = h * 0.62;
    const c = view.ctx;
    c.fillStyle = 'rgba(120,150,200,0.06)';
    c.beginPath();
    c.roundRect(14, top, w - 28, floor - top, 16);
    c.fill();
    c.strokeStyle = 'rgba(215,232,255,0.35)';
    c.lineWidth = 2;
    c.stroke();
    const fly = drift('rate', clock, 34 * 1.25 ** (p.T / 10));
    const r = Math.max(4, Math.min(8, w / 75));
    const place = (seed: number): P => {
      const angle = noise(seed) * 6.283;
      return [
        14 + r * 3 + bounce(noise(seed + 1) + (Math.cos(angle) * fly) / (w - 28)) * (w - 28 - r * 6),
        top + r * 3 + bounce(noise(seed + 2) + (Math.sin(angle) * fly) / (floor - top)) * (floor - top - r * 6),
      ];
    };
    const made = Math.floor(product(p, t));
    for (let i = 0; i < p.count; i++) {
      if (i < made) {
        const at = place(i * 7 + 1);
        const turn = clock * (noise(i) - 0.5) * 3 + i;
        const dx = Math.cos(turn) * r * 0.8;
        const dy = Math.sin(turn) * r * 0.8;
        glow(view, at, r * 2.4, '#8ce99a', 0.2);
        stick(view, [at[0] - dx, at[1] - dy], [at[0] + dx, at[1] + dy], 1, 2);
        ball(view, [at[0] - dx, at[1] - dy], r * 0.95, '#8ce99a');
        ball(view, [at[0] + dx, at[1] + dy], r * 0.95, '#8ce99a');
        // вспышка в момент реакции
        const born = (i + 1) / ((p.count - i - 1) * rateK(p) * p.count);
        const age = t - born;
        if (age >= 0 && age < 0.5) {
          glow(view, at, r * (3 + age * 9), '#ffe79a', 0.8 * (1 - age * 2));
          ring(view, at, r * (1.5 + age * 8), `rgba(255,231,154,${1 - age * 2})`, 1.5);
        }
      } else {
        ball(view, place(i * 7 + 1), r, '#ff8a7a');
        ball(view, place(i * 7 + 500), r, '#7cc4ff');
      }
    }
    if (p.cat) {
      for (let x = 30; x < w - 30; x += 20) {
        glow(view, [x, floor - 6], 11, '#c9a7ff', 0.3 + 0.2 * Math.sin(clock * 3 + x));
        ball(view, [x, floor - 6], 5, '#c9a7ff');
      }
      text(view, 'катализатор: участвует, но не расходуется', w / 2, floor + 14, PURPLE);
    }
    // график: сколько продукта получилось
    const bottom = h - 40;
    const high = floor + 24;
    const px = (time: number) => 36 + ((w - 50) * time) / 10;
    const py = (share: number) => bottom - (bottom - high) * share;
    line(view, 36, bottom, w - 14, bottom, '#444');
    line(view, 36, bottom, 36, high, '#444');
    line(view, 36, py(0.5), w - 14, py(0.5), YELLOW, 1, [4, 4]);
    text(view, '50%', 30, py(0.5) + 4, YELLOW, 'right');
    const shown = t === 0 ? 0 : Math.min(10, t);
    const points = Array.from({ length: 61 }, (_, i) => [px((shown * i) / 60), py(product(p, (shown * i) / 60) / p.count)] as P);
    const under = c.createLinearGradient(0, high, 0, bottom);
    under.addColorStop(0, 'rgba(140,233,154,0.3)');
    under.addColorStop(1, 'rgba(140,233,154,0)');
    c.fillStyle = under;
    c.beginPath();
    c.moveTo(px(0), bottom);
    for (const q of points) c.lineTo(...q);
    c.lineTo(px(shown), bottom);
    c.fill();
    curve(view, points, GREEN, 2.5);
    if (shown > 0) glow(view, points[points.length - 1], 12, '#8ce99a', 0.9);
    caption(view, `${ru(shown)} с: получилось ${ru((made / p.count) * 100, 0)}% продукта`);
  },

  judge(p, task) {
    return p.T === task.target
      ? { ok: true, message: `Верно: при ${p.T} °C половина реагирует за ${ru(halfTime(p), 2)} с.` }
      : { ok: false, message: `Сейчас половина за ${ru(halfTime(p), 2)} с: ${p.T < task.target ? 'слишком медленно' : 'слишком быстро'}.` };
  },
};
