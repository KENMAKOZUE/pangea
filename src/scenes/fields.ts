// Электрическое поле, электромагнитная индукция и две щели.
import { line, text, textFont, type View } from '../draw.ts';
import { tr } from '../i18n.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { ball, blend, glow } from './chem-art.ts';
import { fill, frame, gradient, stroke } from './land-art.ts';
import { backdrop, panel } from './themes.ts';
import { caption } from './euclid.ts';

// ——— Поле двух зарядов ———

const GAP = 30; // см между зарядами
const K = 9; // k·1 нКл = 9 В·м

/** Поле на прямой между зарядами, В/м; плюс — вправо. q в нКл, x в см. */
export const axisField = (q1: number, q2: number, x: number) => (K * q1) / (x / 100) ** 2 - (K * q2) / ((GAP - x) / 100) ** 2;

function planeField(q1: number, q2: number, [x, y]: P): P {
  let ex = 0;
  let ey = 0;
  for (const [at, q] of [[0, q1], [GAP, q2]]) {
    const r3 = Math.max(0.3, Math.hypot(x - at, y) ** 3);
    ex += (q * (x - at)) / r3;
    ey += (q * y) / r3;
  }
  return [ex, ey];
}

/** Силовая линия от заряда: для минуса идём против поля. */
function fieldLine(q1: number, q2: number, from: number, angle: number, sign: number): P[] {
  let p: P = [from + 1.6 * Math.cos(angle), 1.6 * Math.sin(angle)];
  const points: P[] = [p];
  for (let i = 0; i < 260; i++) {
    const [ex, ey] = planeField(q1, q2, p);
    const e = Math.hypot(ex, ey);
    if (e < 1e-6) break;
    p = [p[0] + (sign * ex * 0.6) / e, p[1] + (sign * ey * 0.6) / e];
    points.push(p);
    if (Math.hypot(p[0], p[1]) < 1.5 || Math.hypot(p[0] - GAP, p[1]) < 1.5 || Math.abs(p[0] - GAP / 2) > 45 || Math.abs(p[1]) > 35) break;
  }
  return points;
}

