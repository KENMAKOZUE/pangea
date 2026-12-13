// Анализ: тригонометрический круг, производная, интеграл, ряды Фурье.
import { C } from '../colors.ts';
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, rad, red, ring, vector, yellow, type P } from './common.ts';
import { caption, step } from './euclid.ts';

export const trig: Scene = {
  section: 'Анализ',
  nav: 'Тригонометрический круг',
  title: 'Как круг рисует синус',
  subtitle: 'Точка идёт по окружности радиуса 1. Её высота — синус, сдвиг в сторону — косинус.',
  params: [{ key: 'angle', label: 'Угол θ', unit: '°', color: GREEN, min: 0, max: 360, step: 15, value: 360 }],
  legend: [[RED, 'sin θ'], [BLUE, 'cos θ'], [GREEN, 'угол θ']],

  makeTask() {
    const [s, co, answer] = pick([
      ['\\tfrac12', 'отрицательный', 150],
      ['\\tfrac12', 'положительный', 30],
      ['-\\tfrac12', 'отрицательный', 210],
      ['-\\tfrac12', 'положительный', 330],
    ] as [string, string, number][]);
    return {
      text: `Поймай угол: синус равен ${s.startsWith('-') ? '−½' : '½'}, а косинус ${co}.`,
      fixed: {},
      target: answer,
      hint: `\\sin 30^\\circ=\\tfrac12`,
    };
  },

  formulas(p, task) {
    const law = `${red('\\sin')}^2\\theta+${blue('\\cos')}^2\\theta=1`;
    if (task) return [law, `\\theta=${green('?')}`];
    const a = rad(p.angle);
    return [law, `${red('\\sin')}\\,${green(p.angle)}^\\circ=${red(n(Math.sin(a), 3))}`, `${blue('\\cos')}\\,${green(p.angle)}^\\circ=${blue(n(Math.cos(a), 3))}`];
  },

  duration: (p) => Math.max(0.5, p.angle / 60),

  draw(view, p, t) {
    const { w, h } = view;
    const shown = t === 0 ? p.angle : Math.min(p.angle, t * 60);
    const a = rad(shown);
    const R = Math.min(w * 0.16, h * 0.3);
    const centre: P = [R + 24, h * 0.45];
    const point: P = [centre[0] + R * Math.cos(a), centre[1] - R * Math.sin(a)];
    const start = centre[0] + R + 30;
    const axis = w - 16 - start;
    const gx = (deg: number) => start + (deg / 360) * axis;

    ring(view, centre, R, C.white);
    line(view, centre[0] - R - 10, centre[1], centre[0] + R + 10, centre[1], C.dim);
    line(view, centre[0], centre[1] - R - 10, centre[0], centre[1] + R + 10, C.dim);
    view.ctx.strokeStyle = GREEN;
    view.ctx.beginPath();
    view.ctx.arc(centre[0], centre[1], R * 0.25, 0, -a, true);
    view.ctx.stroke();
    line(view, ...centre, ...point, GREEN, 2);
    line(view, centre[0], centre[1], point[0], centre[1], BLUE, 4);
    line(view, point[0], centre[1], ...point, RED, 4);
    dot(view, point, 6, C.white);

    line(view, start, centre[1], w - 8, centre[1], C.dim);
    line(view, start, centre[1] - R - 10, start, centre[1] + R + 10, C.dim);
    for (const deg of [90, 180, 270, 360]) text(view, `${deg}°`, gx(deg), centre[1] + R + 26);
    const graph = (f: (x: number) => number): P[] => Array.from({ length: 91 }, (_, i) => [gx((shown * i) / 90), centre[1] - R * f(rad((shown * i) / 90))]);
    curve(view, graph(Math.sin), RED);
    curve(view, graph(Math.cos), BLUE, 1);
    const wave: P = [gx(shown), point[1]];
    line(view, ...point, ...wave, C.dim, 1, [3, 4]);
    dot(view, wave, 5, RED);
    caption(view, `θ = ${ru(shown, 0)}°`);
  },

  judge(p, task) {
    return p.angle === task.target
      ? { ok: true, message: `Пойман: ${p.angle}°.` }
      : { ok: false, message: `Это ${p.angle}°: синус ${ru(Math.sin(rad(p.angle)), 2)}, косинус ${ru(Math.cos(rad(p.angle)), 2)}.` };
  },
};

