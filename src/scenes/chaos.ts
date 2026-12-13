// Двойной маятник: две почти одинаковые копии расходятся — это хаос.
import { line, text } from '../draw.ts';
import { G } from '../physics.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, blue, curve, dot, green, rad, red, yellow, type P } from './common.ts';
import { caption } from './euclid.ts';

export interface Double { L1: number; L2: number; m2: number; theta: number; delta: number }
type State = [a1: number, a2: number, w1: number, w2: number];

const M1 = 1; // кг
const DT = 1 / 600;
export const FPS = 60;
const SECONDS = 20;
const APART = 0.5; // «разошлись», м между концами

function slope([a1, a2, w1, w2]: State, p: Double): State {
  const d = a1 - a2;
  const den = 2 * M1 + p.m2 - p.m2 * Math.cos(2 * d);
  const e1 = (-G * (2 * M1 + p.m2) * Math.sin(a1) - p.m2 * G * Math.sin(a1 - 2 * a2)
    - 2 * Math.sin(d) * p.m2 * (w2 * w2 * p.L2 + w1 * w1 * p.L1 * Math.cos(d))) / (p.L1 * den);
  const e2 = (2 * Math.sin(d) * (w1 * w1 * p.L1 * (M1 + p.m2) + G * (M1 + p.m2) * Math.cos(a1)
    + w2 * w2 * p.L2 * p.m2 * Math.cos(d))) / (p.L2 * den);
  return [w1, w2, e1, e2];
}

