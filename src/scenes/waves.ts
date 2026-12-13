// Волны, свет и ток.
import { C } from '../colors.ts';
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, purple, rad, red, ring, vector, yellow, type P } from './common.ts';
import { caption } from './euclid.ts';

/** Амплитуда суммы двух волн одной частоты. */
const combined = (a1: number, a2: number, phase: number) => Math.sqrt(Math.max(0, a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(rad(phase))));

export const interference: Scene = {
  section: 'Волны и ток',
  nav: 'Волны',
  title: 'Сложение волн',
  subtitle: 'Две волны в одной точке складываются. В такт — усиливают друг друга, в противофазе — гасят.',
  params: [
    { key: 'a1', label: 'Амплитуда первой A₁', unit: '', color: RED, min: 1, max: 5, step: 0.5, value: 3 },
    { key: 'a2', label: 'Амплитуда второй A₂', unit: '', color: BLUE, min: 0, max: 5, step: 0.5, value: 2 },
    { key: 'phase', label: 'Сдвиг по фазе φ', unit: '°', color: PURPLE, min: 0, max: 360, step: 15, value: 60 },
  ],
  legend: [[RED, 'первая волна'], [BLUE, 'вторая волна'], [GREEN, 'их сумма']],

  makeTask() {
    const a1 = pick([1.5, 2, 3, 4]);
    return {
      text: `Добейся тишины: погаси первую волну (амплитуда ${ru(a1)}) второй.`,
      fixed: { a1 },
      target: 0,
      hint: `${blue('A_2')}=${red('A_1')},\\quad ${purple('\\varphi')}=180^\\circ`,
    };
  },

  formulas(p, task) {
    const law = `${green('y')}=${red('y_1')}+${blue('y_2')}`;
    const amp = `A^2=${red('A_1')}^2+${blue('A_2')}^2+2${red('A_1')}${blue('A_2')}\\cos${purple('\\varphi')}`;
    if (task) return [law, amp, `${green('A')}=0`];
    return [law, amp, `${green('A')}=${green(n(combined(p.a1, p.a2, p.phase), 2))}`];
  },

  duration: () => 6,

  draw(view, p, t) {
    const { w, h } = view;
    const unit = (h - 60) / 46;
    const wave = (row: number, f: (x: number) => number, color: string, label: string) => {
      line(view, 0, row, w, row, C.line);
      curve(view, Array.from({ length: 121 }, (_, i): P => [(w * i) / 120, row - f((i / 120) * Math.PI * 6 - t * 3) * unit]), color);
      text(view, label, 10, row - 5.5 * unit, color, 'left');
    };
    const y1 = (x: number) => p.a1 * Math.sin(x);
    const y2 = (x: number) => p.a2 * Math.sin(x + rad(p.phase));
    wave(h * 0.17, y1, RED, 'первая');
    wave(h * 0.4, y2, BLUE, 'вторая');
    wave(h * 0.7, (x) => y1(x) + y2(x), GREEN, 'сумма');
    caption(view, combined(p.a1, p.a2, p.phase) < 0.01 ? 'Тишина: волны полностью погасили друг друга' : `Амплитуда суммы: ${ru(combined(p.a1, p.a2, p.phase), 2)}`);
  },

  judge(p) {
    const A = combined(p.a1, p.a2, p.phase);
    return A < 0.01
      ? { ok: true, message: 'Тишина! Так работают наушники с шумоподавлением.' }
      : { ok: false, message: `Ещё слышно: амплитуда ${ru(A, 2)}.` };
  },
};

const DEPTH = 10; // глубина бассейна в условных метрах
const refracted = (angle: number, index: number) => Math.asin(Math.sin(rad(angle)) / index);
const spot = (angle: number, index: number) => DEPTH * Math.tan(refracted(angle, index));

