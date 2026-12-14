// Законы и методы Архимеда: выталкивающая сила, рычаг, число π, шар и цилиндр.
import { C } from '../colors.ts';
import { line, text, type View } from '../draw.ts';
import { G } from '../physics.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { caption, shape, step } from './euclid.ts';

const RED = C.force;
const BLUE = C.mass;
const GREEN = C.accel;
const YELLOW = C.velocity;
const paint = (color: string) => (s: string | number) => `\\textcolor{${color}}{${s}}`;
const red = paint(RED);
const blue = paint(BLUE);
const green = paint(GREEN);
const yellow = paint(YELLOW);

function vertical(view: View, x: number, y: number, len: number, color: string, label: string) {
  if (Math.abs(len) < 3) return;
  const d = Math.sign(len);
  line(view, x, y, x, y + len - d * 8, color, 3);
  shape(view, [[x, y + len], [x - 6, y + len - d * 9], [x + 6, y + len - d * 9]], color, 1, 1);
  text(view, label, x + 10, y + len / 2 + 4, color, 'left');
}

function circle(view: View, x: number, y: number, r: number, color: string, fill = 0) {
  const c = view.ctx;
  c.save();
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  c.fillStyle = color;
  c.globalAlpha = fill;
  c.fill();
  c.globalAlpha = 1;
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}

export const buoyancy: Scene = {
  section: 'Архимед',
  nav: 'Плавание тел',
  title: 'Закон Архимеда',
  subtitle: 'На тело в жидкости действует выталкивающая сила, равная весу вытесненной жидкости.',
  params: [
    { key: 'body', label: 'Плотность тела', unit: 'кг/м³', color: RED, min: 100, max: 2000, step: 10, value: 600 },
    { key: 'liquid', label: 'Плотность жидкости', unit: 'кг/м³', color: BLUE, min: 700, max: 1300, step: 10, value: 1000 },
    { key: 'V', label: 'Объём тела', unit: 'л', color: GREEN, min: 1, max: 10, step: 0.5, value: 5 },
  ],
  legend: [[RED, 'тело и его вес'], [BLUE, 'жидкость'], [YELLOW, 'сила Архимеда']],

  makeTask() {
    const above = pick([20, 25, 40, 60]);
    return {
      text: `Сделай поплавок: в воде (1000 кг/м³) над поверхностью должно остаться ${above}% тела. Подбери плотность тела.`,
      fixed: { liquid: 1000, V: 5 },
      target: above,
      hint: `\\dfrac{V_{\\text{погр}}}{V}=\\dfrac{${red('\\rho_т')}}{${blue('\\rho_ж')}}`,
    };
  },

  formulas(p, task) {
    const law = `${yellow('F_A')}=${blue('\\rho_ж')}\\,g\\,V_{\\text{погр}}`;
    if (task) return [law, `\\dfrac{V_{\\text{погр}}}{V}=\\dfrac{${red('?')}}{${blue(1000)}}`];
    const sunk = Math.min(1, p.body / p.liquid);
    return [
      law,
      `${yellow('F_A')}=${blue(p.liquid)}\\cdot 9{,}81\\cdot ${green(n(p.V * sunk, 2))}\\cdot10^{-3}=${yellow(n((p.liquid * G * p.V * sunk) / 1000))}\\,\\text{Н}`,
      `mg=${red(n((p.body * G * p.V) / 1000))}\\,\\text{Н}`,
    ];
  },

  duration: () => 5,

  draw(view, p, t) {
    const { w, h } = view;
    const surface = h * 0.42;
    const bottom = h - 45;
    const left = w * 0.18;
    const right = w * 0.82;
    const side = Math.min(w * 0.22, 40 + Math.cbrt(p.V) * 32);
    const ratio = p.body / p.liquid;
    // положение нижней грани: в равновесии погружена доля ρт/ρж
    const rest = ratio < 1 ? surface + side * ratio : ratio === 1 ? (surface + bottom + side) / 2 : bottom;
    const start = surface - 30;
    const y = ratio < 1
      ? rest + (start - rest) * Math.exp(-1.3 * t) * Math.cos(5 * t) * (1 - step(t, 4, 1))
      : start + (rest - start) * step(t, 0, ratio === 1 ? 3 : 1.2 + 1.5 / ratio);

    view.ctx.fillStyle = BLUE;
    view.ctx.globalAlpha = 0.14;
    view.ctx.fillRect(left, surface, right - left, bottom - surface);
    view.ctx.globalAlpha = 1;
    line(view, left, surface, right, surface, BLUE, 1.5);
    line(view, left, surface - 40, left, bottom, C.dim, 2);
    line(view, right, surface - 40, right, bottom, C.dim, 2);
    line(view, left, bottom, right, bottom, C.dim, 2);

    const x = w / 2;
    shape(view, [[x - side / 2, y - side], [x + side / 2, y - side], [x + side / 2, y], [x - side / 2, y]], RED, 0.25);
    const sunk = Math.min(1, Math.max(0, (y - surface) / side));
    const weight = (p.body * G * p.V) / 1000;
    const lift = (p.liquid * G * p.V * sunk) / 1000;
    const scale = (h * 0.22) / Math.max(weight, (p.liquid * G * p.V) / 1000);
    vertical(view, x - 8, y - side / 2, weight * scale, RED, `mg = ${ru(weight)} Н`);
    vertical(view, x + 8, y - side / 2, -lift * scale, YELLOW, `F = ${ru(lift)} Н`);
    caption(view, ratio < 1 ? `Плавает: погружено ${ru(ratio * 100, 0)}%` : ratio === 1 ? 'Парит в толще жидкости' : 'Тонет: вес больше силы Архимеда');
  },

  judge(p, task) {
    const above = 100 * (1 - p.body / 1000);
    return Math.abs(above - task.target) < 0.5
      ? { ok: true, message: `Верно: над водой ${ru(above, 0)}%.` }
      : { ok: false, message: above > 0 ? `Над водой ${ru(above, 0)}%, а нужно ${task.target}%.` : 'Поплавок не всплыл.' };
  },
};