function rk4(s: State, p: Double): State {
  const add = (k: State, h: number) => s.map((v, i) => v + k[i] * h) as State;
  const k1 = slope(s, p);
  const k2 = slope(add(k1, DT / 2), p);
  const k3 = slope(add(k2, DT / 2), p);
  const k4 = slope(add(k3, DT), p);
  return s.map((v, i) => v + (DT / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as State;
}

/** Кадры движения от старта: по FPS на секунду. */
export function motion(p: Double, start: number): State[] {
  let s: State = [start, start, 0, 0];
  const frames = [s];
  for (let f = 1; f <= SECONDS * FPS; f++) {
    for (let i = 0; i < 1 / (FPS * DT); i++) s = rk4(s, p);
    frames.push(s);
  }
  return frames;
}

/** Концы стержней в метрах, ось y вниз. */
export function joints([a1, a2]: State, p: Double): [P, P] {
  const one: P = [p.L1 * Math.sin(a1), p.L1 * Math.cos(a1)];
  return [one, [one[0] + p.L2 * Math.sin(a2), one[1] + p.L2 * Math.cos(a2)]];
}

export function energy(s: State, p: Double) {
  const [a1, a2, w1, w2] = s;
  const v2 = (p.L1 * w1) ** 2 + (p.L2 * w2) ** 2 + 2 * p.L1 * p.L2 * w1 * w2 * Math.cos(a1 - a2);
  return 0.5 * M1 * (p.L1 * w1) ** 2 + 0.5 * p.m2 * v2
    - (M1 + p.m2) * G * p.L1 * Math.cos(a1) - p.m2 * G * p.L2 * Math.cos(a2);
}

let cached = { key: '', a: [] as State[], b: [] as State[], apart: Infinity };

export function pair(p: Double) {
  const key = [p.L1, p.L2, p.m2, p.theta, p.delta].join();
  if (key !== cached.key) {
    const a = motion(p, rad(p.theta));
    const b = motion(p, rad(p.theta + p.delta));
    const frame = a.findIndex((s, i) => {
      const [, x] = joints(s, p);
      const [, y] = joints(b[i], p);
      return Math.hypot(x[0] - y[0], x[1] - y[1]) > APART;
    });
    cached = { key, a, b, apart: frame < 0 ? Infinity : frame / FPS };
  }
  return cached;
}

const values = (p: Values) => p as unknown as Double;

export const doublePendulum: Scene = {
  section: 'Механика',
  nav: 'Двойной маятник',
  title: 'Двойной маятник и хаос',
  subtitle: 'Два одинаковых маятника стартуют почти из одного положения. Посмотри, надолго ли «почти» остаётся незаметным.',
  params: [
    { key: 'theta', label: 'Начальный угол', unit: '°', color: RED, min: 20, max: 170, step: 5, value: 120 },
    { key: 'delta', label: 'Разница у копии', unit: '°', color: BLUE, min: 0.01, max: 2, step: 0.01, value: 0.1 },
    { key: 'L1', label: 'Верхний стержень', unit: 'м', color: GREEN, min: 0.5, max: 1.5, step: 0.1, value: 1 },
    { key: 'L2', label: 'Нижний стержень', unit: 'м', color: GREEN, min: 0.5, max: 1.5, step: 0.1, value: 1 },
    { key: 'm2', label: 'Нижний груз (верхний 1 кг)', unit: 'кг', color: YELLOW, min: 0.2, max: 3, step: 0.2, value: 1 },
    { key: 'ans', label: 'Твой прогноз: секунда расхождения', unit: 'с', color: YELLOW, min: 0, max: 20, step: 1, value: 0, taskOnly: true },
  ],
  legend: [[RED, 'первый маятник'], [BLUE, 'копия']],

  makeTask() {
    const [theta, delta] = pick([[120, 0.1], [130, 0.5], [110, 1], [140, 0.05], [100, 0.5], [160, 0.01]]);
    const fixed = { theta, delta, L1: 1, L2: 1, m2: 1 };
    const target = Math.round(pair(fixed).apart);
    return {
      text: `Старт ${theta}°, копия отличается на ${ru(delta, 2)}°. На какой секунде их концы разойдутся на полметра? Ошибка до 2 с засчитывается.`,
      fixed,
      target,
      hint: `\\text{разница растёт примерно как }\\;\\delta(t)\\approx ${blue('\\delta_0')}\\,e^{\\lambda t}`,
    };
  },

  formulas(p, task) {
    const growth = `\\delta(t)\\approx ${blue('\\delta_0')}\\,e^{\\lambda t}`;
    if (task) return [growth];
    const { apart } = pair(values(p));
    return [growth, `${blue('\\delta_0')}=${blue(n(p.delta, 2))}^\\circ`,
      apart === Infinity ? `\\text{за 20 с не разошлись: движение спокойное}` : `\\text{разошлись на }0{,}5\\text{ м через }${yellow(n(apart, 1))}\\,\\text{с}`];
  },

  duration: () => SECONDS,

  draw(view, p, t, task) {
    const { w, h } = view;
    const d = values(p);
    const { a, b, apart } = pair(d);
    const frame = Math.min(a.length - 1, Math.floor(t * FPS));
    const unit = Math.min(w - 40, h - 90) / (2 * (d.L1 + d.L2));
    const hub: P = [w / 2, (h - 30) / 2];
    const px = ([x, y]: P): P => [hub[0] + x * unit, hub[1] + y * unit];
    line(view, hub[0] - 40, hub[1], hub[0] + 40, hub[1], '#555', 2);
    for (const [frames, color] of [[b, BLUE], [a, RED]] as const) {
      // светящийся след нижнего груза: чем старее, тем бледнее
      const from = Math.max(0, frame - 4 * FPS);
      for (let k = 0; k < 8; k++) {
        const i0 = from + Math.floor(((frame - from) * k) / 8);
        const i1 = from + Math.floor(((frame - from) * (k + 1)) / 8);
        if (i1 <= i0) continue;
        view.ctx.globalAlpha = 0.08 + (k / 8) * 0.75;
        curve(view, frames.slice(i0, i1 + 1).map((s) => px(joints(s, d)[1])), color, 1.8);
      }
      view.ctx.globalAlpha = 1;
      const [one, two] = joints(frames[frame], d).map(px);
      line(view, ...hub, ...one, color, 2.5);
      line(view, ...one, ...two, color, 2.5);
      dot(view, one, 8, color);
      dot(view, two, 6 + d.m2 * 2.5, color);
    }
    dot(view, hub, 4, GREEN);
    const [, x] = joints(a[frame], d);
    const [, y] = joints(b[frame], d);
    const gap = Math.hypot(x[0] - y[0], x[1] - y[1]);
    text(view, `${ru(frame / FPS)} с`, w - 16, 20, undefined, 'right');
    const known = !task || t >= SECONDS;
    caption(view, known && apart <= frame / FPS ? `Разошлись на ${ru(apart)} с. Расстояние сейчас ${ru(gap, 2)} м` : `Расстояние между концами ${ru(gap, 3)} м`);
  },

  judge(p, task) {
    return Math.abs(p.ans - task.target) <= 2
      ? { ok: true, message: `Хорошо: они разошлись примерно на ${task.target}-й секунде.` }
      : { ok: false, message: `Разошлись на ${task.target}-й секунде. Предсказать это на глаз почти невозможно.` };
  },
};