/** Масштаб и точка на холсте для поля зарядов. */
function chargeLayout({ w, h }: View) {
  const unit = Math.min(w / 50, (h - 40) / 32);
  return { unit, to: ([x, y]: P): P => [w / 2 + (x - GAP / 2) * unit, (h - 30) / 2 - y * unit] };
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function grabHint(view: View, what: string) {
  view.ctx.font = textFont();
  const half = view.ctx.measureText(tr(what)).width / 2 + 8;
  panel(view, view.w / 2 - half, 6, half * 2, 20, '#000000', 0.62);
  text(view, what, view.w / 2, 20, 'rgba(255,255,255,0.55)');
}

export const charges: Scene = {
  drag: true,
  tap(view, p, x, y, first): Values | null {
    const { unit, to } = chargeLayout(view);
    if (first) {
      const hit = [0, GAP].findIndex((at) => Math.hypot(x - to([at, 0])[0], y - to([at, 0])[1]) < 24);
      if (hit >= 0) return { grab: hit + 1, gy: y, gq: hit ? p.q2 : p.q1 };
    }
    // заряд: вверх — больше, вниз — меньше
    if (!first && (p.grab === 1 || p.grab === 2)) return { [p.grab === 1 ? 'q1' : 'q2']: clamp(p.gq + Math.round((p.gy - y) / 14), -9, 9) };
    return { grab: 3, x: clamp(Math.round((x - view.w / 2) / unit + GAP / 2), 1, GAP - 1) };
  },
  section: 'Электромагнетизм',
  nav: 'Поле зарядов',
  title: 'Электрическое поле двух зарядов',
  subtitle: 'Одноимённые заряды расталкивают линии поля, разноимённые соединяют их. Щуп показывает поле в точке между ними.',
  params: [
    { key: 'q1', label: 'Левый заряд', unit: 'нКл', color: RED, min: -9, max: 9, step: 1, value: 4 },
    { key: 'q2', label: 'Правый заряд', unit: 'нКл', color: BLUE, min: -9, max: 9, step: 1, value: -4 },
    { key: 'x', label: 'Щуп: расстояние от левого заряда', unit: 'см', color: GREEN, min: 1, max: 29, step: 1, value: 12 },
  ],
  legend: [[RED, 'заряд плюс'], [BLUE, 'заряд минус'], [YELLOW, 'силовые линии'], [GREEN, 'поле в щупе']],

  makeTask() {
    const [q1, q2, x] = pick([[4, 1, 20], [1, 4, 10], [9, 4, 18], [4, 9, 12], [4, 4, 15]]);
    return {
      text: `Заряды ${q1} и ${q2} нКл стоят в 30 см друг от друга. Найди точку между ними, где поле равно нулю.`,
      fixed: { q1, q2 },
      target: x,
      hint: `\\dfrac{k\\,${red('q_1')}}{${green('x')}^2}=\\dfrac{k\\,${blue('q_2')}}{(30-${green('x')})^2}`,
    };
  },

  formulas(p, task) {
    const law = `E=\\dfrac{k|q|}{r^2},\\quad k=9\\cdot10^9`;
    if (task) return [law];
    return [law, `E_{\\text{в щупе}}=${green(n(Math.abs(axisField(p.q1, p.q2, p.x)), 0))}\\,\\text{В/м}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    const { w, h } = view;
    const c = view.ctx;
    const { unit, to } = chargeLayout(view);
    backdrop(view, '#0b1022', '#05070f', '#8aa0ff');
    frame(view);
    for (let x = 14; x < w; x += 28) for (let y = 14; y < h; y += 28) dot(view, [x, y], 0.8, '#8aa0ff', 0.22);
    for (const [at, q] of [[0, p.q1], [GAP, p.q2]]) {
      if (q) glow(view, to([at, 0]), unit * (6 + Math.abs(q)), q > 0 ? RED : BLUE, 0.35);
    }
    const plus = Math.max(0, p.q1) + Math.max(0, p.q2);
    const minus = -Math.min(0, p.q1) - Math.min(0, p.q2);
    for (const [at, q] of [[0, p.q1], [GAP, p.q2]]) {
      // из плюса линии выходят всегда; в минус дорисовываем, только если минусов больше
      if (!q || (q < 0 && minus <= plus)) continue;
      const count = 6 + Math.abs(q) * 2;
      for (let i = 0; i < count; i++) {
        const points = fieldLine(p.q1, p.q2, at, ((i + 0.5) / count) * 2 * Math.PI, Math.sign(q)).map(to);
        stroke(view, points, 'rgba(255,217,122,0.16)', 5);
        stroke(view, points, 'rgba(255,224,150,0.8)', 1.3);
        // стрелка на середине линии: от плюса к минусу
        const k = Math.min(points.length - 2, Math.max(1, Math.round(points.length * 0.42)));
        const a = Math.atan2(points[k + 1][1] - points[k][1], points[k + 1][0] - points[k][0]) + (q > 0 ? 0 : Math.PI);
        const [x, y] = points[k];
        fill(view, [[x + 6 * Math.cos(a), y + 6 * Math.sin(a)], [x - 5 * Math.cos(a - 0.7), y - 5 * Math.sin(a - 0.7)], [x - 5 * Math.cos(a + 0.7), y - 5 * Math.sin(a + 0.7)]], '#ffe096');
        const shift = Math.floor(t * 14) % 24;
        for (let j = q > 0 ? shift : 23 - shift; j < points.length; j += 24) glow(view, points[j], 5, '#fff2c4', 0.9);
      }
    }
    line(view, ...to([0, 0]), ...to([GAP, 0]), 'rgba(255,255,255,0.25)', 1, [3, 5]);
    for (const [at, q] of [[0, p.q1], [GAP, p.q2]]) {
      const centre = to([at, 0]);
      const r = 11 + Math.abs(q) * 0.8;
      ball(view, centre, r, q > 0 ? '#ff6b5a' : q < 0 ? '#4aa3ff' : '#8a8f99');
      c.fillStyle = 'rgba(0,0,0,0.45)';
      c.beginPath();
      c.arc(centre[0], centre[1], r * 0.62, 0, Math.PI * 2);
      c.fill();
      text(view, q > 0 ? `+${q}` : `${q}`, centre[0], centre[1] + 4, '#fff');
    }
    const probe = to([p.x, 0]);
    const e = axisField(p.q1, p.q2, p.x);
    const size = (v: number) => Math.sign(v) * Math.min(w * 0.2, 14 * Math.log10(1 + Math.abs(v) / 10));
    ring(view, probe, 7, GREEN, 2);
    dot(view, probe, 2.5, GREEN);
    if (!task || t >= 6) {
      // по отдельности: поле левого заряда, правого и их сумма
      const e1 = (K * p.q1) / (p.x / 100) ** 2;
      const e2 = -(K * p.q2) / ((GAP - p.x) / 100) ** 2;
      vector(view, [probe[0], probe[1] - 16], [probe[0] + size(e1), probe[1] - 16], RED);
      vector(view, [probe[0], probe[1] + 16], [probe[0] + size(e2), probe[1] + 16], BLUE);
      vector(view, probe, [probe[0] + size(e), probe[1]], GREEN);
    }
    grabHint(view, 'Тяни щуп в стороны, а заряды вверх и вниз');
    c.restore();
    caption(view, task && t < 6 ? `Щуп в ${p.x} см от левого заряда` : Math.abs(e) < 1 ? 'Здесь поле равно нулю' : `Поле в щупе: ${ru(Math.abs(e), 0)} В/м`);
  },

  judge(p, task) {
    if (p.x === task.target) return { ok: true, message: `Верно: в ${task.target} см оба поля равны и гасят друг друга.` };
    return { ok: false, message: `Поле здесь не нулевое: ${ru(Math.abs(axisField(p.q1, p.q2, p.x)), 0)} В/м.` };
  },
};

// ——— Индукция ———

const MU0 = 4e-7 * Math.PI;
const COIL = 0.03; // радиус катушки, м

/** ЭДС в катушке, В: магнит-диполь на оси, x — расстояние от катушки, м. */
export const emf = (turns: number, speed: number, moment: number, x: number) =>
  (turns * speed * 3 * MU0 * moment * COIL ** 2 * x) / (2 * (COIL ** 2 + x ** 2) ** 2.5);

/** Наибольшая ЭДС — в полурадиусе от катушки, мВ. */
export const peak = (turns: number, speed: number, moment: number) => emf(turns, speed, moment, COIL / 2) * 1000;

/** Последние секунды напряжения от движения руки. */
const trail: [number, number][] = [];
const SPAN = 0.15;
/** Напряжение сейчас, мВ: рука остановилась — оно быстро спадает. */
const handVolts = (p: { N: number; m: number; hx: number; hv: number; at: number }) => emf(p.N, p.hv * Math.exp(-Math.max(0, performance.now() - p.at) / 180), p.m, p.hx) * 1000;

export const induction: Scene = {
  alive: true,
  drag: true,
  tap(view, p, x, _y, first) {
    const at = performance.now();
    const hx = clamp(((x - view.w / 2) / (view.w / 2)) * SPAN * 1.15, -SPAN, SPAN);
    if (first) trail.length = 0;
    const dt = Math.max(16, at - (p.at ?? 0)) / 1000;
    // мышь двигается быстрее замедленной модели, поэтому скорость пересчитана с коэффициентом
    const speed = first ? 0 : clamp(((hx - p.hx) / dt) * 6, -3, 3);
    return { hx, hv: speed * 0.6 + (first ? 0 : p.hv) * 0.4, at };
  },
  section: 'Электромагнетизм',
  nav: 'Индукция',
  title: 'Как магнит рождает ток',
  subtitle: 'Пока магнит движется, поток через катушку меняется и в ней появляется напряжение. Прошёл середину — знак меняется.',
  params: [
    { key: 'N', label: 'Витков в катушке', unit: '', color: PURPLE, min: 100, max: 1000, step: 100, value: 300 },
    { key: 'v', label: 'Скорость магнита', unit: 'м/с', color: GREEN, min: 0.2, max: 3, step: 0.2, value: 1 },
    { key: 'm', label: 'Сила магнита', unit: 'А·м²', color: RED, min: 0.5, max: 2, step: 0.5, value: 1 },
  ],
  legend: [[RED, 'магнит'], [PURPLE, 'катушка'], [YELLOW, 'напряжение'], [GREEN, 'скорость']],

  makeTask() {
    const N = pick([200, 300, 500, 800]);
    const v = pick([0.4, 0.8, 1.2, 1.6, 2, 2.4]);
    const m = pick([1, 1.5]);
    const target = Math.round(peak(N, v, m));
    return {
      text: `Витков ${N}, сила магнита ${ru(m)} А·м². С какой скоростью двигать магнит, чтобы пик напряжения был ${target} мВ?`,
      fixed: { N, m },
      target,
      hint: `\\mathcal E=-N\\,\\dfrac{\\Delta\\Phi}{\\Delta t},\\quad \\mathcal E_{\\max}\\sim N\\,${green('v')}\\,m`,
    };
  },

  formulas(p, task) {
    const law = `\\mathcal E=-N\\,\\dfrac{\\Delta\\Phi}{\\Delta t}`;
    if (task) return [law, `\\mathcal E_{\\max}\\approx ${n(peak(100, 1, 1), 1)}\\,\\text{мВ}\\cdot\\dfrac{N}{100}\\cdot ${green('v')}\\cdot m`];
    return [law, `\\mathcal E_{\\max}=${yellow(n(peak(p.N, p.v, p.m), 0))}\\,\\text{мВ}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    const { w, h } = view;
    const c = view.ctx;
    const span = SPAN;
    const hand = t === 0 && p.hx !== undefined;
    const at = hand ? p.hx : -span + (2 * span * Math.min(t, 6)) / 6;
    const px = (x: number) => w / 2 + (x / (span * 1.15)) * (w / 2);
    const axis = h * 0.24;
    const r = Math.min(h * 0.12, w * 0.14);
    const turns = Math.round(p.N / 100) + 3;
    const gap = Math.min(9, (w * 0.3) / turns);
    const half = (i: number) => w / 2 + (i - (turns - 1) / 2) * gap;
    const now = hand ? handVolts(p as never) : emf(p.N, p.v, p.m, at) * 1000;
    const top = peak(p.N, p.v, p.m);
    const hidden = task !== null && t < 6 && !hand;
    const power = hidden ? 0 : Math.min(1, Math.abs(now) / Math.max(60, top));
    backdrop(view, '#141024', '#08070f', '#c89bff');
    frame(view);
    // стол
    c.fillStyle = gradient(view, 0, axis + r + 14, 0, axis + r + 30, [[0, '#6b4a2f'], [1, '#33231a']]);
    c.fillRect(0, axis + r + 14, w, 14);
    const mx = px(at);
    const long = Math.max(46, w * 0.12);
    // поле магнита едет вместе с ним
    for (const k of [0.45, 0.8, 1.2]) {
      for (const side of [-1, 1]) {
        c.strokeStyle = `rgba(150,190,255,${0.42 - k * 0.22})`;
        c.lineWidth = 1.2;
        c.beginPath();
        c.ellipse(mx, axis + side * long * k * 0.34, long * (0.55 + k * 0.4), long * k * 0.42, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
    const turn = (x: number, front: boolean) => {
      const paint = (color: string, width: number) => {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        c.ellipse(x, axis, r * 0.3, r, 0, front ? -Math.PI / 2 : Math.PI / 2, front ? Math.PI / 2 : Math.PI * 1.5);
        c.stroke();
      };
      if (front) paint('#6e3c16', 5.5);
      paint(front ? '#e39a52' : '#6d4526', 3.6);
      if (front) paint('#ffd9a8', 1);
    };
    for (let i = 0; i < turns; i++) turn(half(i), false);
    // магнит объёмный: тело, торец и блик
    for (const [from, color, dark, name] of [[-long / 2, '#4aa3ff', '#1d4f8c', 'S'], [0, '#ff6b5a', '#8c2c22', 'N']] as const) {
      c.fillStyle = gradient(view, 0, axis - 13, 0, axis + 13, [[0, color], [0.5, color], [1, dark]]);
      c.fillRect(mx + from, axis - 13, long / 2, 26);
      fill(view, [[mx + from, axis - 13], [mx + from + 6, axis - 19], [mx + from + long / 2 + 6, axis - 19], [mx + from + long / 2, axis - 13]], color);
      line(view, mx + from + 3, axis - 8, mx + from + long / 2 - 3, axis - 8, 'rgba(255,255,255,0.35)', 2);
      text(view, name, mx + from + long / 4, axis + 5, '#fff');
    }
    fill(view, [[mx + long / 2, axis - 13], [mx + long / 2 + 6, axis - 19], [mx + long / 2 + 6, axis + 7], [mx + long / 2, axis + 13]], '#8c2c22');
    vector(view, [mx + long / 2 + 10, axis], [mx + long / 2 + 16 + p.v * 14, axis], GREEN);
    for (let i = 0; i < turns; i++) turn(half(i), true);
    // провода к лампочке, она горит тем ярче, чем больше напряжение
    const lamp: P = [w - 40, axis - r * 0.45];
    stroke(view, [[half(turns - 1), axis - r], [half(turns - 1), axis - r - 14], [lamp[0], axis - r - 14], [lamp[0], lamp[1] - 12]], '#b9783c', 2);
    stroke(view, [[half(0), axis + r], [half(0), axis + r + 8], [lamp[0], axis + r + 8], [lamp[0], lamp[1] + 14]], '#b9783c', 2);
    glow(view, lamp, 14 + power * 44, '#ffd97a', 0.15 + power * 0.75);
    ball(view, lamp, 12, blend('#4a4a55', '#ffe9a0', power));
    c.fillStyle = '#8a8f99';
    c.fillRect(lamp[0] - 5, lamp[1] + 10, 10, 8);

    // график напряжения
    const scale = hand ? Math.max(100, top) : Math.max(200, top * 1.15);
    const mid = h * 0.7;
    const tall = h * 0.18;
    panel(view, 8, mid - tall - 22, w - 16, tall * 2 + 30, '#c89bff', 0.07);
    for (const k of [-0.5, 0.5]) line(view, 14, mid - tall * k, w - 14, mid - tall * k, 'rgba(255,255,255,0.08)');
    line(view, 14, mid, w - 14, mid, 'rgba(255,255,255,0.45)');
    line(view, w / 2, mid - tall, w / 2, mid + tall, 'rgba(255,255,255,0.3)', 1, [3, 5]);
    text(view, 'напряжение', 18, mid - tall - 8, YELLOW, 'left');
    const wave = (till: number) => {
      const points: P[] = [];
      for (let x = -span; x <= till + 1e-9; x += span / 120) points.push([px(x), mid - ((emf(p.N, p.v, p.m, x) * 1000) / scale) * tall]);
      return points;
    };
    if (hand) {
      // осциллограф: последние четыре секунды
      const time = performance.now();
      trail.push([time, now]);
      while (trail.length && time - trail[0][0] > 4000) trail.shift();
      if (trail.length > 1) stroke(view, trail.map(([when, mv]): P => [w - 20 - ((time - when) / 4000) * (w - 40), mid - clamp(mv / scale, -1, 1) * tall]), YELLOW, 2.5);
      glow(view, [w - 20, mid - clamp(now / scale, -1, 1) * tall], 12, '#ffd97a', 0.9);
    } else if (!hidden) {
      stroke(view, wave(span), 'rgba(255,217,122,0.25)', 1.5, [4, 5]);
      const drawn = wave(at);
      if (drawn.length > 1) {
        fill(view, [[drawn[0][0], mid], ...drawn, [drawn[drawn.length - 1][0], mid]], 'rgba(255,217,122,0.18)');
        stroke(view, drawn, YELLOW, 2.5);
      }
      glow(view, [px(at), mid - (now / scale) * tall], 12, '#ffd97a', 0.9);
      dot(view, [px(at), mid - (now / scale) * tall], 4, YELLOW);
    }
    grabHint(view, 'Тяни магнит: чем быстрее, тем ярче лампа');
    c.restore();
    caption(view, hand ? `Сейчас ${ru(now, 0)} мВ` : hidden ? 'Двигаем магнит сквозь катушку' : t >= 6 || !t ? `Пик напряжения ${ru(top, 0)} мВ` : `Сейчас ${ru(now, 0)} мВ`);
  },

  judge(p, task) {
    const got = peak(p.N, p.v, p.m);
    if (Math.abs(got - task.target) <= 1) return { ok: true, message: `Верно: пик ${ru(got, 0)} мВ.` };
    return { ok: false, message: `Пик вышел ${ru(got, 0)} мВ. ${got > task.target ? 'Слишком быстро.' : 'Слишком медленно.'}` };
  },
};

// ——— Две щели ———

/** Расстояние между светлыми полосами, мм: λ в нм, L в м, d в мм. */
export const fringe = (wl: number, L: number, d: number) => (wl * L) / d / 1000;

/** Яркость на экране в точке y мм от центра (1 — в середине). */
export function brightness(y: number, wl: number, L: number, d: number, a: number) {
  const phase = (Math.PI * y) / (wl * 1e-6 * L * 1000);
  const slit = phase * a;
  const envelope = slit ? (Math.sin(slit) / slit) ** 2 : 1;
  return Math.cos(phase * d) ** 2 * envelope;
}

/** Примерный цвет света с такой длиной волны. */
export function lightColor(wl: number) {
  const hue = wl < 440 ? 270 : wl < 490 ? 270 - ((wl - 440) / 50) * 80 : wl < 580 ? 190 - ((wl - 490) / 90) * 130 : Math.max(0, 60 - ((wl - 580) / 60) * 60);
  return `hsl(${Math.round(hue)}, 100%, 60%)`;
}

function wavesFrom(view: View, x: number, y: number, limit: number, gap: number, shift: number, color: string) {
  const c = view.ctx;
  c.strokeStyle = color;
  c.lineWidth = 1;
  for (let r = shift % gap; r < limit; r += gap) {
    c.globalAlpha = 0.5 * (1 - r / limit);
    c.beginPath();
    c.arc(x, y, r, -Math.PI / 2, Math.PI / 2);
    c.stroke();
  }
  c.globalAlpha = 1;
}

export const slits: Scene = {
  drag: true,
  tap(view, p, x, y, first): Values | null {
    const { w, h } = view;
    if (first) {
      if (y > h * 0.46) return null;
      return { grab: x < w * 0.33 ? 1 : 2, gy: y, gd: p.d };
    }
    // у щелей: вверх — раздвинуть; правее — двигать экран
    if (p.grab === 1) return { d: clamp(Math.round((p.gd + (p.gy - y) / 100) * 20) / 20, 0.2, 1) };
    if (p.grab === 2) return { L: clamp(Math.round(((x / w - 0.45) / 0.17) * 2) / 2, 1, 3) };
    return null;
  },
  section: 'Волны и ток',
  nav: 'Две щели',
  title: 'Опыт с двумя щелями',
  subtitle: 'Свет из двух щелей складывается: где волны приходят в такт, на экране светло, где вразнобой — темно.',
  params: [
    { key: 'wl', label: 'Длина волны', unit: 'нм', color: YELLOW, min: 400, max: 700, step: 10, value: 550 },
    { key: 'd', label: 'Расстояние между щелями', unit: 'мм', color: GREEN, min: 0.2, max: 1, step: 0.05, value: 0.5 },
    { key: 'a', label: 'Ширина щели', unit: 'мм', color: PURPLE, min: 0.02, max: 0.12, step: 0.01, value: 0.05 },
    { key: 'L', label: 'Расстояние до экрана', unit: 'м', color: BLUE, min: 1, max: 3, step: 0.5, value: 2 },
  ],
  legend: [[GREEN, 'между щелями'], [PURPLE, 'ширина щели'], [BLUE, 'до экрана']],

  makeTask() {
    const wl = pick([500, 600]);
    const L = pick([1, 2]);
    const d = pick([0.25, 0.4, 0.5, 0.8]);
    const target = +fringe(wl, L, d).toFixed(2);
    return {
      text: `Свет ${wl} нм, экран в ${L} м. Подбери расстояние между щелями, чтобы светлые полосы шли через ${ru(target, 2)} мм.`,
      fixed: { wl, L },
      hidden: ['a'],
      target,
      hint: `\\Delta y=\\dfrac{\\lambda L}{${green('d')}}`,
    };
  },

  formulas(p, task) {
    const law = `\\Delta y=\\dfrac{${yellow('\\lambda')}\\,${blue('L')}}{${green('d')}}`;
    if (task) return [law];
    return [law, `\\Delta y=${green(n(fringe(p.wl, p.L, p.d), 2))}\\,\\text{мм}`];
  },

  duration: () => 5,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const color = lightColor(p.wl);
    const mid = h * 0.24;
    const wall = w * 0.18;
    const screen = w * (0.45 + 0.17 * p.L);
    const gap = 10 + p.d * 40;
    const wide = 3 + p.a * 60;
    const wave = 7 + (p.wl - 400) / 40;
    backdrop(view, '#07101c', '#04070d', '#7cc4ff');
    frame(view);
    view.ctx.save();
    view.ctx.beginPath();
    view.ctx.rect(0, mid - h * 0.21, screen, h * 0.42);
    view.ctx.clip();
    // волна слева и два источника в щелях
    for (let x = wall - 6; x > 8; x -= wave) line(view, x - ((clock * 14) % wave), mid - h * 0.18, x - ((clock * 14) % wave), mid + h * 0.18, color, 1);
    for (const side of [-1, 1]) wavesFrom(view, wall, mid + (side * gap) / 2, screen - wall, wave, clock * 14, color);
    const y1 = mid - gap / 2;
    const y2 = mid + gap / 2;
    for (const [from, till] of [[mid - h * 0.2, y1 - wide / 2], [y1 + wide / 2, y2 - wide / 2], [y2 + wide / 2, mid + h * 0.2]]) {
      if (till > from) line(view, wall, from, wall, till, '#999', 4);
    }
    view.ctx.restore();
    glow(view, [screen, mid], h * 0.2, '#7cc4ff', 0.18);
    line(view, screen, mid - h * 0.2, screen, mid + h * 0.2, BLUE, 4);
    line(view, wall - 12, y1, wall - 12, y2, GREEN, 2);
    grabHint(view, 'Тяни щели вверх и вниз, а экран вправо и влево');

    // что видно на экране: полоса ±15 мм и график яркости
    const shown = !task || t >= 5;
    const left = 16;
    const right = w - 16;
    const top = h * 0.5;
    const band = h * 0.1;
    const base = h - 56;
    const tall = base - top - band - 16;
    const y = (x: number) => ((x - w / 2) / (right - left)) * 30;
    panel(view, 8, top - 20, w - 16, base - top + 44, '#7cc4ff', 0.06);
    if (shown) {
      const c = view.ctx;
      c.fillStyle = color;
      for (let x = left; x < right; x += 2) {
        c.globalAlpha = brightness(y(x), p.wl, p.L, p.d, p.a);
        c.fillRect(x, top, 2, band);
      }
      c.globalAlpha = 1;
      const points: P[] = [];
      for (let x = left; x <= right; x += 1.5) points.push([x, base - brightness(y(x), p.wl, p.L, p.d, p.a) * tall]);
      curve(view, points, color, 1.5);
    }
    line(view, left, base, right, base, '#666');
    for (let mm = -15; mm <= 15; mm += 5) {
      const x = w / 2 + (mm / 30) * (right - left);
      line(view, x, base, x, base + 5, '#666');
      text(view, `${mm}`, x, base + 17);
    }
    text(view, 'мм на экране', right, top - 6, undefined, 'right');
    caption(view, shown ? `Светлые полосы через ${ru(fringe(p.wl, p.L, p.d), 2)} мм` : 'Что получится на экране?');
    for (const at of [y1, y2]) {
      view.ctx.globalAlpha = 0.9;
      dot(view, [wall, at], 3, color);
      view.ctx.globalAlpha = 1;
    }
    view.ctx.restore();
  },

  alive: true,

  judge(p, task) {
    const got = fringe(p.wl, p.L, p.d);
    if (Math.abs(got - task.target) < 0.006) return { ok: true, message: `Верно: полосы через ${ru(got, 2)} мм.` };
    return { ok: false, message: `Получается ${ru(got, 2)} мм. ${got > task.target ? 'Раздвинь щели.' : 'Сдвинь щели ближе.'}` };
  },
};