export const lever: Scene = {
  section: 'Архимед',
  nav: 'Рычаг',
  title: 'Правило рычага',
  subtitle: 'Грузы уравновешиваются на расстояниях, обратно пропорциональных их весу.',
  params: [
    { key: 'm1', label: 'Левый груз m₁', unit: 'кг', color: RED, min: 5, max: 60, step: 5, value: 40 },
    { key: 'd1', label: 'Левое плечо d₁', unit: 'м', color: YELLOW, min: 0.5, max: 4, step: 0.25, value: 1.5 },
    { key: 'm2', label: 'Правый груз m₂', unit: 'кг', color: BLUE, min: 5, max: 60, step: 5, value: 20 },
    { key: 'd2', label: 'Правое плечо d₂', unit: 'м', color: GREEN, min: 0.5, max: 4, step: 0.25, value: 2 },
  ],
  legend: [[RED, 'левый груз'], [BLUE, 'правый груз'], [YELLOW, 'плечо d₁'], [GREEN, 'плечо d₂']],

  makeTask() {
    const [m1, d1, m2] = pick([[40, 1.5, 20], [30, 2, 40], [60, 1, 20], [10, 4, 40]]);
    return {
      text: `Уравновесь рычаг: слева ${m1} кг на расстоянии ${ru(d1, 2)} м, справа ${m2} кг. Где поставить правый груз?`,
      fixed: { m1, d1, m2 },
      target: (m1 * d1) / m2,
      hint: `${green('d_2')}=\\dfrac{${red('m_1')}${yellow('d_1')}}{${blue('m_2')}}`,
    };
  },

  formulas(p, task) {
    const law = `${red('m_1')}${yellow('d_1')}=${blue('m_2')}${green('d_2')}`;
    if (task) return [law, `${red(p.m1)}\\cdot${yellow(n(p.d1, 2))}=${blue(p.m2)}\\cdot${green('?')}`];
    const a = p.m1 * p.d1;
    const b = p.m2 * p.d2;
    return [law, `${red(p.m1)}\\cdot${yellow(n(p.d1, 2))}=${n(a, 2)}\\;${a === b ? '=' : a > b ? '>' : '<'}\\;${n(b, 2)}=${blue(p.m2)}\\cdot${green(n(p.d2, 2))}`];
  },

  duration: () => 4,

  draw(view, p, t) {
    const { w, h } = view;
    const x = w / 2;
    const y = h * 0.55;
    const unit = (w / 2 - 45) / 4;
    const balance = Math.sign(p.m2 * p.d2 - p.m1 * p.d1);
    const angle = balance * 0.2 * step(t, 0.3, 2.2); // ось y холста вниз: плюс — вправо опускается
    const at = (d: number): [number, number] => [x + d * unit * Math.cos(angle), y + d * unit * Math.sin(angle)];

    shape(view, [[x, y + 4], [x - 26, y + 50], [x + 26, y + 50]], C.white, 0.08);
    line(view, 0, y + 50, w, y + 50, C.dim);
    line(view, ...at(-4.2), ...at(4.2), C.white, 4);
    for (let d = -4; d <= 4; d++) {
      const [px, py] = at(d);
      line(view, px, py - 5, px, py + 5, C.dim);
      if (d) text(view, `${Math.abs(d)}`, px, py + 20);
    }
    const load = (d: number, m: number, color: string) => {
      const [px, py] = at(d);
      const s = 20 + Math.sqrt(m) * 5;
      shape(view, [[px - s / 2, py - s - 4], [px + s / 2, py - s - 4], [px + s / 2, py - 4], [px - s / 2, py - 4]], color, 0.25);
      text(view, `${m} кг`, px, py - s / 2, color);
    };
    load(-p.d1, p.m1, RED);
    load(p.d2, p.m2, BLUE);
    line(view, x, y + 70, at(-p.d1)[0], y + 70, YELLOW, 3);
    line(view, x, y + 80, at(p.d2)[0], y + 80, GREEN, 3);
    caption(view, balance === 0 ? 'Равновесие' : balance > 0 ? 'Перевешивает правая сторона' : 'Перевешивает левая сторона');
  },

  judge(p, task) {
    return Math.abs(p.d2 - task.target) < 1e-9
      ? { ok: true, message: 'Равновесие! «Дайте мне точку опоры…»' }
      : { ok: false, message: p.d2 > task.target ? 'Правый груз слишком далеко.' : 'Правый груз слишком близко.' };
  },
};

