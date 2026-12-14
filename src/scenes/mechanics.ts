// Механика: бросок под углом, маятник, столкновения.
import { C } from '../colors.ts';
import { line, text } from '../draw.ts';
import { G } from '../physics.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, blue, curve, dot, green, rad, red, ring, vector, yellow, type P } from './common.ts';
import { caption, shape } from './euclid.ts';

const range = (v: number, angle: number) => (v * v * Math.sin(2 * rad(angle))) / G;
const flight = (v: number, angle: number) => (2 * v * Math.sin(rad(angle))) / G;

export const projectile: Scene = {
  section: 'Механика',
  nav: 'Бросок под углом',
  title: 'Бросок под углом',
  subtitle: 'По горизонтали тело летит равномерно, по вертикали тяжесть тянет вниз. Вместе получается парабола.',
  params: [
    { key: 'v', label: 'Начальная скорость v', unit: 'м/с', color: YELLOW, min: 5, max: 20, step: 0.5, value: 14 },
    { key: 'angle', label: 'Угол броска α', unit: '°', color: GREEN, min: 5, max: 85, step: 1, value: 45 },
  ],
  legend: [[YELLOW, 'скорость по горизонтали и вертикали'], [GREEN, 'угол'], [RED, 'мишень']],

  makeTask() {
    const d = pick([12, 16, 20, 24, 28]);
    return {
      text: `Попади в мишень на расстоянии ${d} м. Скорость задана (17 м/с), подбери угол.`,
      fixed: { v: 17 },
      target: d,
      hint: `L=\\dfrac{${yellow('v')}^2\\sin 2${green('\\alpha')}}{g}`,
    };
  },

  formulas(p, task) {
    const law = `L=\\dfrac{${yellow('v')}^2\\sin 2${green('\\alpha')}}{g}`;
    if (task) return [law, `${n(task.target)}=\\dfrac{${yellow(p.v)}^2\\sin 2${green('?')}}{9{,}81}`];
    return [
      law,
      `L=${n(range(p.v, p.angle))}\\,\\text{м},\\quad T=${n(flight(p.v, p.angle), 2)}\\,\\text{с}`,
      `H=\\dfrac{(v\\sin\\alpha)^2}{2g}=${n((p.v * Math.sin(rad(p.angle))) ** 2 / (2 * G))}\\,\\text{м}`,
    ];
  },

  duration: (p) => flight(p.v, p.angle),

  draw(view, p, t, task) {
    const { w, h } = view;
    const maxL = 44;
    const ppm = Math.min((w - 40) / maxL, (h - 90) / 22);
    // на узком экране подпись в две строки: землю поднимаем выше
    const ground = h - (w < 470 ? 62 : 45);
    const to = (x: number, y: number): P => [20 + x * ppm, ground - y * ppm];
    const vx = p.v * Math.cos(rad(p.angle));
    const vy = p.v * Math.sin(rad(p.angle));
    const at = (time: number) => to(vx * time, vy * time - (G * time * time) / 2);

    line(view, 0, ground, w, ground, C.dim);
    for (let x = 0; x <= maxL; x += 8) text(view, `${x} м`, to(x, 0)[0], ground + 18);
    if (task) {
      for (const [r, color] of [[14, RED], [9, C.white], [4, RED]] as const) ring(view, to(task.target, 0), r, color, 2);
    }
    const T = flight(p.v, p.angle);
    curve(view, Array.from({ length: 41 }, (_, i) => at((Math.min(t, T) * i) / 40)), C.white);
    const ball = at(Math.min(t, T));
    dot(view, ball, 6, C.white);
    vector(view, ball, [ball[0] + vx * 3, ball[1]], YELLOW);
    vector(view, ball, [ball[0], ball[1] - (vy - G * Math.min(t, T)) * 3], YELLOW);
    if (t === 0) vector(view, to(0, 0), at(0.35), GREEN, `α = ${p.angle}°`);
    caption(view, t >= T ? 'Приземление' : 'Горизонтальная скорость постоянна, вертикальная меняется');
  },

  judge(p, task) {
    const L = range(p.v, p.angle);
    const miss = L - task.target;
    return Math.abs(miss) <= 0.6
      ? { ok: true, message: `Попадание: ${ru(L)} м.` }
      : { ok: false, message: `${miss > 0 ? 'Перелёт' : 'Недолёт'} ${ru(Math.abs(miss))} м.` };
  },
};