export const refraction: Scene = {
  section: 'Волны и ток',
  nav: 'Свет',
  title: 'Отражение и преломление света',
  subtitle: 'Часть луча отражается под тем же углом, часть уходит в воду и ломается, потому что там свет медленнее.',
  params: [
    { key: 'angle', label: 'Угол падения α', unit: '°', color: YELLOW, min: 0, max: 80, step: 1, value: 45 },
    { key: 'index', label: 'Показатель преломления n', unit: '', color: BLUE, min: 1, max: 2.4, step: 0.01, value: 1.33 },
  ],
  legend: [[YELLOW, 'падающий луч'], [PURPLE, 'отражённый луч'], [GREEN, 'преломлённый луч'], [BLUE, 'вода']],

  makeTask() {
    const d = pick([3, 4, 5, 6, 7]);
    return {
      text: `Посвети в монету на дне бассейна: она в ${d} м правее точки входа луча, глубина ${DEPTH} м. Вода, n = 1,33.`,
      fixed: { index: 1.33 },
      target: d,
      hint: `\\sin ${yellow('\\alpha')}=${blue('n')}\\sin ${green('\\beta')},\\quad \\tan ${green('\\beta')}=\\dfrac{d}{H}`,
    };
  },

  formulas(p, task) {
    const law = `\\sin ${yellow('\\alpha')}=${blue('n')}\\,\\sin ${green('\\beta')}`;
    if (task) return [law, `\\tan ${green('\\beta')}=\\dfrac{${n(task.target)}}{${DEPTH}},\\quad ${yellow('\\alpha')}=${yellow('?')}`];
    return [law, `${green('\\beta')}=${green(n((refracted(p.angle, p.index) * 180) / Math.PI))}^\\circ`, `${purple('\\alpha_{отр}')}=${yellow('\\alpha')}=${p.angle}^\\circ`];
  },

  duration: () => 2,

  draw(view, p, t, task) {
    const { w, h } = view;
    const surface = h * 0.34;
    const bottom = h - 45;
    const enter: P = [w * 0.4, surface];
    const ppm = Math.min((bottom - surface) / DEPTH, (w * 0.55) / DEPTH);
    const floor = surface + DEPTH * ppm;
    view.ctx.fillStyle = BLUE;
    view.ctx.globalAlpha = 0.12;
    view.ctx.fillRect(0, surface, w, floor - surface);
    view.ctx.globalAlpha = 1;
    line(view, 0, surface, w, surface, BLUE, 1.5);
    line(view, 0, floor, w, floor, C.dim, 2);
    line(view, enter[0], surface - 110, enter[0], surface + 110, C.dim, 1, [4, 4]);

    const a = rad(p.angle);
    const len = Math.min(surface - 20, w * 0.38);
    const source: P = [enter[0] - len * Math.sin(a), surface - len * Math.cos(a)];
    const first = Math.min(1, t);
    const second = Math.max(0, t - 1);
    const lerp = (from: P, to: P, k: number): P => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
    vector(view, source, lerp(source, enter, first), YELLOW);
    if (second > 0) {
      view.ctx.globalAlpha = 0.6;
      vector(view, enter, lerp(enter, [enter[0] + len * Math.sin(a), source[1]], second), PURPLE);
      view.ctx.globalAlpha = 1;
      vector(view, enter, lerp(enter, [enter[0] + spot(p.angle, p.index) * ppm, floor], second), GREEN);
    }
    if (task) {
      ring(view, [enter[0] + task.target * ppm, floor - 8], 8, YELLOW, 2);
      text(view, 'монета', enter[0] + task.target * ppm, floor + 18, YELLOW);
    }
    dot(view, source, 7, YELLOW);
    caption(view, 'Штриховая линия — перпендикуляр к поверхности, от него считают углы');
  },

  judge(p, task) {
    const x = spot(p.angle, p.index);
    return Math.abs(x - task.target) <= 0.15
      ? { ok: true, message: `Монета освещена: луч дошёл до ${ru(x, 2)} м.` }
      : { ok: false, message: `Луч упал на ${ru(x, 2)} м — ${x > task.target ? 'дальше' : 'ближе'} монеты.` };
  },
};