/** Холм с вершиной в 3 + shift и впадиной в 7 + shift. */
const hill = (x: number, shift: number) => {
  const u = x - shift;
  return (u ** 3 / 3 - 5 * u * u + 21 * u) / 8 + 1;
};
const slope = (x: number, shift: number) => ((x - shift - 3) * (x - shift - 7)) / 8;

export const derivative: Scene = {
  section: 'Анализ',
  nav: 'Производная',
  title: 'Производная — это наклон касательной',
  subtitle: 'На вершине и на дне касательная горизонтальна: производная там равна нулю.',
  params: [
    { key: 'x', label: 'Точка x', unit: '', color: GREEN, min: 0, max: 10, step: 0.5, value: 5 },
    { key: 'shift', label: 'Сдвиг холма', unit: '', color: PURPLE, min: -1, max: 2, step: 0.5, value: 0, taskOnly: true },
  ],
  legend: [[C.white, 'функция f(x)'], [GREEN, 'касательная'], [YELLOW, 'график наклона f′(x)']],

  makeTask() {
    const shift = pick([-1, -0.5, 0.5, 1, 1.5, 2]);
    return {
      text: 'Найди вершину холма: точку, где наклон равен нулю и дальше начинается спуск.',
      fixed: { shift },
      hidden: ['shift'],
      target: 3 + shift,
      hint: `f'(${green('x')})=0`,
    };
  },

  formulas(p, task) {
    const law = `f'(x)=\\lim_{h\\to0}\\dfrac{f(x+h)-f(x)}{h}`;
    if (task) return [law, `f'(${green('?')})=0`];
    return [law, `f'(${green(n(p.x))})=${yellow(n(slope(p.x, p.shift), 2))}`];
  },

  duration: () => 3,

  draw(view, p, t, task) {
    const { w, h } = view;
    const x = t === 0 ? p.x : p.x * step(t, 0, 3);
    const gx = (v: number) => 20 + (v / 10) * (w - 40);
    const base = h - 75;
    // по высоте подстраиваемся под весь холм, чтобы он не выезжал за край
    const all = Array.from({ length: 101 }, (_, i) => hill(i / 10, p.shift));
    const low = Math.min(...all);
    const high = Math.max(...all);
    const gy = (v: number) => base - 70 - ((v - low) / (high - low)) * (base - 100);
    const points = (f: (v: number) => number, y: (v: number) => number): P[] => Array.from({ length: 101 }, (_, i) => [gx(i / 10), y(f(i / 10))]);
    curve(view, points((v) => hill(v, p.shift), gy), C.white);
    const k = slope(x, p.shift);
    const y = hill(x, p.shift);
    curve(view, [[gx(x - 1.4), gy(y - 1.4 * k)], [gx(x + 1.4), gy(y + 1.4 * k)]], GREEN, 3);
    dot(view, [gx(x), gy(y)], 6, GREEN);

    // в задаче график наклона скрыт, чтобы не выдавать ответ
    if (!task) {
      line(view, 0, base, w, base, C.dim);
      curve(view, points((v) => slope(v, p.shift), (v) => base - Math.max(-2, Math.min(3, v)) * h * 0.04), YELLOW, 1.5);
      dot(view, [gx(x), base - Math.max(-2, Math.min(3, k)) * h * 0.04], 4, YELLOW);
    }
    for (let v = 0; v <= 10; v++) text(view, `${v}`, gx(v), base - 46);
    caption(view, `наклон: ${ru(k, 2)}`);
  },

  judge(p, task) {
    const k = slope(p.x, p.shift);
    return Math.abs(p.x - task.target) < 1e-6
      ? { ok: true, message: `Вершина найдена: x = ${ru(p.x)}.` }
      : { ok: false, message: Math.abs(k) < 1e-9 ? 'Наклон ноль, но это дно, а не вершина.' : k > 0 ? 'Здесь ещё идёт подъём или уже новый склон.' : 'Здесь спуск.' };
  },
};