const periodOf = (L: number) => 2 * Math.PI * Math.sqrt(L / G);

export const pendulum: Scene = {
  section: 'Механика',
  nav: 'Маятник',
  title: 'Математический маятник',
  subtitle: 'Период зависит от длины нити, а не от массы груза. Энергия перетекает из высоты в скорость и обратно.',
  params: [
    { key: 'L', label: 'Длина нити L', unit: 'м', color: BLUE, min: 0.25, max: 4, step: 0.05, value: 1.5 },
    { key: 'amp', label: 'Начальный угол', unit: '°', color: GREEN, min: 3, max: 30, step: 1, value: 20 },
  ],
  legend: [[BLUE, 'нить и длина'], [GREEN, 'энергия высоты'], [YELLOW, 'энергия движения']],

  makeTask() {
    const T = pick([1.5, 2, 2.5, 3, 3.5]);
    return {
      text: `Настрой маятник под метроном: один полный период должен длиться ${ru(T)} с.`,
      fixed: { amp: 10 },
      target: T,
      hint: `${blue('L')}=g\\left(\\dfrac{T}{2\\pi}\\right)^2`,
    };
  },

  formulas(p, task) {
    const law = `T=2\\pi\\sqrt{\\dfrac{${blue('L')}}{g}}`;
    if (task) return [law, `${n(task.target)}=2\\pi\\sqrt{\\dfrac{${blue('?')}}{9{,}81}}`];
    return [law, `T=2\\pi\\sqrt{\\dfrac{${blue(n(p.L, 2))}}{9{,}81}}=${n(periodOf(p.L), 2)}\\,\\text{с}`];
  },

  duration: (p) => periodOf(p.L) * 3,

  draw(view, p, t, task) {
    const { w, h } = view;
    const phase = (2 * Math.PI * t) / periodOf(p.L);
    const angle = rad(p.amp) * Math.cos(phase);
    const pivot: P = [w / 2, 36];
    const len = (p.L / 4) * (h - 170) + 20;
    const bob: P = [pivot[0] + len * Math.sin(angle), pivot[1] + len * Math.cos(angle)];
    line(view, pivot[0] - 60, pivot[1], pivot[0] + 60, pivot[1], C.dim, 3);
    line(view, pivot[0], pivot[1], pivot[0], pivot[1] + len + 20, C.line, 1, [4, 4]);
    line(view, ...pivot, ...bob, BLUE, 2);
    dot(view, bob, 16, C.white);

    const kinetic = Math.sin(phase) ** 2;
    const bar = (y: number, share: number, color: string, label: string) => {
      const width = Math.min(260, w - 60);
      const x = w / 2 - width / 2;
      line(view, x, y, x + width, y, C.line, 8);
      if (share > 0.01) line(view, x, y, x + width * share, y, color, 8);
      text(view, label, x, y - 9, color, 'left');
    };
    bar(h - 80, 1 - kinetic, GREEN, 'энергия высоты');
    bar(h - 45, kinetic, YELLOW, 'энергия движения');
    text(view, `${ru(t, 1)} с`, w - 14, 20, C.white, 'right');
    if (task) {
      // метроном мигает в начале каждого заданного периода
      const beat = t % task.target;
      dot(view, [24, 20], 8, RED, t > 0 && beat < 0.2 ? 1 : 0.2);
      text(view, 'метроном', 38, 24, C.dim, 'left');
    }
  },

  judge(p, task) {
    const T = periodOf(p.L);
    return Math.abs(T - task.target) <= 0.05
      ? { ok: true, message: `В такт: T = ${ru(T, 2)} с при длине ${ru(p.L, 2)} м.` }
      : { ok: false, message: `Период ${ru(T, 2)} с — ${T > task.target ? 'слишком медленно' : 'слишком быстро'}.` };
  },
};

/** Скорости после упругого удара; второй шар сначала стоит. */
const bounce = (m1: number, m2: number, v: number): P => [((m1 - m2) / (m1 + m2)) * v, ((2 * m1) / (m1 + m2)) * v];
const HIT = 2; // секунда удара