const sides = (k: number) => 6 * 2 ** k;
const inner = (N: number) => N * Math.sin(Math.PI / N);
const outer = (N: number) => N * Math.tan(Math.PI / N);

export const piMethod: Scene = {
  section: 'Архимед',
  nav: 'Число π',
  title: 'Метод Архимеда: π в тисках многоугольников',
  subtitle: 'Окружность зажата между вписанным и описанным многоугольниками. Удваиваем число сторон — границы сходятся.',
  params: [{ key: 'k', label: 'Сколько раз удвоить стороны', unit: '', color: YELLOW, min: 0, max: 4, step: 1, value: 4 }],
  legend: [[GREEN, 'вписанный: меньше π'], [RED, 'описанный: больше π'], [C.white, 'окружность']],

  makeTask() {
    const [gap, k] = pick([[0.2, 1], [0.05, 2], [0.01, 3], [0.002, 4]]);
    return {
      text: `Сколько раз нужно удвоить стороны шестиугольника, чтобы зазор между границами π стал меньше ${ru(gap, 3)}? Нужно наименьшее число.`,
      fixed: {},
      target: k,
      hint: `N=6\\cdot 2^{${yellow('k')}},\\quad \\text{зазор уменьшается примерно в 4 раза}`,
    };
  },

  formulas(p, task) {
    const law = `${green('N\\sin\\tfrac{\\pi}{N}')}<\\pi<${red('N\\tan\\tfrac{\\pi}{N}')}`;
    if (task) return [law, `N=6\\cdot2^{${yellow('?')}}`];
    const N = sides(p.k);
    return [law, `N=6\\cdot2^{${yellow(p.k)}}=${N}`, `${green(n(inner(N), 5))}<\\pi<${red(n(outer(N), 5))}`];
  },

  duration: (p) => 1 + p.k * 1.5,

  draw(view, p, t) {
    const { w, h } = view;
    const k = Math.min(p.k, Math.floor(t / 1.5));
    const N = sides(k);
    const x = w / 2;
    const y = h * 0.4;
    const r = Math.min(w * 0.36, h * 0.3);
    const polygon = (radius: number): [number, number][] =>
      Array.from({ length: N }, (_, i) => [x + radius * Math.cos((2 * Math.PI * i) / N), y + radius * Math.sin((2 * Math.PI * i) / N)]);
    circle(view, x, y, r, C.white);
    shape(view, polygon(r), GREEN, 0.08, 1.5);
    shape(view, polygon(r / Math.cos(Math.PI / N)), RED, 0, 1.5);
    text(view, `${N} сторон`, x, y + 4, C.white);

    // числовая прямая: отрезок, в котором заперто π
    const line_ = h - 55;
    const px = (v: number) => 30 + ((v - 3) / 0.5) * (w - 60);
    line(view, px(3), line_, px(3.5), line_, C.dim);
    for (const v of [3, 3.1, 3.2, 3.3, 3.4, 3.5]) text(view, ru(v), px(v), line_ + 18);
    line(view, px(inner(N)), line_, px(outer(N)), line_, YELLOW, 5);
    line(view, px(inner(N)), line_ - 9, px(inner(N)), line_ + 9, GREEN, 2);
    line(view, px(outer(N)), line_ - 9, px(outer(N)), line_ + 9, RED, 2);
    line(view, px(Math.PI), line_ - 16, px(Math.PI), line_ + 6, C.white, 1);
    text(view, 'π', px(Math.PI), line_ - 20, C.white);
    caption(view, `зазор ${ru(outer(N) - inner(N), 4)}`);
  },

  judge(p, task) {
    return p.k === task.target
      ? { ok: true, message: `Верно: хватает ${sides(p.k)} сторон. Архимед дошёл до 96.` }
      : { ok: false, message: p.k < task.target ? 'Зазор ещё слишком большой.' : 'Условие выполнено, но можно обойтись меньшим числом.' };
  },
};

