// Электрическое поле, электромагнитная индукция и две щели.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, red, ring, vector, yellow, type P } from './common.ts';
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

export const charges: Scene = {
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
    const unit = Math.min(w / 56, (h - 40) / 36);
    const to = ([x, y]: P): P => [w / 2 + (x - GAP / 2) * unit, (h - 30) / 2 - y * unit];
    const plus = Math.max(0, p.q1) + Math.max(0, p.q2);
    const minus = -Math.min(0, p.q1) - Math.min(0, p.q2);
    for (const [at, q] of [[0, p.q1], [GAP, p.q2]]) {
      // из плюса линии выходят всегда; в минус дорисовываем, только если минусов больше
      if (!q || (q < 0 && minus <= plus)) continue;
      const count = 4 + Math.abs(q);
      for (let i = 0; i < count; i++) {
        const points = fieldLine(p.q1, p.q2, at, ((i + 0.5) / count) * 2 * Math.PI, Math.sign(q));
        view.ctx.globalAlpha = 0.45;
        curve(view, points.map(to), YELLOW, 1.2);
        view.ctx.globalAlpha = 1;
        // бегущие точки: направление поля — от плюса к минусу
        const shift = Math.floor(t * 14) % 24;
        for (let k = q > 0 ? shift : 23 - shift; k < points.length; k += 24) dot(view, to(points[k]), 1.8, YELLOW);
      }
    }
    for (const [at, q] of [[0, p.q1], [GAP, p.q2]]) {
      const c = to([at, 0]);
      dot(view, c, 9 + Math.abs(q) * 0.7, q > 0 ? RED : q < 0 ? BLUE : '#666');
      text(view, q > 0 ? `+${q}` : `${q}`, c[0], c[1] + 4, '#000');
    }
    line(view, ...to([0, 0]), ...to([GAP, 0]), '#444', 1, [3, 5]);
    const probe = to([p.x, 0]);
    const e = axisField(p.q1, p.q2, p.x);
    ring(view, probe, 6, GREEN, 2);
    const long = Math.sign(e) * Math.min(w * 0.22, 14 * Math.log10(1 + Math.abs(e) / 10));
    if (!task || t >= 6) vector(view, probe, [probe[0] + long, probe[1]], GREEN);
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

export const induction: Scene = {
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
    const span = 0.15;
    const at = -span + (2 * span * Math.min(t, 6)) / 6;
    const px = (x: number) => w / 2 + (x / (span * 1.15)) * (w / 2);
    const axis = h * 0.27;
    const r = Math.min(h * 0.14, w * 0.14);
    const turns = Math.round(p.N / 100) + 2;
    const half = (i: number) => w / 2 + (i - (turns - 1) / 2) * 6;
    const c = view.ctx;
    // задняя половина витков, потом магнит, потом передняя
    const arc = (x: number, front: boolean) => {
      c.strokeStyle = front ? '#e0a35e' : '#7a5530';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(x, axis, r * 0.3, r, 0, front ? -Math.PI / 2 : Math.PI / 2, front ? Math.PI / 2 : Math.PI * 1.5);
      c.stroke();
    };
    for (let i = 0; i < turns; i++) arc(half(i), false);
    const mx = px(at);
    const long = Math.max(34, w * 0.09);
    c.fillStyle = BLUE;
    c.fillRect(mx - long / 2, axis - 11, long / 2, 22);
    c.fillStyle = RED;
    c.fillRect(mx, axis - 11, long / 2, 22);
    text(view, 'S', mx - long / 4, axis + 4, '#000');
    text(view, 'N', mx + long / 4, axis + 4, '#000');
    vector(view, [mx + long / 2 + 4, axis], [mx + long / 2 + 10 + p.v * 14, axis], GREEN);
    for (let i = 0; i < turns; i++) arc(half(i), true);

    const now = emf(p.N, p.v, p.m, at) * 1000;
    const top = peak(p.N, p.v, p.m);
    const scale = Math.max(200, top * 1.15);
    const mid = h * 0.68;
    const tall = h * 0.2;
    line(view, 12, mid, w - 12, mid, '#666');
    line(view, w / 2, mid - tall, w / 2, mid + tall, '#444', 1, [3, 5]);
    text(view, 'напряжение', 14, mid - tall - 6, YELLOW, 'left');
    const hidden = task && t < 6;
    if (!hidden) {
      const points: P[] = [];
      for (let x = -span; x <= at + 1e-9; x += span / 90) points.push([px(x), mid - ((emf(p.N, p.v, p.m, x) * 1000) / scale) * tall]);
      curve(view, points, YELLOW);
      dot(view, [px(at), mid - (now / scale) * tall], 4, YELLOW);
    }
    // стрелка гальванометра
    const dial: P = [w - 46, h * 0.1 + 22];
    ring(view, dial, 24, '#888', 1.5);
    const swing = hidden ? 0 : (now / scale) * 1.2;
    line(view, dial[0], dial[1], dial[0] + Math.sin(swing) * 20, dial[1] - Math.cos(swing) * 20, YELLOW, 2);
    caption(view, hidden ? 'Двигаем магнит сквозь катушку' : t >= 6 || !t ? `Пик напряжения ${ru(top, 0)} мВ` : `Сейчас ${ru(now, 0)} мВ`);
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
    // волна слева и два источника в щелях
    for (let x = wall - 6; x > 8; x -= wave) line(view, x - ((clock * 14) % wave), mid - h * 0.18, x - ((clock * 14) % wave), mid + h * 0.18, color, 1);
    for (const side of [-1, 1]) wavesFrom(view, wall, mid + (side * gap) / 2, screen - wall, wave, clock * 14, color);
    const y1 = mid - gap / 2;
    const y2 = mid + gap / 2;
    for (const [from, till] of [[mid - h * 0.2, y1 - wide / 2], [y1 + wide / 2, y2 - wide / 2], [y2 + wide / 2, mid + h * 0.2]]) {
      if (till > from) line(view, wall, from, wall, till, '#999', 4);
    }
    line(view, screen, mid - h * 0.2, screen, mid + h * 0.2, BLUE, 3);
    line(view, wall - 12, y1, wall - 12, y2, GREEN, 2);

    // что видно на экране: полоса ±15 мм и график яркости
    const shown = !task || t >= 5;
    const left = 16;
    const right = w - 16;
    const top = h * 0.5;
    const band = h * 0.1;
    const base = h - 56;
    const tall = base - top - band - 16;
    const y = (x: number) => ((x - w / 2) / (right - left)) * 30;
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
    dot(view, [wall, y1], 2.5, color);
    dot(view, [wall, y2], 2.5, color);
  },

  alive: true,

  judge(p, task) {
    const got = fringe(p.wl, p.L, p.d);
    if (Math.abs(got - task.target) < 0.006) return { ok: true, message: `Верно: полосы через ${ru(got, 2)} мм.` };
    return { ok: false, message: `Получается ${ru(got, 2)} мм. ${got > task.target ? 'Раздвинь щели.' : 'Сдвинь щели ближе.'}` };
  },
};