export const collision: Scene = {
  section: 'Механика',
  nav: 'Столкновения',
  title: 'Упругое столкновение',
  subtitle: 'Суммарный импульс до удара равен суммарному импульсу после. Это следствие третьего закона Ньютона.',
  params: [
    { key: 'm1', label: 'Масса первого шара m₁', unit: 'кг', color: RED, min: 1, max: 10, step: 1, value: 4 },
    { key: 'm2', label: 'Масса второго шара m₂', unit: 'кг', color: BLUE, min: 1, max: 10, step: 1, value: 2 },
    { key: 'v', label: 'Скорость первого v', unit: 'м/с', color: YELLOW, min: 1, max: 5, step: 0.5, value: 3 },
  ],
  legend: [[RED, 'первый шар'], [BLUE, 'второй шар'], [YELLOW, 'скорости']],

  makeTask() {
    const m1 = pick([2, 3, 5, 7, 8]);
    return {
      text: `Первый шар (${m1} кг) должен после удара остановиться. Подбери массу второго.`,
      fixed: { m1, v: 3 },
      target: m1,
      hint: `u_1=\\dfrac{${red('m_1')}-${blue('m_2')}}{${red('m_1')}+${blue('m_2')}}\\,${yellow('v')}`,
    };
  },

  formulas(p, task) {
    const law = `${red('m_1')}${yellow('v')}=${red('m_1')}u_1+${blue('m_2')}u_2`;
    if (task) return [law, `u_1=\\dfrac{${red(p.m1)}-${blue('?')}}{${red(p.m1)}+${blue('?')}}\\cdot ${yellow(n(p.v))}=0`];
    const [u1, u2] = bounce(p.m1, p.m2, p.v);
    return [law, `${n(p.m1 * p.v, 2)}=${n(p.m1 * u1, 2)}+${n(p.m2 * u2, 2)}`, `u_1=${yellow(n(u1, 2))},\\quad u_2=${yellow(n(u2, 2))}`];
  },

  duration: () => 5,

  draw(view, p, t) {
    const { w, h } = view;
    const floor = h * 0.6;
    const r1 = 12 + p.m1 * 2.2;
    const r2 = 12 + p.m2 * 2.2;
    const [u1, u2] = bounce(p.m1, p.m2, p.v);
    const contact = w * 0.45;
    const before = Math.min(t, HIT) - HIT;
    const after = Math.max(0, t - HIT);
    // масштаб такой, чтобы оба шара оставались в кадре до конца
    const left = contact - 2 * r1;
    const right = w - contact - 2 * r2 - 30;
    const ppm = Math.min(w / 36, right / (3 * u2), u1 < 0 ? left / (-3 * u1) : Infinity, left / (HIT * p.v));
    const x1 = contact - r1 + (before * p.v + after * u1) * ppm;
    const x2 = contact + r2 + after * u2 * ppm;
    line(view, 0, floor, w, floor, C.dim);
    for (const [x, r, m, color, speed] of [[x1, r1, p.m1, RED, t < HIT ? p.v : u1], [x2, r2, p.m2, BLUE, t < HIT ? 0 : u2]] as const) {
      dot(view, [x, floor - r], r, color, 0.3);
      ring(view, [x, floor - r], r, color, 2);
      text(view, `${m} кг`, x, floor - r + 4, color);
      vector(view, [x, floor - 2 * r - 14], [x + speed * 16, floor - 2 * r - 14], YELLOW);
      text(view, `${ru(speed, 2)} м/с`, x, floor + (color === RED ? 20 : 36), color);
    }
    if (t >= HIT && t < HIT + 0.25) ring(view, [contact + after * u2 * ppm, floor - Math.min(r1, r2)], 10 + after * 140, C.white);
    caption(view, `Импульс всей пары: ${ru(p.m1 * p.v, 1)} кг·м/с до и после`);
    shape(view, [[0, floor + 1], [w, floor + 1], [w, floor + 2]], C.line);
  },

  judge(p, task) {
    const [u1] = bounce(p.m1, p.m2, p.v);
    return p.m2 === task.target
      ? { ok: true, message: 'Первый шар встал, а второй забрал всю скорость.' }
      : { ok: false, message: u1 > 0 ? 'Первый шар всё ещё катится вперёд.' : 'Первый шар отскочил назад.' };
  },
};
