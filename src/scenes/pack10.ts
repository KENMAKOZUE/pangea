// Десятая пачка: математика и изобретения Леонардо. Преобразования графика, среднее и медиана, формула Байеса, матрицы,
// комплексные числа, предел последовательности, Мандельброт, формула Эйлера, коммивояжёр, цепная линия, гироскоп,
// маятниковые часы, дифференциал, катки.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, blue, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, split, stage, type Rect } from './kit.ts';
import { slab } from './pack2.ts';

const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const fullBox = (view: { w: number; h: number }): Rect => ({ x: 12, y: 28, w: view.w - 24, h: view.h - 68 });
const rad = (d: number) => (d * Math.PI) / 180;
const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;

// ——— Преобразования графика ———

const absf = (x: number, a: number, c: number, d: number) => a * Math.abs(x - c) + d;

export const transform: Scene = {
  alive: false,
  section: 'Анализ',
  nav: 'Преобразования графиков',
  title: 'Сдвиг и растяжение графика',
  subtitle: 'График y = a·|x − c| + d получается из y = |x| тремя действиями: сдвиг вправо на c, растяжение в a раз по вертикали и сдвиг вверх на d. Знак a переворачивает «галочку».',
  params: [
    { key: 'a', label: 'Растяжение a', unit: '', color: RED, min: -3, max: 3, step: 0.5, value: 1 },
    { key: 'c', label: 'Сдвиг вправо c', unit: '', color: BLUE, min: -4, max: 4, step: 1, value: 0 },
    { key: 'd', label: 'Сдвиг вверх d', unit: '', color: GREEN, min: -4, max: 4, step: 1, value: 0 },
  ],
  legend: [[BLUE, 'исходный график y = |x|'], [YELLOW, 'преобразованный график']],

  makeTask() {
    const a = pick([-2, -1, 0.5, 1.5, 2]);
    const c = pick([-3, -2, 1, 2, 3]);
    const d = pick([-3, -1, 1, 2, 3]);
    return { text: `Вершина графика находится в точке (${c}; ${d}), а при x = ${c + 2} значение равно ${ru(absf(c + 2, a, c, d), 1)}. Подбери растяжение a.`, fixed: { c, d }, target: a, hint: `a=\\dfrac{y-d}{|x-c|}` };
  },

  formulas(p, task) {
    const law = `y=a\\,|x-c|+d`;
    if (task) return [law];
    return [law, `y=${red(n(p.a, 1))}\\,|x-(${blue(n(p.c, 0))})|+(${green(n(p.d, 0))})`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const at = plot(view, fullBox(view), [{ color: BLUE, value: (x) => Math.abs(x), width: 1.8 }, { color: YELLOW, value: (x) => absf(x, p.a, p.c, p.d), width: 3 }], { xmin: -6, xmax: 6, ymin: -8, ymax: 8, x: 'x', y: 'y' });
    mark(view, at(p.c, p.d), YELLOW);
    hint(view, 'Вершина — точка (c; d); a задаёт крутизну и направление');
    finish(view, task ? 'Подбери растяжение a' : `Вершина в точке (${p.c}; ${p.d})`);
  },

  judge(p, task) {
    const ok = same(p.a, task.target);
    return judged(ok, `Верно: a = ${ru(task.target, 1)}.`, p.a > task.target ? 'Растяжение слишком велико.' : 'Растяжение слишком мало.');
  },
};

// ——— Среднее и медиана ———

const BASE = [10, 12, 12, 13, 14, 15, 16, 18];
const stat = (x: number) => {
  const v = [...BASE, x].sort((a, b) => a - b);
  return { mean: v.reduce((s, q) => s + q, 0) / v.length, median: v[4], v };
};

export const centre: Scene = {
  alive: false,
  section: 'Вероятность',
  nav: 'Среднее и медиана',
  title: 'Выброс тянет среднее',
  subtitle: 'Среднее значение чувствительно к одному необычному числу, а медиана — серединное значение — почти не меняется. Поэтому для зарплат и цен часто используют медиану.',
  params: [{ key: 'x', label: 'Девятое число (выброс)', unit: '', color: RED, min: 0, max: 120, step: 5, value: 15 }],
  legend: [[YELLOW, 'среднее'], [GREEN, 'медиана']],

  makeTask() {
    const k = pick([15, 20, 25]);
    return { text: `Восемь чисел: 10, 12, 12, 13, 14, 15, 16, 18. Подбери девятое число так, чтобы среднее всех девяти стало равно ${k}.`, fixed: {}, target: 9 * k - 110, hint: `\\bar x=\\dfrac{110+x}{9}` };
  },

  formulas(p, task) {
    const law = `\\bar x=\\dfrac{\\sum x_i}{n}`;
    if (task) return [law];
    const s = stat(p.x);
    return [law, `\\bar x=\\dfrac{110+${red(n(p.x, 0))}}{9}=${yellow(n(s.mean, 2))},\\quad\\text{медиана}=${green(n(s.median, 0))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const s = stat(p.x);
    const x0 = 40;
    const x1 = view.w - 40;
    const y = view.h / 2;
    const X = (v: number) => x0 + (v / 125) * (x1 - x0);
    line(view, x0, y, x1, y, 'rgba(255,255,255,0.3)', 1.5);
    for (let v = 0; v <= 120; v += 20) text(view, `${v}`, X(v), y + 22, '#c9d2e8');
    const rows: Record<number, number> = {};
    s.v.forEach((v) => {
      const k = Math.round(v / 3);
      rows[k] = (rows[k] ?? 0) + 1;
      dot(view, [X(v), y - 14 - (rows[k] - 1) * 16], 7, v === p.x && !BASE.includes(v) ? RED : BLUE);
    });
    dot(view, [X(p.x), y - 14], 7.5, RED);
    line(view, X(s.mean), y - 70, X(s.mean), y + 6, YELLOW, 3);
    line(view, X(s.median), y - 70, X(s.median), y + 6, GREEN, 3, [4, 3]);
    text(view, `среднее ${ru(s.mean, 1)}`, X(s.mean), y - 78, YELLOW);
    text(view, `медиана ${ru(s.median, 0)}`, X(s.median), y + 48, GREEN);
    hint(view, 'Красная точка — выброс; среднее уезжает за ней, медиана почти нет');
    finish(view, task ? 'Подбери девятое число' : `Среднее ${ru(s.mean, 1)}, медиана ${ru(s.median, 0)}`);
  },

  judge(p, task) {
    const ok = p.x === task.target;
    return judged(ok, `Верно: ${task.target}.`, `Среднее сейчас ${ru(stat(p.x).mean, 2)}.`);
  },
};

// ——— Теорема Байеса ———

const SENS = 0.9;
const posterior = (prev: number, sp: number) => {
  const p = prev / 100;
  const s = sp / 100;
  return (p * SENS) / (p * SENS + (1 - p) * (1 - s));
};

export const bayes: Scene = {
  alive: false,
  section: 'Вероятность',
  nav: 'Теорема Байеса',
  title: 'Положительный тест и болезнь',
  subtitle: 'Если болезнь редкая, то даже хороший тест чаще ошибается, чем попадает: среди положительных результатов много ложных. Теорема Байеса считает, как часто положительный тест действительно значит болезнь.',
  params: [
    { key: 'prev', label: 'Доля больных', unit: '%', color: RED, min: 1, max: 20, step: 1, value: 5 },
    { key: 'sp', label: 'Точность отрицательного (специфичность)', unit: '%', color: BLUE, min: 80, max: 99, step: 1, value: 90 },
  ],
  legend: [[RED, 'больные'], [BLUE, 'здоровые']],

  makeTask() {
    const prev = pick([5, 10]);
    const thr = pick([0.5, 0.7, 0.8]);
    let best = 80;
    while (best < 99 && posterior(prev, best) < thr) best++;
    return { text: `Среди людей ${prev} % больны, тест выявляет 90 % больных. Подбери наименьшую специфичность (целое число процентов), при которой положительный тест означает болезнь с вероятностью не ниже ${ru(thr * 100, 0)} %.`, fixed: { prev }, target: best * 1000 + Math.round(thr * 100), hint: `P(B|+)=\\dfrac{P(+|B)\\,P(B)}{P(+)}` };
  },

  formulas(p, task) {
    const law = `P(B\\mid+)=\\dfrac{P(+\\mid B)\\,P(B)}{P(+\\mid B)\\,P(B)+P(+\\mid\\bar B)\\,P(\\bar B)}`;
    if (task) return [law];
    return [law, `P(B\\mid+)=${yellow(n(posterior(p.prev, p.sp) * 100, 1))}\\,\\%`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#2a1218', '#0c0608', '#ff6b6b');
    const N = 1000;
    const sick = Math.round((p.prev / 100) * N);
    const tp = sick * SENS;
    const fp = (N - sick) * (1 - p.sp / 100);
    const cols = 40;
    const s = Math.min((view.w - 80) / cols, (view.h - 200) / 25, 14);
    const x0 = (view.w - cols * s) / 2;
    for (let i = 0; i < N; i++) {
      const isSick = i < sick;
      const pos = isSick ? i < tp : i - sick < fp;
      dot(view, [x0 + (i % cols) * s + s / 2, 54 + Math.floor(i / cols) * s + s / 2], s * 0.36, isSick ? RED : BLUE, pos ? 1 : 0.22);
    }
    const post = posterior(p.prev, p.sp);
    text(view, `положительных: ${ru(tp + fp, 0)}, из них больных ${ru(tp, 0)}`, view.w / 2, 54 + 25 * s + 24, '#fff');
    text(view, view.w < 400 ? `больны среди положительных: ${ru(post * 100, 0)} %` : `вероятность болезни при положительном тесте ${ru(post * 100, 0)} %`, view.w / 2, 54 + 25 * s + 48, post >= 0.5 ? GREEN : YELLOW);
    hint(view, 'Яркие точки — положительные результаты, тусклые — отрицательные');
    finish(view, task ? 'Подбери специфичность' : `Доля больных среди положительных ${ru(post * 100, 0)} %`);
  },

  judge(p, task) {
    const thr = Math.round(task.target % 1000) / 100;
    const ok = posterior(p.prev, p.sp) >= thr && (p.sp <= 80 || posterior(p.prev, p.sp - 1) < thr);
    return judged(ok, `Верно: ${p.sp} %.`, posterior(p.prev, p.sp) < thr ? 'Тест слишком неточен: среди положительных много здоровых.' : 'Можно меньше: подбери наименьшее значение.');
  },
};

// ——— Матрицы ———

export const matrix: Scene = {
  alive: false,
  section: 'Анализ',
  nav: 'Матрицы-преобразования',
  title: 'Что делает матрица 2 × 2',
  subtitle: 'Матрица переводит каждую точку плоскости в новую. Единичный квадрат превращается в параллелограмм, а его площадь равна определителю: он показывает, во сколько раз матрица растягивает площади.',
  params: [
    { key: 'a', label: 'a', unit: '', color: RED, min: -2, max: 2, step: 0.5, value: 1 },
    { key: 'b', label: 'b', unit: '', color: BLUE, min: -2, max: 2, step: 0.5, value: 0 },
    { key: 'c', label: 'c', unit: '', color: GREEN, min: -2, max: 2, step: 0.5, value: 0 },
    { key: 'd', label: 'd', unit: '', color: YELLOW, min: -2, max: 2, step: 0.5, value: 1 },
  ],
  legend: [[BLUE, 'единичный квадрат'], [YELLOW, 'образ квадрата']],

  makeTask() {
    const a = pick([1, 2]);
    const b = pick([0, 1]);
    const c = pick([0, 1]);
    const d0 = pick([-1, 0.5, 1, 1.5, 2]);
    return { text: `У матрицы a = ${a}, b = ${b}, c = ${c}. Подбери d так, чтобы единичный квадрат превратился в параллелограмм площадью ${ru(Math.abs(a * d0 - b * c), 2)}, при этом определитель ${a * d0 - b * c < 0 ? 'отрицателен' : 'положителен'}.`, fixed: { a, b, c }, target: d0, hint: `S=|ad-bc|` };
  },

  formulas(p, task) {
    const law = `\\det\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}=ad-bc`;
    if (task) return [law];
    return [law, `ad-bc=${yellow(n(p.a * p.d - p.b * p.c, 2))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const k = Math.min(view.w / 9, (view.h - 90) / 7, 52);
    const cx = view.w / 2;
    const cy = view.h / 2 + 8;
    const P = (x: number, y: number): P => [cx + x * k, cy - y * k];
    for (let i = -4; i <= 4; i++) {
      line(view, ...P(i, -3), ...P(i, 3), 'rgba(255,255,255,0.08)', 1);
      line(view, ...P(-4, i * 0.75), ...P(4, i * 0.75), 'rgba(255,255,255,0.08)', 1);
    }
    line(view, ...P(-4, 0), ...P(4, 0), 'rgba(255,255,255,0.3)', 1);
    line(view, ...P(0, -3), ...P(0, 3), 'rgba(255,255,255,0.3)', 1);
    const sq: P[] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => P(x, y));
    stroke(view, [...sq, sq[0]], BLUE, 2);
    const im: P[] = [[0, 0], [p.a, p.c], [p.a + p.b, p.c + p.d], [p.b, p.d]].map(([x, y]) => P(x, y));
    view.ctx.fillStyle = 'rgba(255,224,102,0.22)';
    view.ctx.beginPath();
    im.forEach((q, i) => (i ? view.ctx.lineTo(q[0], q[1]) : view.ctx.moveTo(q[0], q[1])));
    view.ctx.closePath();
    view.ctx.fill();
    stroke(view, [...im, im[0]], YELLOW, 3);
    vector(view, P(0, 0), P(p.a, p.c), RED, '');
    vector(view, P(0, 0), P(p.b, p.d), GREEN, '');
    const det = p.a * p.d - p.b * p.c;
    text(view, `определитель ${ru(det, 2)}`, view.w / 2, view.h - 62, det < 0 ? RED : YELLOW);
    hint(view, 'Красная стрелка — куда уходит (1; 0), зелёная — куда уходит (0; 1)');
    finish(view, task ? 'Подбери элемент d' : `Площадь образа ${ru(Math.abs(det), 2)}`);
  },

  judge(p, task) {
    const ok = same(p.d, task.target);
    return judged(ok, `Верно: d = ${ru(task.target, 1)}.`, `Сейчас определитель ${ru(p.a * p.d - p.b * p.c, 2)}.`);
  },
};

// ——— Комплексные числа ———

export const complex: Scene = {
  alive: false,
  section: 'Числа',
  nav: 'Комплексные числа',
  title: 'Умножение — это поворот',
  subtitle: 'Комплексное число на плоскости задаётся длиной и углом. При умножении длины перемножаются, а углы складываются, поэтому умножение на z поворачивает и растягивает всю плоскость.',
  params: [
    { key: 'r', label: 'Модуль z', unit: '', color: RED, min: 0.5, max: 2, step: 0.5, value: 1 },
    { key: 'th', label: 'Аргумент z', unit: '°', color: BLUE, min: 0, max: 330, step: 30, value: 90 },
  ],
  legend: [[BLUE, 'точка w = 2 + i'], [YELLOW, 'произведение z·w']],

  makeTask() {
    const r = pick([0.5, 1, 1.5, 2]);
    const th = pick([30, 60, 90, 120, 180, 270]);
    const re = r * (2 * Math.cos(rad(th)) - Math.sin(rad(th)));
    const im = r * (2 * Math.sin(rad(th)) + Math.cos(rad(th)));
    return { text: `Точка w = 2 + i умножена на z, и получилась точка (${ru(re, 2)}; ${ru(im, 2)}). Известно, что модуль z равен ${ru(r, 1)}. Подбери аргумент z.`, fixed: { r }, target: th, hint: `\\arg(zw)=\\arg z+\\arg w` };
  },

  formulas(p, task) {
    const law = `|zw|=|z|\\,|w|,\\qquad\\arg(zw)=\\arg z+\\arg w`;
    if (task) return [law];
    const re = p.r * (2 * Math.cos(rad(p.th)) - Math.sin(rad(p.th)));
    const im = p.r * (2 * Math.sin(rad(p.th)) + Math.cos(rad(p.th)));
    return [law, `zw=${yellow(n(re, 2))}+${yellow(n(im, 2))}\\,i`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const k = Math.min(view.w / 11, (view.h - 90) / 9, 46);
    const cx = view.w / 2;
    const cy = view.h / 2 + 6;
    const P = (x: number, y: number): P => [cx + x * k, cy - y * k];
    line(view, ...P(-5, 0), ...P(5, 0), 'rgba(255,255,255,0.3)', 1);
    line(view, ...P(0, -4), ...P(0, 4), 'rgba(255,255,255,0.3)', 1);
    for (const r of [1, 2, 3]) ring(view, P(0, 0), r * k, 'rgba(255,255,255,0.1)', 1);
    const re = p.r * (2 * Math.cos(rad(p.th)) - Math.sin(rad(p.th)));
    const im = p.r * (2 * Math.sin(rad(p.th)) + Math.cos(rad(p.th)));
    vector(view, P(0, 0), P(2, 1), BLUE, '');
    vector(view, P(0, 0), P(re, im), YELLOW, '');
    dot(view, P(p.r * Math.cos(rad(p.th)), p.r * Math.sin(rad(p.th))), 5, RED);
    if (Math.hypot(re - 2, im - 1) * k < 30) text(view, 'w = zw', P(2, 1)[0] + 14, P(2, 1)[1] - 8, YELLOW, 'left');
    else {
      text(view, 'w', P(2, 1)[0] + 12, P(2, 1)[1] - 6, BLUE);
      text(view, 'zw', P(re, im)[0] + 14, P(re, im)[1] - 6, YELLOW);
    }
    text(view, `z = ${ru(p.r, 1)}·(cos ${p.th}° + i sin ${p.th}°)`, view.w / 2, view.h - 62, RED);
    hint(view, 'Красная точка — число z; жёлтая стрелка — результат умножения');
    finish(view, task ? 'Подбери аргумент z' : `zw = ${ru(re, 2)} + ${ru(im, 2)}i`);
  },

  judge(p, task) {
    const ok = p.th === task.target;
    return judged(ok, `Верно: ${task.target}°.`, 'Произведение получилось в другой точке.');
  },
};

// ——— Предел последовательности ———

export const limit: Scene = {
  alive: false,
  section: 'Анализ',
  nav: 'Предел последовательности',
  title: 'Определение предела: ε и N',
  subtitle: 'Последовательность aₙ = 2 + 1/n стремится к 2. Это значит, что для любой полоски вокруг 2 шириной ε найдётся номер N, после которого все члены лежат внутри полоски.',
  params: [
    { key: 'eps', label: 'Полуширина полоски ε', unit: '', color: RED, min: 0.05, max: 1, step: 0.05, value: 0.25 },
    { key: 'N', label: 'Номер N', unit: '', color: YELLOW, min: 1, max: 30, step: 1, value: 8 },
  ],
  legend: [[BLUE, 'члены aₙ'], [GREEN, 'полоска ε']],

  makeTask() {
    const eps = pick([0.5, 0.25, 0.2, 0.1, 0.05]);
    return { text: `Подбери наименьший номер N, после которого все члены последовательности aₙ = 2 + 1/n попадают в полоску вокруг 2 с полушириной ε = ${ru(eps, 2)}.`, fixed: { eps }, target: Math.round(1 / eps), hint: `\\dfrac{1}{n}<\\varepsilon\\;\\Rightarrow\\;n>\\dfrac{1}{\\varepsilon}` };
  },

  formulas(p, task) {
    const law = `|a_n-2|<\\varepsilon\\quad\\text{при всех }n>N`;
    if (task) return [law];
    return [law, `N\\ge\\dfrac{1}{\\varepsilon}=${yellow(n(1 / p.eps, 1))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const box = fullBox(view);
    const at = plot(view, box, [], { xmin: 0, xmax: 32, ymin: 1.6, ymax: 3.1, x: 'n', y: 'aₙ' });
    const a = at(0, 2 + p.eps);
    const b = at(32, 2 - p.eps);
    slab(view, a[0], a[1], b[0] - a[0], b[1] - a[1], 'rgba(108,255,154,0.16)', 0);
    line(view, ...at(0, 2), ...at(32, 2), GREEN, 1.5, [5, 4]);
    line(view, ...at(p.N + 0.5, 1.6), ...at(p.N + 0.5, 3.1), YELLOW, 1.5, [5, 4]);
    for (let i = 1; i <= 31; i++) dot(view, at(i, 2 + 1 / i), 4, i > p.N ? (1 / i < p.eps ? GREEN : RED) : BLUE);
    const bad = Math.floor(1 / p.eps);
    text(view, p.N >= bad ? 'все члены правее N внутри полоски' : 'правее N есть члены вне полоски', view.w / 2, view.h - 62, p.N >= bad ? GREEN : RED);
    hint(view, 'Красные точки правее жёлтой линии мешают: они вне полоски');
    finish(view, task ? 'Подбери номер N' : `Нужно N ≥ ${ru(1 / p.eps, 1)}`);
  },

  judge(p, task) {
    const ok = p.N === task.target;
    return judged(ok, `Верно: N = ${task.target}.`, p.N < task.target ? 'Справа от N ещё есть члены вне полоски.' : 'Можно меньше: подбери наименьший номер.');
  },
};

// ——— Множество Мандельброта ———

const escape = (cre: number, cim: number, max = 60) => {
  let x = 0;
  let y = 0;
  for (let i = 0; i < max; i++) {
    const nx = x * x - y * y + cre;
    y = 2 * x * y + cim;
    x = nx;
    if (x * x + y * y > 4) return i + 1;
  }
  return 0;
};
const mbKey = (c: number) => escape(c, 0);

export const mandelbrot: Scene = {
  alive: false,
  section: 'Фигуры',
  nav: 'Множество Мандельброта',
  title: 'Бесконечная граница',
  subtitle: 'Точка c принадлежит множеству, если последовательность z → z² + c, начатая с нуля, остаётся ограниченной. Чем дальше от множества точка, тем быстрее последовательность убегает.',
  params: [
    { key: 're', label: 'Вещественная часть c', unit: '', color: RED, min: -2, max: 0.5, step: 0.05, value: -0.75 },
    { key: 'im', label: 'Мнимая часть c', unit: '', color: BLUE, min: -1.2, max: 1.2, step: 0.1, value: 0.1 },
  ],
  legend: [[YELLOW, 'выбранная точка c']],

  makeTask() {
    const c0 = pick([0.3, 0.4, 0.5, -1.5, -1.8, -2]);
    const k = mbKey(c0);
    return { text: k ? `Мнимая часть c равна 0. Подбери вещественную часть, при которой последовательность впервые выходит за круг радиуса 2 ровно на шаге ${k}.` : 'Мнимая часть c равна 0. Подбери вещественную часть, при которой последовательность никогда не выходит за круг радиуса 2 (точка принадлежит множеству) и c меньше −1,4.', fixed: { im: 0 }, target: k, hint: `z_{n+1}=z_n^2+c,\\;z_0=0` };
  },

  formulas(p, task) {
    const law = `z_{n+1}=z_n^2+c,\\qquad z_0=0`;
    if (task) return [law];
    const k = escape(p.re, p.im);
    return [law, k ? `|z|>2\\;\\text{на шаге }${yellow(n(k, 0))}` : `|z|\\le2\\;\\text{на всех шагах}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const box = fullBox(view);
    const cw = 6;
    const nx = Math.floor(box.w / cw);
    const ny = Math.floor(box.h / cw);
    const X = (i: number) => -2.2 + (i / nx) * 3;
    const Y = (j: number) => 1.3 - (j / ny) * 2.6;
    const asp = (box.w / box.h) / (3 / 2.6);
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        const k = escape(X(i), Y(j) / (asp > 1 ? 1 : 1), 30);
        view.ctx.fillStyle = k === 0 ? '#0a0f26' : `hsl(${230 + k * 9},70%,${18 + Math.min(k, 12) * 3}%)`;
        view.ctx.fillRect(box.x + i * cw, box.y + j * cw, cw, cw);
      }
    }
    const px = box.x + ((p.re + 2.2) / 3) * nx * cw;
    const py = box.y + ((1.3 - p.im) / 2.6) * ny * cw;
    dot(view, [px, py], 6, YELLOW);
    ring(view, [px, py], 10, '#fff', 1.5);
    const k = escape(p.re, p.im);
    if (task) text(view, k ? `убегает на шаге ${k}` : 'остаётся внутри: точка принадлежит множеству', view.w / 2, box.y + box.h + 18, k ? RED : GREEN);
    hint(view, 'Тёмная область — множество Мандельброта');
    finish(view, task ? 'Подбери вещественную часть' : k ? `Убегает за ${k} шагов` : 'Внутри множества');
  },

  judge(p, task) {
    const k = escape(p.re, 0);
    const ok = task.target ? k === task.target : k === 0 && p.re < -1.4;
    return judged(ok, 'Верно: условие выполнено.', k ? `Эта точка убегает на шаге ${k}.` : 'Эта точка остаётся внутри.');
  },
};

// ——— Формула Эйлера для многогранников ———

export const euler: Scene = {
  alive: false,
  section: 'Фигуры',
  nav: 'Формула Эйлера',
  title: 'Вершины, рёбра и грани',
  subtitle: 'У любого выпуклого многогранника V − E + F = 2. Срезая угол куба, мы добавляем две вершины, три ребра и одну грань, и сумма остаётся прежней.',
  params: [{ key: 'k', label: 'Срезано углов у куба', unit: '', color: YELLOW, min: 0, max: 8, step: 1, value: 0 }],
  legend: [[YELLOW, 'срезанный угол']],

  makeTask() {
    const F = pick([8, 10, 12, 14]);
    return { text: `Сколько углов куба надо срезать (каждый срез плоскостью около одного угла), чтобы у многогранника стало ровно ${F} граней?`, fixed: {}, target: F - 6, hint: `F=6+k` };
  },

  formulas(p, task) {
    const law = `V-E+F=2`;
    if (task) return [law];
    const V = 8 + 2 * p.k;
    const E = 12 + 3 * p.k;
    const F = 6 + p.k;
    return [law, `${blue(n(V, 0))}-${red(n(E, 0))}+${green(n(F, 0))}=${yellow(n(V - E + F, 0))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const s = Math.min(view.w * 0.28, view.h * 0.3, 110);
    const cx = view.w / 2 - s * 0.2;
    const cy = view.h / 2 + 20;
    const o = s * 0.45;
    const F: P[] = [[cx - s / 2, cy + s / 2], [cx + s / 2, cy + s / 2], [cx + s / 2, cy - s / 2], [cx - s / 2, cy - s / 2]];
    const B = F.map((q): P => [q[0] + o, q[1] - o]);
    const edges: [P, P][] = [[F[0], F[1]], [F[1], F[2]], [F[2], F[3]], [F[3], F[0]], [B[0], B[1]], [B[1], B[2]], [B[2], B[3]], [B[3], B[0]], [F[0], B[0]], [F[1], B[1]], [F[2], B[2]], [F[3], B[3]]];
    for (const [a, b] of edges) line(view, a[0], a[1], b[0], b[1], 'rgba(255,255,255,0.65)', 2);
    const verts = [...F, ...B];
    verts.forEach((q, i) => {
      dot(view, q, 4, '#fff');
      if (i < p.k) {
        const tri = [[q[0] - 10, q[1]], [q[0], q[1] - 10], [q[0] + 10, q[1] + 10]] as P[];
        stroke(view, [...tri, tri[0]], YELLOW, 2.5);
      }
    });
    const V = 8 + 2 * p.k;
    const E = 12 + 3 * p.k;
    const Fc = 6 + p.k;
    text(view, `V = ${V}, E = ${E}, F = ${Fc}`, view.w / 2, view.h - 84, '#fff');
    text(view, `V − E + F = ${V - E + Fc}`, view.w / 2, view.h - 62, YELLOW);
    hint(view, 'Каждый срез убирает угол и добавляет треугольную грань');
    finish(view, task ? 'Подбери число срезов' : `Граней ${Fc}`);
  },

  judge(p, task) {
    const ok = p.k === task.target;
    return judged(ok, `Верно: срезов ${task.target}.`, `Сейчас граней ${6 + p.k}.`);
  },
};

// ——— Задача коммивояжёра ———

const CITY: P[] = Array.from({ length: 7 }, (_, i): P => [0.1 + hash(i + 40) * 0.8, 0.1 + hash(i + 70) * 0.8]);
const D = (a: number, b: number) => Math.hypot(CITY[a][0] - CITY[b][0], CITY[a][1] - CITY[b][1]) * 10;
const tourLen = (t: number[]) => t.reduce((s, c, i) => s + D(c, t[(i + 1) % t.length]), 0);
const greedy = (start: number) => {
  const t = [start];
  while (t.length < CITY.length) {
    let best = -1;
    for (let c = 0; c < CITY.length; c++) if (!t.includes(c) && (best < 0 || D(t[t.length - 1], c) < D(t[t.length - 1], best))) best = c;
    t.push(best);
  }
  return t;
};
const perms = (a: number[]): number[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
const OPT = (() => {
  let best: number[] = [];
  let bl = Infinity;
  for (const pr of perms([1, 2, 3, 4, 5, 6])) {
    const t = [0, ...pr];
    const l = tourLen(t);
    if (l < bl) {
      bl = l;
      best = t;
    }
  }
  return best;
})();
const GREEDY_MIN = Math.min(...CITY.map((_, i) => tourLen(greedy(i))));

export const tsp: Scene = {
  alive: false,
  section: 'Графы',
  nav: 'Задача коммивояжёра',
  title: 'Кратчайший обход городов',
  subtitle: 'Нужно побывать во всех городах по разу и вернуться в начало, пройдя как можно меньше. Точное решение требует перебора, а простое правило «иди в ближайший непосещённый город» работает быстро, но не всегда оптимально.',
  params: [
    { key: 'start', label: 'Стартовый город (номер)', unit: '', color: YELLOW, min: 0, max: 6, step: 1, value: 0 },
    { key: 'opt', label: 'Метод (0 ближайший сосед, 1 точный перебор)', unit: '', color: BLUE, min: 0, max: 1, step: 1, value: 0 },
  ],
  legend: [[YELLOW, 'маршрут'], [RED, 'стартовый город']],

  makeTask() {
    return { text: 'Подбери стартовый город, с которого правило «ближайший непосещённый» даёт наименьший по длине замкнутый маршрут (метод — ближайший сосед).', fixed: { opt: 0 }, target: GREEDY_MIN, hint: `L=\\sum d(c_i,c_{i+1})` };
  },

  formulas(p, task) {
    const law = `L=\\sum_i d(c_i,\\,c_{i+1})`;
    if (task) return [law];
    const t = p.opt > 0.5 ? OPT : greedy(p.start);
    return [law, `L=${yellow(n(tourLen(t), 2))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const box = fullBox(view);
    const X = (c: number): P => [box.x + 20 + CITY[c][0] * (box.w - 40), box.y + 20 + CITY[c][1] * (box.h - 40)];
    const t = p.opt > 0.5 ? OPT : greedy(p.start);
    for (let i = 0; i < t.length; i++) {
      const a = X(t[i]);
      const b = X(t[(i + 1) % t.length]);
      line(view, a[0], a[1], b[0], b[1], YELLOW, 2.5);
    }
    CITY.forEach((_, c) => {
      dot(view, X(c), 9, c === (p.opt > 0.5 ? 0 : p.start) ? RED : '#c9d2e8');
      text(view, `${c}`, X(c)[0], X(c)[1] + 4, '#0a0f26');
    });
    if (task) text(view, `длина ${ru(tourLen(t), 2)}`, view.w / 2, box.y + box.h + 18, YELLOW);
    hint(view, 'Нужно пройти по всем городам и вернуться в начало');
    finish(view, task ? 'Подбери стартовый город' : `Маршрут длиной ${ru(tourLen(t), 2)}`);
  },

  judge(p, task) {
    const L = tourLen(greedy(p.start));
    const ok = same(L, task.target);
    return judged(ok, 'Верно: из этого города маршрут самый короткий.', `Маршрут из этого города длиной ${ru(L, 2)}, есть короче.`);
  },
};

// ——— Цепная линия ———

const sag = (a: number) => a * (Math.cosh(2 / a) - 1);

export const catenary: Scene = {
  alive: false,
  section: 'Леонардо',
  nav: 'Арка и цепная линия',
  title: 'Как провисает цепь',
  subtitle: 'Цепь, подвешенная за концы, провисает по линии y = a·ch(x/a), а не по параболе. Если перевернуть её вверх ногами, получится идеальная арка, в которой нет изгибающих напряжений.',
  params: [{ key: 'a', label: 'Параметр цепи a', unit: 'м', color: YELLOW, min: 0.5, max: 3, step: 0.5, value: 1.5 }],
  legend: [[YELLOW, 'цепная линия'], [BLUE, 'арка']],

  makeTask() {
    const a = pick([1, 1.5, 2, 2.5]);
    return { text: `Цепь подвешена в точках на расстоянии 4 м друг от друга и провисает на ${ru(sag(a), 2)} м. Найди параметр a.`, fixed: {}, target: a, hint: `s=a\\left(\\operatorname{ch}\\dfrac{2}{a}-1\\right)` };
  },

  formulas(p, task) {
    const law = `y=a\\,\\operatorname{ch}\\dfrac{x}{a},\\qquad s=a\\left(\\operatorname{ch}\\dfrac{L}{a}-1\\right)`;
    if (task) return [law];
    return [law, `s=${yellow(n(sag(p.a), 2))}\\,\\text{м}\\quad(L=2\\,\\text{м})`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const k = Math.min((view.w - 100) / 4, (view.h - 150) / (sag(p.a) + 3.6), 90);
    const cx = view.w / 2;
    const top = 70;
    const pts: P[] = [];
    const arch: P[] = [];
    const s = sag(p.a);
    for (let i = 0; i <= 40; i++) {
      const x = -2 + (i / 40) * 4;
      const y = p.a * (Math.cosh(x / p.a) - 1);
      pts.push([cx + x * k, top + y * k]);
      arch.push([cx + x * k, top + (s - y) * k + 20 + 3.6 * k]);
    }
    stroke(view, pts, YELLOW, 3);
    stroke(view, arch, BLUE, 3);
    dot(view, pts[0], 5, '#fff');
    dot(view, pts[40], 5, '#fff');
    line(view, cx + 2.2 * k, top, cx + 2.2 * k, top + s * k, '#fff', 1.5);
    text(view, `${ru(s, 2)} м`, cx + 2.2 * k + 8, top + (s * k) / 2, '#fff', 'left');
    hint(view, 'Перевёрнутая цепь — устойчивая арка');
    finish(view, task ? 'Подбери параметр a' : `Провисание ${ru(s, 2)} м`);
  },

  judge(p, task) {
    const ok = same(p.a, task.target);
    return judged(ok, `Верно: a = ${ru(task.target, 1)} м.`, p.a > task.target ? 'Провисание меньше нужного: цепь слишком натянута.' : 'Провисание больше нужного.');
  },
};

// ——— Гироскоп ———

const prec = (omega: number, r: number) => (0.5 * 9.81 * r) / (0.002 * omega);

export const gyro: Scene = {
  alive: false,
  section: 'Леонардо',
  nav: 'Гироскоп',
  title: 'Волчок не падает',
  subtitle: 'Быстро вращающийся волчок не опрокидывается под действием силы тяжести, а медленно описывает круг вокруг вертикали. Чем быстрее он вращается, тем медленнее прецессия.',
  params: [
    { key: 'w', label: 'Вращение диска', unit: 'рад/с', color: YELLOW, min: 20, max: 200, step: 10, value: 100 },
    { key: 'r', label: 'Расстояние до центра тяжести', unit: 'м', color: RED, min: 0.05, max: 0.2, step: 0.05, value: 0.1 },
  ],
  legend: [[YELLOW, 'ось волчка'], [RED, 'сила тяжести']],

  makeTask() {
    const w = pick([50, 70, 100, 140, 200]);
    return { text: `Диск массой 0,5 кг и моментом инерции 0,002 кг·м² закреплён на оси на расстоянии 0,1 м от опоры. Прецессия идёт со скоростью ${ru(prec(w, 0.1), 2)} рад/с. Какова скорость вращения диска?`, fixed: { r: 0.1 }, target: w, hint: `\\Omega=\\dfrac{m g r}{I\\,\\omega}` };
  },

  formulas(p, task) {
    const law = `\\Omega=\\dfrac{m\\,g\\,r}{I\\,\\omega}`;
    if (task) return [law];
    return [law, `\\Omega=\\dfrac{0{,}5\\cdot9{,}81\\cdot${red(n(p.r, 2))}}{0{,}002\\cdot${yellow(n(p.w, 0))}}=${green(n(prec(p.w, p.r), 2))}\\,\\text{рад/с}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const cx = view.w / 2;
    const cy = view.h / 2 + 60;
    const Om = prec(p.w, p.r);
    const ang = (t > 0 ? t : 0) * Om;
    const L = Math.min(view.h * 0.34, 120);
    const tip: P = [cx + Math.cos(ang) * L * 0.55, cy - L + Math.sin(ang) * L * 0.18];
    ring(view, [cx, cy - L], L * 0.55, 'rgba(255,255,255,0.12)', 1);
    line(view, cx, cy, tip[0], tip[1], YELLOW, 5);
    dot(view, [cx, cy], 7, '#fff');
    const spin = (t > 0 ? t : 0) * p.w * 0.1;
    for (let i = 0; i < 6; i++) {
      const a = spin + (i / 6) * TAU;
      dot(view, [tip[0] + Math.cos(a) * 22, tip[1] + Math.sin(a) * 8], 3, '#fff');
    }
    vector(view, tip, [tip[0], tip[1] + 50], RED, '');
    text(view, `прецессия ${ru(Om, 2)} рад/с`, view.w / 2, view.h - 62, YELLOW);
    hint(view, 'Нажми «Запустить»: ось медленно обходит вертикаль');
    finish(view, task ? 'Подбери скорость вращения' : `Ω = ${ru(Om, 2)} рад/с`);
  },

  judge(p, task) {
    const ok = p.w === task.target;
    return judged(ok, `Верно: ${task.target} рад/с.`, p.w > task.target ? 'Диск вращается слишком быстро: прецессия медленнее.' : 'Диск вращается слишком медленно: прецессия быстрее.');
  },
};

// ——— Часовой механизм ———

const period = (L: number) => TAU * Math.sqrt(L / 9.81);

export const clockwork: Scene = {
  alive: false,
  section: 'Леонардо',
  nav: 'Часовой механизм',
  title: 'Маятник и спусковое колесо',
  subtitle: 'В часах спусковое колесо пропускает по одному зубцу за каждое качание маятника. Период маятника зависит только от его длины, поэтому число зубцов и длина определяют, за какое время колесо сделает оборот.',
  params: [
    { key: 'L', label: 'Длина маятника', unit: 'м', color: YELLOW, min: 0.25, max: 1, step: 0.25, value: 1 },
    { key: 'z', label: 'Зубцов у колеса', unit: '', color: RED, min: 10, max: 60, step: 5, value: 30 },
  ],
  legend: [[YELLOW, 'маятник'], [RED, 'зубец колеса']],

  makeTask() {
    const L = pick([0.25, 0.5, 1]);
    const z = pick([20, 30, 40, 60]);
    return { text: `Маятник длиной ${ru(L, 2)} м. Спусковое колесо делает полный оборот за ${ru(z * period(L), 1)} с. Сколько у него зубцов?`, fixed: { L }, target: z, hint: `T=2\\pi\\sqrt{\\dfrac{L}{g}},\\;t=zT` };
  },

  formulas(p, task) {
    const law = `T=2\\pi\\sqrt{\\dfrac{L}{g}},\\qquad t_{\\text{оборота}}=z\\,T`;
    if (task) return [law];
    return [law, `T=${yellow(n(period(p.L), 2))}\\,\\text{с},\\;t=${green(n(p.z * period(p.L), 1))}\\,\\text{с}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const T = period(p.L);
    const now = t > 0 ? t : 0;
    const cx = view.w / 2 - 80;
    const top = 60;
    const len = Math.min(view.h - 150, 160) * (0.4 + p.L * 0.6);
    const th = 0.3 * Math.sin((now / T) * TAU);
    const bob: P = [cx + Math.sin(th) * len, top + Math.cos(th) * len];
    line(view, cx, top, bob[0], bob[1], '#c9d2e8', 2);
    dot(view, bob, 12, YELLOW);
    dot(view, [cx, top], 4, '#fff');
    const wx = view.w / 2 + 90;
    const wy = view.h / 2;
    const R = Math.min(70, view.h / 5);
    const tick = Math.floor(now / T);
    const rot = (tick / p.z) * TAU;
    ring(view, [wx, wy], R, '#c9d2e8', 2);
    for (let i = 0; i < p.z; i++) {
      const a = rot + (i / p.z) * TAU;
      line(view, wx + Math.cos(a) * R, wy + Math.sin(a) * R, wx + Math.cos(a) * (R + 9), wy + Math.sin(a) * (R + 9), i === 0 ? RED : '#c9d2e8', i === 0 ? 3 : 1.5);
    }
    text(view, `период ${ru(T, 2)} с, оборот колеса ${ru(p.z * T, 1)} с`, view.w / 2, view.h - 62, YELLOW);
    hint(view, 'Нажми «Запустить»: каждое качание сдвигает колесо на один зубец');
    finish(view, task ? 'Подбери число зубцов' : `Оборот за ${ru(p.z * T, 1)} с`);
  },

  judge(p, task) {
    const ok = p.z === task.target;
    return judged(ok, `Верно: ${task.target} зубцов.`, p.z > task.target ? 'Зубцов слишком много: оборот был бы дольше.' : 'Зубцов слишком мало: оборот был бы короче.');
  },
};

// ——— Дифференциал ———

export const differential: Scene = {
  alive: false,
  section: 'Леонардо',
  nav: 'Дифференциал',
  title: 'Колёса на повороте',
  subtitle: 'На повороте внешнее колесо проходит больший путь, чем внутреннее. Дифференциал позволяет им вращаться с разной скоростью, сохраняя неизменной их полусумму, равную скорости вращения корпуса.',
  params: [
    { key: 'c', label: 'Вращение корпуса', unit: 'об/мин', color: YELLOW, min: 20, max: 100, step: 10, value: 60 },
    { key: 'l', label: 'Левое колесо', unit: 'об/мин', color: BLUE, min: 0, max: 200, step: 10, value: 50 },
  ],
  legend: [[BLUE, 'левое колесо'], [RED, 'правое колесо'], [YELLOW, 'корпус']],

  makeTask() {
    const c = pick([40, 60, 80, 100]);
    const r = pick([20, 40, 120, 160].filter((q) => 2 * c - q >= 0 && 2 * c - q <= 200));
    return { text: `Корпус дифференциала вращается со скоростью ${c} об/мин, правое колесо — ${r} об/мин. Подбери скорость левого колеса.`, fixed: { c }, target: 2 * c - r, hint: `\\omega_L+\\omega_R=2\\,\\omega_c` };
  },

  formulas(p, task) {
    const law = `\\omega_L+\\omega_R=2\\,\\omega_c`;
    if (task) return [law];
    return [law, `\\omega_R=2\\cdot${yellow(n(p.c, 0))}-${blue(n(p.l, 0))}=${red(n(2 * p.c - p.l, 0))}\\,\\text{об/мин}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const r = 2 * p.c - p.l;
    const cx = view.w / 2;
    const cy = view.h / 2 - 10;
    const W = Math.min(100, view.w / 4);
    const wheel = (x: number, v: number, col: string, name: string) => {
      slab(view, x - 16, cy - 50, 32, 100, 'rgba(255,255,255,0.08)', 8);
      const H = clamp(Math.abs(v) / 200, 0.03, 1) * 90;
      slab(view, x - 12, cy + 46 - H, 24, H, col, 5);
      text(view, name, x, cy - 60, '#c9d2e8');
      text(view, `${v}`, x, cy + 72, col);
    };
    wheel(cx - W * 1.6, p.l, BLUE, 'левое');
    wheel(cx + W * 1.6, r, RED, 'правое');
    const H = (p.c / 200) * 90;
    slab(view, cx - 14, cy + 46 - H, 28, H, YELLOW, 5);
    text(view, 'корпус', cx, cy - 60, '#c9d2e8');
    text(view, `${p.c}`, cx, cy + 72, YELLOW);
    line(view, cx - W * 1.6, cy - 20, cx + W * 1.6, cy - 20, 'rgba(255,255,255,0.3)', 1, [4, 4]);
    hint(view, 'Сумма скоростей колёс всегда равна удвоенной скорости корпуса');
    finish(view, task ? 'Подбери скорость левого колеса' : `Левое ${p.l}, правое ${r}, корпус ${p.c}`);
  },

  judge(p, task) {
    const ok = p.l === task.target;
    return judged(ok, `Верно: ${task.target} об/мин.`, `При такой скорости правое колесо вращается со скоростью ${2 * p.c - p.l} об/мин.`);
  },
};

// ——— Катки ———

const dragRoll = (m: number, r: number) => (m * 9.81 * 0.5) / r;
const dragSlide = (m: number) => 0.4 * m * 9.81;

export const rollers: Scene = {
  alive: false,
  section: 'Леонардо',
  nav: 'Катки и трение',
  title: 'Груз на круглых брёвнах',
  subtitle: 'Леонардо заметил, что тащить груз на катках намного легче, чем волоком. Сопротивление качению обратно пропорционально радиусу каток, поэтому толстые брёвна лучше тонких.',
  params: [
    { key: 'm', label: 'Масса груза', unit: 'кг', color: YELLOW, min: 100, max: 1000, step: 100, value: 500 },
    { key: 'r', label: 'Радиус катка', unit: 'см', color: BLUE, min: 5, max: 20, step: 5, value: 10 },
  ],
  legend: [[RED, 'тянуть волоком'], [GREEN, 'тянуть на катках']],

  makeTask() {
    const m = pick([500, 1000]);
    const r = pick([5, 10, 15, 20]);
    return { text: `Груз ${m} кг везут на катках, сила тяги ${ru(dragRoll(m, r), 0)} Н (сопротивление считать как 0,5 см × вес / радиус). Каков радиус катка?`, fixed: { m }, target: r, hint: `F=\\dfrac{c\\,m\\,g}{r},\\;c=0{,}5\\,\\text{см}` };
  },

  formulas(p, task) {
    const law = `F_{\\text{катки}}=\\dfrac{c\\,m g}{r},\\qquad F_{\\text{волоком}}=\\mu\\,m g`;
    if (task) return [law];
    return [law, `F_{\\text{катки}}=${green(n(dragRoll(p.m, p.r), 0))}\\,\\text{Н},\\;F_{\\text{волоком}}=${red(n(dragSlide(p.m), 0))}\\,\\text{Н}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const y = view.h / 2;
    const x0 = 40;
    const w = view.w - 80;
    const mx = Math.max(dragSlide(1000), 1);
    const bar = (yy: number, v: number, col: string, name: string) => {
      slab(view, x0, yy, w, 24, 'rgba(255,255,255,0.07)', 6);
      slab(view, x0, yy, Math.max(4, (v / mx) * w), 24, col, 6);
      text(view, `${name}: ${ru(v, 0)} Н`, x0, yy - 8, col, 'left');
    };
    bar(y + 30, dragSlide(p.m), RED, 'волоком');
    bar(y + 80, dragRoll(p.m, p.r), GREEN, 'на катках');
    slab(view, view.w / 2 - 60, y - 64, 120, 34, '#8a7d6a', 6);
    const rr = Math.min(16, 5 + p.r * 0.5);
    for (let i = -1; i <= 1; i++) dot(view, [view.w / 2 + i * 44, y - 24 + rr * 0.1], rr, '#a8643a');
    text(view, `${ru(p.m, 0)} кг`, view.w / 2, y - 42, '#fff');
    hint(view, 'Чем больше радиус катка, тем легче тянуть');
    finish(view, task ? 'Подбери радиус катка' : `На катках в ${ru(dragSlide(p.m) / dragRoll(p.m, p.r), 0)} раз легче`);
  },

  judge(p, task) {
    const ok = p.r === task.target;
    return judged(ok, `Верно: ${task.target} см.`, p.r > task.target ? 'Каток слишком толстый: тянуть было бы легче.' : 'Каток слишком тонкий: тянуть было бы тяжелее.');
  },
};

export const pack10Scenes: Scene[] = [transform, centre, bayes, matrix, complex, limit, mandelbrot, euler, tsp, catenary, gyro, clockwork, differential, rollers];
void OPT;
void green;