const END = 6;
const parabolaF = (x: number) => (x * x) / 4;
export const leftSum = (N: number) => {
  let s = 0;
  for (let i = 0; i < N; i++) s += parabolaF((END * i) / N) * (END / N);
  return s;
};
const EXACT = END ** 3 / 12;

export const integral: Scene = {
  section: 'Анализ',
  nav: 'Интеграл',
  title: 'Площадь под кривой из прямоугольников',
  subtitle: 'Чем тоньше прямоугольники, тем ближе их сумма к настоящей площади. Это идея интеграла.',
  params: [{ key: 'N', label: 'Число прямоугольников N', unit: '', color: GREEN, min: 1, max: 60, step: 1, value: 8 }],
  legend: [[C.white, 'кривая y = x²/4'], [GREEN, 'прямоугольники'], [RED, 'недостающая площадь']],

  makeTask() {
    const gap = pick([4, 2, 1, 0.5]);
    let N = 1;
    while (EXACT - leftSum(N) >= gap) N++;
    return {
      text: `Возьми как можно меньше прямоугольников, чтобы сумма отличалась от точной площади 18 меньше чем на ${ru(gap)}.`,
      fixed: {},
      target: N,
      hint: `\\text{ошибка примерно } \\dfrac{27}{${green('N')}}`,
    };
  },

  formulas(p, task) {
    const law = `\\int_0^6 \\dfrac{x^2}{4}\\,dx=18`;
    if (task) return [law, `18-S_{${green('?')}}`];
    return [law, `S_{${green(p.N)}}=${green(n(leftSum(p.N), 3))}`, `\\text{не хватает }${red(n(EXACT - leftSum(p.N), 3))}`];
  },

  duration: () => 3,

  draw(view, p, t) {
    const { w, h } = view;
    const gx = (v: number) => 30 + (v / END) * (w - 50);
    const base = h - 55;
    const gy = (v: number) => base - (v / 9) * (h - 110);
    const c = view.ctx;
    const show = t === 0 ? p.N : Math.ceil(p.N * step(t, 0, 3));
    for (let i = 0; i < p.N; i++) {
      const a = (END * i) / p.N;
      const b = (END * (i + 1)) / p.N;
      const top = gy(parabolaF(a));
      c.fillStyle = RED;
      c.globalAlpha = 0.45;
      c.beginPath();
      for (let j = 0; j <= 8; j++) c.lineTo(gx(a + ((b - a) * j) / 8), gy(parabolaF(a + ((b - a) * j) / 8)));
      c.lineTo(gx(b), top);
      c.fill();
      if (i < show) {
        c.fillStyle = GREEN;
        c.globalAlpha = 0.3;
        c.fillRect(gx(a), top, gx(b) - gx(a), base - top);
        c.globalAlpha = 1;
        c.strokeStyle = GREEN;
        c.lineWidth = 1;
        c.strokeRect(gx(a), top, gx(b) - gx(a), base - top);
      }
      c.globalAlpha = 1;
    }
    line(view, gx(0), base, w - 10, base, C.dim);
    for (let v = 0; v <= END; v++) text(view, `${v}`, gx(v), base + 17);
    curve(view, Array.from({ length: 61 }, (_, i): P => [gx(i / 10), gy(parabolaF(i / 10))]), C.white);
    caption(view, `сумма ${ru(leftSum(p.N), 2)} из 18`);
  },

  judge(p, task) {
    return p.N === task.target
      ? { ok: true, message: `Верно: хватает ${p.N}.` }
      : { ok: false, message: p.N < task.target ? 'Ошибка ещё слишком большая.' : 'Условие выполнено, но можно меньше.' };
  },
};