export const sphere: Scene = {
  section: 'Архимед',
  nav: 'Шар и цилиндр',
  title: 'Шар занимает 2/3 цилиндра',
  subtitle: 'На любой высоте срез цилиндра равен срезу шара вместе со срезом двойного конуса. Значит, так же складываются и объёмы.',
  params: [{ key: 'R', label: 'Радиус R', unit: '', color: BLUE, min: 1, max: 5, step: 0.5, value: 3 }],
  legend: [[C.white, 'цилиндр'], [BLUE, 'шар'], [RED, 'двойной конус'], [YELLOW, 'высота среза']],

  makeTask() {
    const [R, v] = pick([[1.5, '4{,}5'], [3, '36'], [4.5, '121{,}5']] as [number, string][]);
    return {
      text: `Подбери радиус шара, объём которого равен ${v.replace('{,}', ',')}π.`,
      fixed: {},
      target: R,
      hint: `V=\\tfrac43\\pi ${blue('R')}^3`,
    };
  },

  formulas(p, task) {
    const slice = `\\pi ${blue('R')}^2=\\pi(${blue('R')}^2-${yellow('h')}^2)+\\pi ${yellow('h')}^2`;
    if (task) return [slice, `V_{\\text{шара}}=\\tfrac43\\pi\\cdot ${blue('?')}^3`];
    return [
      slice,
      `V_{\\text{цил}}=2\\pi R^3=${n(2 * p.R ** 3, 2)}\\pi`,
      `V_{\\text{шара}}=\\tfrac43\\pi R^3=${blue(n((4 / 3) * p.R ** 3, 2))}\\pi`,
    ];
  },

  duration: () => 7,

  draw(view, p, t) {
    const { w, h } = view;
    const unit = Math.min(w / 36, h / 24);
    const r = p.R * unit;
    const y = h * 0.34;
    const level = Math.cos(Math.PI / 3 + step(t, 0, 7) * Math.PI * 2); // доля R: срез ходит вниз и вверх
    const k = level * 0.999;
    const xs = [w * 0.18, w * 0.5, w * 0.82];
    const box = (x: number): [number, number][] => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]];

    shape(view, box(xs[0]), C.white, 0.06);
    circle(view, xs[1], y, r, BLUE, 0.15);
    shape(view, box(xs[2]), C.line);
    shape(view, [[xs[2] - r, y - r], [xs[2] + r, y - r], [xs[2], y]], RED, 0.2);
    shape(view, [[xs[2] - r, y + r], [xs[2] + r, y + r], [xs[2], y]], RED, 0.2);
    line(view, 10, y - k * r, w - 10, y - k * r, YELLOW, 1, [4, 4]);

    const cut = h * 0.68;
    circle(view, xs[0], cut, r, C.white, 0.2);
    circle(view, xs[1], cut, r * Math.sqrt(1 - k * k), BLUE, 0.35);
    circle(view, xs[2], cut, r * Math.abs(k), RED, 0.35);
    text(view, '=', (xs[0] + xs[1]) / 2, cut + 4, C.white);
    text(view, '+', (xs[1] + xs[2]) / 2, cut + 4, C.white);
    const R2 = p.R * p.R;
    const h2 = (p.R * k) ** 2;
    [R2, R2 - h2, h2].forEach((s, i) => text(view, `${ru(s, 1)}π`, xs[i], Math.min(cut + 5 * unit + 14, h - 34), [C.white, BLUE, RED][i]));
    caption(view, 'Площади срезов на одной высоте');
  },

  judge(p, task) {
    return p.R === task.target
      ? { ok: true, message: `Верно: R = ${ru(p.R)}.` }
      : { ok: false, message: p.R > task.target ? 'Шар получился слишком большим.' : 'Шар получился слишком маленьким.' };
  },
};