export const circuit: Scene = {
  section: 'Волны и ток',
  nav: 'Цепь и лампа',
  title: 'Закон Ома и мощность тока',
  subtitle: 'Напряжение толкает заряды, сопротивление мешает. Чем больше мощность, тем ярче лампа.',
  params: [
    { key: 'U', label: 'Напряжение U', unit: 'В', color: YELLOW, min: 1, max: 24, step: 1, value: 12 },
    { key: 'R', label: 'Сопротивление лампы R', unit: 'Ом', color: PURPLE, min: 2, max: 48, step: 1, value: 12 },
  ],
  legend: [[YELLOW, 'батарея и напряжение'], [PURPLE, 'сопротивление'], [BLUE, 'заряды: скорость показывает ток']],

  makeTask() {
    const [U, R] = pick([[12, 24], [6, 12], [12, 6], [18, 36], [24, 48]]);
    const power = (U * U) / R;
    return {
      text: `Лампе с сопротивлением ${R} Ом нужна мощность ${ru(power)} Вт. Подбери напряжение.`,
      fixed: { R },
      target: power,
      hint: `${yellow('U')}=\\sqrt{P\\,${purple('R')}}`,
    };
  },

  formulas(p, task) {
    const law = `${blue('I')}=\\dfrac{${yellow('U')}}{${purple('R')}},\\quad P=${yellow('U')}${blue('I')}`;
    if (task) return [law, `${n(task.target)}=\\dfrac{${yellow('?')}^2}{${purple(p.R)}}`];
    return [law, `${blue('I')}=\\dfrac{${yellow(p.U)}}{${purple(p.R)}}=${blue(n(p.U / p.R, 2))}\\,\\text{А}`, `P=${n((p.U * p.U) / p.R, 1)}\\,\\text{Вт}`];
  },

  duration: () => 6,

  draw(view, p, t) {
    const { w, h } = view;
    const x0 = w * 0.18;
    const x1 = w * 0.82;
    const y0 = h * 0.25;
    const y1 = h * 0.7;
    const current = p.U / p.R;
    const power = current * p.U;
    curve(view, [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], C.dim, 3);
    const mid = (y0 + y1) / 2;
    view.ctx.fillStyle = '#000';
    view.ctx.fillRect(x0 - 26, mid - 18, 52, 36);
    line(view, x0 - 22, mid - 8, x0 + 22, mid - 8, YELLOW, 3);
    line(view, x0 - 11, mid + 8, x0 + 11, mid + 8, YELLOW, 6);
    text(view, `${p.U} В`, x0 + 32, mid + 4, YELLOW, 'left');

    const lamp: P = [x1, mid];
    const glow = t > 0 ? Math.min(1, power / 48) : 0;
    for (let i = 5; i > 0; i--) dot(view, lamp, 22 + i * 14 * glow, YELLOW, 0.06 * glow);
    dot(view, lamp, 22, '#000');
    dot(view, lamp, 22, YELLOW, glow);
    ring(view, lamp, 22, PURPLE, 2);
    text(view, `${p.R} Ом`, x1 - 36, mid + 4, PURPLE, 'right');

    const length = 2 * (x1 - x0 + y1 - y0);
    const along = (s: number): P => {
      let d = ((s % length) + length) % length;
      if (d < x1 - x0) return [x0 + d, y0];
      d -= x1 - x0;
      if (d < y1 - y0) return [x1, y0 + d];
      d -= y1 - y0;
      if (d < x1 - x0) return [x1 - d, y1];
      return [x0, y1 - (d - (x1 - x0))];
    };
    for (let i = 0; i < 28; i++) dot(view, along((i / 28) * length + t * current * 60), 3.5, BLUE);
    caption(view, `Ток ${ru(current, 2)} А, мощность ${ru(power, 1)} Вт`);
  },

  judge(p, task) {
    const power = (p.U * p.U) / p.R;
    return Math.abs(power - task.target) < 0.05
      ? { ok: true, message: `Лампа горит как надо: ${ru(power)} Вт.` }
      : { ok: false, message: `Мощность ${ru(power)} Вт — ${power > task.target ? 'слишком ярко' : 'слишком тускло'}.` };
  },
};