/** Среднеквадратичное отличие суммы первых N нечётных гармоник от прямоугольной волны ±1. */
export const fourierError = (N: number) => {
  let kept = 0;
  for (let i = 0; i < N; i++) kept += 1 / (2 * i + 1) ** 2;
  return Math.sqrt(Math.max(0, 1 - (8 / Math.PI ** 2) * kept));
};

export const fourier: Scene = {
  section: 'Анализ',
  nav: 'Ряды Фурье',
  title: 'Круги на кругах рисуют прямоугольник',
  subtitle: 'Любую повторяющуюся волну можно собрать из простых синусоид. Каждый круг — одна синусоида.',
  params: [{ key: 'N', label: 'Число кругов', unit: '', color: BLUE, min: 1, max: 15, step: 1, value: 4 }],
  legend: [[BLUE, 'круги-гармоники'], [YELLOW, 'нарисованная волна'], [C.dim, 'прямоугольная волна']],

  makeTask() {
    const limit = pick([0.3, 0.25, 0.2, 0.15]);
    let N = 1;
    while (fourierError(N) >= limit) N++;
    return {
      text: `Собери прямоугольную волну: найди наименьшее число кругов, при котором среднее отклонение меньше ${ru(limit, 2)}.`,
      fixed: {},
      target: N,
      hint: `\\text{каждый следующий круг меньше: } 1,\\ \\tfrac13,\\ \\tfrac15,\\ \\dots`,
    };
  },

  formulas(p, task) {
    const law = `y=\\dfrac{4}{\\pi}\\left(\\sin t+\\dfrac{\\sin 3t}{3}+\\dfrac{\\sin 5t}{5}+\\dots\\right)`;
    if (task) return [law];
    return [law, `\\text{кругов: }${blue(p.N)},\\quad \\text{отклонение }${yellow(n(fourierError(p.N), 3))}`];
  },

  duration: () => 12,

  draw(view, p, t) {
    const { w, h } = view;
    const unit = Math.min(w * 0.13, h * 0.2);
    const time = t * 1.6 + Math.PI / 2; // в этой фазе плечи кругов не выстраиваются в длинную линию
    const y = h * 0.45;
    let tip: P = [unit * 1.7 + 10, y];
    for (let i = 0; i < p.N; i++) {
      const k = 2 * i + 1;
      const radius = (4 / Math.PI / k) * unit;
      const next: P = [tip[0] + radius * Math.cos(k * time), tip[1] - radius * Math.sin(k * time)];
      view.ctx.globalAlpha = 0.5;
      ring(view, tip, radius, BLUE, 1);
      view.ctx.globalAlpha = 1;
      line(view, ...tip, ...next, C.white, 1.5);
      tip = next;
    }
    const start = unit * 3.4 + 20;
    const value = (at: number) => {
      let s = 0;
      for (let i = 0; i < p.N; i++) s += Math.sin((2 * i + 1) * at) / (2 * i + 1);
      return (4 / Math.PI) * s;
    };
    const wave: P[] = [];
    const ideal: P[] = [];
    for (let x = start; x <= w; x += 2) {
      const at = time - (x - start) / unit;
      wave.push([x, y - value(at) * unit]);
      ideal.push([x, y - Math.sign(Math.sin(at)) * unit]);
    }
    curve(view, ideal, C.dim, 1);
    curve(view, wave, YELLOW);
    line(view, ...tip, start, tip[1], C.dim, 1, [3, 4]);
    dot(view, tip, 4, YELLOW);
    vector(view, [start, y + unit * 1.8], [start + 60, y + unit * 1.8], C.dim);
    caption(view, `кругов: ${p.N} · отклонение ${ru(fourierError(p.N), 3)}`);
  },

  judge(p, task) {
    return p.N === task.target
      ? { ok: true, message: `Верно: хватает ${p.N}.` }
      : { ok: false, message: p.N < task.target ? 'Волна ещё слишком неровная.' : 'Можно обойтись меньшим числом кругов.' };
  },
};
