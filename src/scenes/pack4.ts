// Четвёртая пачка: математика, информатика, химия. Система уравнений, синусоида, показательная функция,
// регрессия, золотой угол, градиентный спуск, «Жизнь», молярность, моль, хроматография, нагрев льда, треугольник Паскаля.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, dot, green, red, ring, yellow, type P } from './common.ts';
import { glow } from './chem-art.ts';
import { stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, split, stage, type Rect } from './kit.ts';
import { ease, slab } from './pack2.ts';

const fullBox = (view: { w: number; h: number }): Rect => ({ x: 12, y: 28, w: view.w - 24, h: view.h - 68 });
const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ——— Система двух уравнений ———

export const linesSystem: Scene = {
  alive: false,
  section: 'Анализ',
  nav: 'Система уравнений',
  title: 'Две прямые и их пересечение',
  subtitle: 'Решение системы двух уравнений — точка, где прямые пересекаются. У параллельных прямых решений нет, у совпавших их бесконечно много.',
  params: [
    { key: 'a1', label: 'Наклон первой a₁', unit: '', color: BLUE, min: -3, max: 3, step: 0.5, value: 1 },
    { key: 'b1', label: 'Сдвиг первой b₁', unit: '', color: BLUE, min: -6, max: 6, step: 1, value: 1 },
    { key: 'a2', label: 'Наклон второй a₂', unit: '', color: RED, min: -3, max: 3, step: 0.5, value: -1 },
    { key: 'b2', label: 'Сдвиг второй b₂', unit: '', color: RED, min: -6, max: 6, step: 1, value: 3 },
  ],
  legend: [[BLUE, 'первая прямая'], [RED, 'вторая прямая'], [YELLOW, 'решение']],

  makeTask() {
    let a1 = 1, a2 = -1, b1 = 0, x0 = 1;
    do {
      a1 = pick([1, 2, -1]);
      a2 = pick([-1, 0.5, -2]);
      b1 = pick([-2, 0, 1, 2]);
      x0 = pick([-2, -1, 1, 2]);
    } while (a1 === a2 || Math.abs((a1 - a2) * x0 + b1) > 6 || ((a1 - a2) * x0 + b1) % 1 !== 0);
    return { text: `Первая прямая y = ${ru(a1, 1)}x ${b1 < 0 ? '−' : '+'} ${Math.abs(b1)}, вторая имеет наклон ${ru(a2, 1)}. Подбери сдвиг b₂ так, чтобы прямые пересеклись при x = ${x0}.`, fixed: { a1, b1, a2 }, target: (a1 - a2) * x0 + b1, hint: `a_1x_0+b_1=a_2x_0+b_2` };
  },

  formulas(p, task) {
    const sys = `\\begin{cases}y=a_1x+b_1\\\\y=a_2x+b_2\\end{cases}`;
    if (task) return [sys];
    if (Math.abs(p.a1 - p.a2) < 1e-9) return [sys, p.b1 === p.b2 ? `\\text{прямые совпали}` : `\\text{прямые параллельны, решений нет}`];
    const x = (p.b2 - p.b1) / (p.a1 - p.a2);
    return [sys, `x=\\dfrac{b_2-b_1}{a_1-a_2}=${yellow(n(x, 2))},\\quad y=${yellow(n(p.a1 * x + p.b1, 2))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#10203a', '#070b16', '#7cc4ff');
    const at = plot(view, fullBox(view), [{ color: BLUE, value: (x) => p.a1 * x + p.b1, width: 3 }, { color: RED, value: (x) => p.a2 * x + p.b2, width: 3 }], { xmin: -6, xmax: 6, ymin: -10, ymax: 10, x: 'x', y: 'y' });
    const o = at(0, 0);
    line(view, fullBox(view).x, o[1], fullBox(view).x + fullBox(view).w, o[1], 'rgba(255,255,255,0.5)', 1.5);
    line(view, o[0], fullBox(view).y, o[0], fullBox(view).y + fullBox(view).h, 'rgba(255,255,255,0.5)', 1.5);
    const par = Math.abs(p.a1 - p.a2) < 1e-9;
    if (!par) {
      const x = (p.b2 - p.b1) / (p.a1 - p.a2);
      const y = p.a1 * x + p.b1;
      if (Math.abs(x) <= 6 && Math.abs(y) <= 10) {
        mark(view, at(x, y), YELLOW);
        if (view.w > 420 && !task) text(view, `(${ru(x, 1)}; ${ru(y, 1)})`, at(x, y)[0] + 10, at(x, y)[1] - 10, YELLOW, 'left');
      }
    }
    hint(view, 'Крути наклон и сдвиг: решение — точка пересечения');
    finish(view, task ? 'Подбери сдвиг второй прямой' : par ? (p.b1 === p.b2 ? 'Прямые совпали: решений бесконечно много' : 'Прямые параллельны: решений нет') : 'Одна точка пересечения — одно решение');
  },

  judge(p, task) {
    const ok = Math.abs(p.b2 - task.target) < 0.6;
    return judged(ok, `Верно: b₂ = ${ru(task.target, 0)}.`, 'Прямые пересекаются не там: поправь сдвиг второй.');
  },
};

// ——— Синусоида ———

export const sineWave: Scene = {
  alive: false,
  section: 'Анализ',
  nav: 'Синусоида',
  title: 'Амплитуда, частота и фаза',
  subtitle: 'Гармоническое колебание y = A·sin(ωx + φ): амплитуда задаёт размах, частота — скорость, фаза — сдвиг в начале.',
  params: [
    { key: 'A', label: 'Амплитуда A', unit: '', color: RED, min: 0.5, max: 3, step: 0.5, value: 2 },
    { key: 'w', label: 'Частота ω', unit: '', color: GREEN, min: 0.5, max: 4, step: 0.5, value: 1 },
    { key: 'phi', label: 'Фаза φ', unit: '°', color: YELLOW, min: -180, max: 180, step: 15, value: 0 },
  ],
  legend: [[YELLOW, 'колебание'], [BLUE, 'проекция вращающегося вектора']],

  makeTask() {
    const A = pick([2, 3]);
    const phi = pick([-60, -30, 30, 60, 90]);
    return { text: `У колебания y = ${A}·sin(x + φ) значение в начале координат равно ${ru(A * Math.sin((phi * Math.PI) / 180), 2)}. Подбери фазу φ.`, fixed: { A, w: 1 }, target: A * Math.sin((phi * Math.PI) / 180), hint: `y(0)=A\\sin\\varphi` };
  },

  formulas(p, task) {
    const law = `y=A\\sin(\\omega x+\\varphi)`;
    if (task) return [law];
    return [law, `T=\\dfrac{2\\pi}{\\omega}=${green(n((2 * Math.PI) / p.w, 2))}`, `y(0)=${red(n(p.A))}\\sin ${yellow(n(p.phi, 0))}^\\circ=${n(p.A * Math.sin((p.phi * Math.PI) / 180), 2)}`];
  },

  duration: () => 6,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const [pane, chart] = split(view, 0.3);
    const ph = (p.phi * Math.PI) / 180;
    const f = (x: number) => p.A * Math.sin(p.w * x + ph);
    const now = (t > 0 ? t : clock) * 0.9;
    const cx = pane.x + pane.w / 2;
    const cy = pane.y + pane.h / 2;
    const R = Math.min(pane.w, pane.h) * 0.36;
    ring(view, [cx, cy], R, 'rgba(255,255,255,0.25)', 1.5);
    const a = p.w * now + ph;
    const tip: P = [cx + R * Math.cos(a), cy - R * Math.sin(a)];
    line(view, cx, cy, tip[0], tip[1], BLUE, 2);
    dot(view, tip, 5, BLUE);
    line(view, tip[0], tip[1], tip[0], cy, 'rgba(124,196,255,0.5)', 1, [3, 3]);
    line(view, cx - R - 8, cy, cx + R + 8, cy, 'rgba(255,255,255,0.2)');
    const at = plot(view, chart, [{ color: YELLOW, value: f, width: 2.5 }], { xmin: 0, xmax: 2 * Math.PI, ymin: -3.2, ymax: 3.2, x: 'x', y: 'y' });
    line(view, ...at(0, 0), ...at(2 * Math.PI, 0), 'rgba(255,255,255,0.3)', 1);
    mark(view, at(0, f(0)), RED);
    const xm = now % (2 * Math.PI);
    mark(view, at(xm, f(xm)), BLUE);
    hint(view, 'Вектор вращается, его высота — это значение функции');
    finish(view, task ? 'Подбери фазу под условие' : `Период ${ru((2 * Math.PI) / p.w, 2)}, значение в нуле ${ru(f(0), 2)}`);
  },

  judge(p, task) {
    const v = p.A * Math.sin((p.phi * Math.PI) / 180);
    const ok = Math.abs(v - task.target) < 0.12;
    return judged(ok, `Верно: y(0) = ${ru(task.target, 2)}.`, v > task.target ? 'В начале значение выше нужного: фаза велика.' : 'В начале значение ниже нужного: фаза мала.');
  },
};

// ——— Показательная функция и логарифм ———

export const expLog: Scene = {
  alive: false,
  section: 'Анализ',
  nav: 'Показательная функция',
  title: 'Показательная функция и логарифм',
  subtitle: 'Функции aˣ и logₐx зеркальны относительно прямой y = x. Логарифм отвечает на вопрос: в какую степень надо возвести основание, чтобы получить число.',
  params: [{ key: 'a', label: 'Основание a', unit: '', color: BLUE, min: 1.1, max: 5, step: 0.1, value: 2 }],
  legend: [[BLUE, 'aˣ'], [RED, 'logₐ x'], [YELLOW, 'прямая y = x']],

  makeTask() {
    const [a, k] = pick([[2, 3], [3, 2], [2, 5], [4, 2], [5, 2]] as [number, number][]);
    return { text: `При каком основании a выполнено равенство a^${k} = ${a ** k}?`, fixed: {}, target: a, hint: `a=\\sqrt[${k}]{${a ** k}}` };
  },

  formulas(p, task) {
    const law = `y=a^x\\;\\Longleftrightarrow\\;x=\\log_a y`;
    if (task) return [law];
    return [law, `a^{3}=${blue(n(p.a ** 3, 2))},\\qquad\\log_{${n(p.a, 1)}}8=${red(n(Math.log(8) / Math.log(p.a), 2))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#10203a', '#070b16', '#7cc4ff');
    const box = fullBox(view);
    const at = plot(view, box, [{ color: BLUE, value: (x) => p.a ** x, width: 3 }, { color: RED, value: (x) => (x > 0 ? Math.log(x) / Math.log(p.a) : -99), width: 3 }, { color: 'rgba(255,224,102,0.7)', value: (x) => x }], { xmin: -4, xmax: 6, ymin: -4, ymax: 6, x: 'x', y: 'y' });
    const o = at(0, 0);
    line(view, box.x, o[1], box.x + box.w, o[1], 'rgba(255,255,255,0.5)', 1.5);
    line(view, o[0], box.y, o[0], box.y + box.h, 'rgba(255,255,255,0.5)', 1.5);
    mark(view, at(0, 1), BLUE);
    mark(view, at(1, 0), RED);
    hint(view, 'Обе кривые — отражения друг друга относительно жёлтой прямой');
    finish(view, task ? 'Подбери основание под условие' : `При a = ${ru(p.a, 1)}: a³ = ${ru(p.a ** 3, 2)}, log₈ = ${ru(Math.log(8) / Math.log(p.a), 2)}`);
  },

  judge(p, task) {
    const ok = Math.abs(p.a - task.target) < 0.06;
    return judged(ok, `Верно: a = ${ru(task.target, 0)}.`, p.a > task.target ? 'Основание велико: степень вышла больше.' : 'Основание мало: степень вышла меньше.');
  },
};

// ——— Регрессия ———

const data: P[] = Array.from({ length: 14 }, (_, i) => [1 + i * 0.6, 1.2 + 0.9 * (1 + i * 0.6) + (hash(i) - 0.5) * 3.2]);
const fit = (() => {
  const nn = data.length;
  const sx = data.reduce((s, d) => s + d[0], 0);
  const sy = data.reduce((s, d) => s + d[1], 0);
  const sxx = data.reduce((s, d) => s + d[0] * d[0], 0);
  const sxy = data.reduce((s, d) => s + d[0] * d[1], 0);
  const m = (nn * sxy - sx * sy) / (nn * sxx - sx * sx);
  return { m, b: (sy - m * sx) / nn };
})();
const sse = (m: number, b: number) => data.reduce((s, d) => s + (d[1] - (m * d[0] + b)) ** 2, 0);

export const regression: Scene = {
  alive: false,
  section: 'Вероятность',
  nav: 'Линия регрессии',
  title: 'Лучшая прямая через точки',
  subtitle: 'Метод наименьших квадратов выбирает ту прямую, у которой сумма квадратов отклонений минимальна. Квадраты на рисунке — это и есть те самые ошибки.',
  params: [
    { key: 'm', label: 'Наклон m', unit: '', color: BLUE, min: -1, max: 3, step: 0.05, value: 0.2 },
    { key: 'b', label: 'Сдвиг b', unit: '', color: YELLOW, min: -4, max: 8, step: 0.1, value: 4 },
  ],
  legend: [[BLUE, 'прямая'], [RED, 'квадраты ошибок'], [YELLOW, 'точки данных']],

  makeTask() {
    return { text: 'Подбери наклон и сдвиг прямой так, чтобы сумма квадратов отклонений от точек была наименьшей.', fixed: {}, target: fit.m, hint: `m=\\dfrac{n\\sum xy-\\sum x\\sum y}{n\\sum x^2-(\\sum x)^2}` };
  },

  formulas(p, task) {
    const law = `S(m,b)=\\sum_i\\bigl(y_i-mx_i-b\\bigr)^2\\to\\min`;
    if (task) return [law];
    return [law, `S=${red(n(sse(p.m, p.b), 1))}\\quad(\\text{наименьшая }${green(n(sse(fit.m, fit.b), 1))})`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#10203a', '#070b16', '#7cc4ff');
    const box = fullBox(view);
    const at = plot(view, box, [{ color: BLUE, value: (x) => p.m * x + p.b, width: 3 }], { xmin: 0, xmax: 10, ymin: 0, ymax: 12, x: 'x', y: 'y' });
    for (const d of data) {
      const yhat = p.m * d[0] + p.b;
      const a = at(d[0], d[1]);
      const b = at(d[0], clamp(yhat, 0, 12));
      const side = Math.abs(a[1] - b[1]);
      view.ctx.fillStyle = 'rgba(255,107,107,0.22)';
      view.ctx.fillRect(a[0], Math.min(a[1], b[1]), side, side);
      line(view, a[0], a[1], b[0], b[1], 'rgba(255,107,107,0.7)', 1);
    }
    for (const d of data) dot(view, at(d[0], d[1]), 4.5, YELLOW);
    hint(view, 'Чем меньше красные квадраты, тем лучше прямая');
    finish(view, task ? 'Подбери прямую с наименьшей суммой квадратов' : `Сумма квадратов ${ru(sse(p.m, p.b), 1)}; наименьшая ${ru(sse(fit.m, fit.b), 1)}`);
  },

  judge(p) {
    const best = sse(fit.m, fit.b);
    const ok = sse(p.m, p.b) < best * 1.12 + 0.3;
    return judged(ok, 'Верно: сумма квадратов почти наименьшая.', `Сумма квадратов ещё велика, можно меньше. Наименьшая около ${ru(best, 1)}.`);
  },
};

// ——— Золотой угол и филлотаксис ———

export const phyllotaxis: Scene = {
  alive: false,
  section: 'Числа',
  nav: 'Золотой угол',
  title: 'Семена подсолнуха и золотой угол',
  taskSubtitle: 'Каждое следующее семечко поворачивают на один и тот же угол. Только при одном особом угле семена укладываются плотно, без лучей и пустот.',
  subtitle: 'Каждое следующее семечко поворачивают на один и тот же угол. Только при золотом угле около 137,5° семена укладываются плотно, без лучей и пустот.',
  params: [{ key: 'ang', label: 'Угол поворота', unit: '°', color: YELLOW, min: 100, max: 180, step: 0.1, value: 137.5 }],
  legend: [[YELLOW, 'семена, цвет по номеру']],

  makeTask() {
    return { text: 'Подбери угол поворота между соседними семенами, при котором они лежат плотнее всего и не образуют лучей. Подсказка: этот угол связан с золотым сечением.', fixed: {}, target: 137.5, hint: `\\varphi_{\\text{зол}}=360^\\circ\\left(1-\\dfrac{1}{\\Phi}\\right)\\approx137{,}5^\\circ` };
  },

  formulas(p, task) {
    const law = `r_i=c\\sqrt{i},\\qquad\\theta_i=i\\cdot\\alpha`;
    if (task) return [law];
    return [law, `\\alpha=${yellow(n(p.ang, 1))}^\\circ\\;\\;(\\text{золотой угол}\\approx137{,}5^\\circ)`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const cx = view.w / 2;
    const cy = view.h / 2;
    const R = Math.min(view.w, view.h) * 0.42;
    const N = 420;
    const a = (p.ang * Math.PI) / 180;
    for (let i = 1; i <= N; i++) {
      const r = R * Math.sqrt(i / N);
      dot(view, [cx + r * Math.cos(i * a), cy + r * Math.sin(i * a)], 3.2, `hsl(${40 + (i / N) * 25}, 90%, ${55 + (i / N) * 10}%)`);
    }
    hint(view, 'Меняй угол и смотри, когда пропадают лучи');
    finish(view, task ? 'Подбери угол под условие' : `Угол ${ru(p.ang, 1)}°`);
  },

  judge(p, task) {
    const ok = Math.abs(p.ang - task.target) < 0.4;
    return judged(ok, 'Верно: около 137,5°, золотой угол.', p.ang > task.target ? 'Угол великоват: появляются лучи или спирали.' : 'Угол маловат: появляются лучи или спирали.');
  },
};

// ——— Градиентный спуск ———

const descent = (eta: number, x0: number, k: number) => 2 + (x0 - 2) * (1 - 2 * eta) ** k;

export const gradient: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Градиентный спуск',
  title: 'Градиентный спуск',
  subtitle: 'Чтобы найти минимум, делают шаг против наклона функции. Шаг слишком мал — спуск тянется, слишком велик — шарик перепрыгивает минимум и улетает.',
  params: [{ key: 'eta', label: 'Шаг обучения η', unit: '', color: YELLOW, min: 0.05, max: 1.2, step: 0.05, value: 0.2 }],
  legend: [[YELLOW, 'шаги спуска'], [BLUE, 'функция (x − 2)²']],

  makeTask() {
    const k = pick([2, 3, 5]);
    const eps = pick([0.5, 0.1]);
    return { text: `Спуск стартует в точке x = 8 по функции (x − 2)², минимум в x = 2. Подбери шаг η, чтобы после ${k} шагов расстояние до минимума стало меньше ${ru(eps, 1)}.`, fixed: {}, target: k * 1000 + eps * 100, hint: `x_{k+1}=x_k-\\eta f'(x_k)` };
  },

  formulas(p, task) {
    const law = `x_{k+1}=x_k-\\eta\\,f'(x_k),\\qquad f'(x)=2(x-2)`;
    if (task) return [law];
    const q = Math.abs(1 - 2 * p.eta);
    return [law, `x_{k}-2=6\\,(1-2\\eta)^k,\\quad|1-2\\eta|=${yellow(n(q, 2))}\\;${q < 1 ? '<1:\\;\\text{сходится}' : '\\ge1:\\;\\text{расходится}'}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const box = fullBox(view);
    const xs = (x: number) => descent(p.eta, 8, x);
    const at = plot(view, box, [{ color: BLUE, value: (x) => (x - 2) ** 2, width: 2.5 }], { xmin: -12, xmax: 14, ymin: 0, ymax: 40, x: 'x', y: 'f(x)' });
    const steps = 8;
    const shown = t > 0 ? Math.min(steps, Math.floor((t / this.duration(p, task)) * (steps + 1))) : steps;
    let prev: P | null = null;
    for (let k = 0; k <= shown; k++) {
      const x = xs(k);
      if (Math.abs(x) > 14) break;
      const pt = at(x, (x - 2) ** 2);
      if (prev) line(view, prev[0], prev[1], pt[0], pt[1], 'rgba(255,224,102,0.6)', 1.5, [4, 3]);
      dot(view, pt, k === shown ? 7 : 4, k === shown ? YELLOW : 'rgba(255,224,102,0.6)');
      prev = pt;
    }
    hint(view, 'Нажми «Запустить»: шарик спускается шаг за шагом');
    const q = Math.abs(1 - 2 * p.eta);
    finish(view, task ? 'Подбери шаг под условие' : q >= 1 ? 'Шаг слишком велик: спуск не сходится' : `После ${shown} шагов x = ${ru(xs(shown), 2)}`);
  },

  judge(p, task) {
    const k = Math.floor(task.target / 1000);
    const eps = (task.target % 1000) / 100;
    const ok = Math.abs(descent(p.eta, 8, k) - 2) < eps;
    return judged(ok, `Верно: после ${k} шагов расстояние меньше ${ru(eps, 1)}.`, Math.abs(1 - 2 * p.eta) >= 1 ? 'Шаг слишком велик: шарик скачет и улетает.' : 'Шаг не годится: после заданного числа шагов шарик ещё далеко от минимума.');
  },
};

// ——— Игра «Жизнь» ———

const W = 28;
const H = 18;
const seed: [number, number][] = [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]];
const lifeCache: Uint8Array[] = [];
const lifeAt = (g: number) => {
  if (!lifeCache.length) {
    const a = new Uint8Array(W * H);
    for (const [x, y] of seed) a[(y + 8) * W + x + 12] = 1;
    lifeCache.push(a);
  }
  while (lifeCache.length <= g) {
    const a = lifeCache[lifeCache.length - 1];
    const b = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) c += a[((y + dy + H) % H) * W + ((x + dx + W) % W)];
      b[y * W + x] = c === 3 || (c === 2 && a[y * W + x]) ? 1 : 0;
    }
    lifeCache.push(b);
  }
  return lifeCache[g];
};
const alive = (g: number) => lifeAt(g).reduce((s, v) => s + v, 0);

export const life: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Игра «Жизнь»',
  title: 'Игра «Жизнь» Конвея',
  subtitle: 'Клетка выживает при двух или трёх соседях и рождается при трёх. Эти простые правила дают сложные узоры: здесь из пяти клеток «R-пентамино» растёт целая колония.',
  params: [{ key: 'gen', label: 'Поколение', unit: '', color: GREEN, min: 0, max: 60, step: 1, value: 0 }],
  legend: [[GREEN, 'живая клетка']],

  makeTask() {
    const g0 = pick([5, 10, 15, 20, 30]);
    return { text: `У R-пентамино в поколении ${g0} число живых клеток равно ${alive(g0)}. Найди любое поколение, в котором оно такое же.`, fixed: {}, target: alive(g0), hint: `\\text{правило B3/S23}` };
  },

  formulas(p, task) {
    const law = `\\text{рождение при 3 соседях, выживание при 2 или 3}`;
    if (task) return [law];
    return [law, `\\text{поколение }${green(n(p.gen, 0))}:\\;${yellow(n(alive(Math.round(p.gen)), 0))}\\text{ живых клеток}`];
  },

  duration: (p) => clamp(p.gen * 0.15 + 1, 2, 9),

  draw(view, p, t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const dur = this.duration(p, task);
    const g = t > 0 ? Math.min(Math.round(p.gen), Math.floor((t / dur) * (p.gen + 1))) : Math.round(p.gen);
    const a = lifeAt(g);
    const cs = Math.min((view.w - 40) / W, (view.h - 120) / H);
    const x0 = (view.w - cs * W) / 2;
    const y0 = 40;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) slab(view, x0 + x * cs + 1, y0 + y * cs + 1, cs - 2, cs - 2, a[y * W + x] ? GREEN : 'rgba(255,255,255,0.05)', 3);
    text(view, `поколение ${g}, живых ${alive(g)}`, view.w / 2, y0 + H * cs + 22, '#c9d2e8');
    hint(view, 'Нажми «Запустить»: колония растёт по поколениям');
    finish(view, task ? 'Найди поколение с нужным числом клеток' : `Живых клеток ${alive(g)}`);
  },

  judge(p, task) {
    const c = alive(Math.round(p.gen));
    return judged(c === task.target, `Верно: в поколении ${Math.round(p.gen)} число живых клеток равно ${c}.`, `Здесь число живых клеток ${c}, а нужно ${task.target}. Сдвинь поколение.`);
  },
};

// ——— Молярность ———

export const molarity: Scene = {
  alive: false,
  section: 'Реакции',
  nav: 'Молярность',
  title: 'Концентрация раствора',
  subtitle: 'Молярность показывает, сколько молей вещества растворено в литре: c = n/V. Если долить воды, моли остаются прежними, а раствор бледнеет.',
  params: [
    { key: 'nmol', label: 'Количество вещества n', unit: 'моль', color: RED, min: 0.1, max: 2, step: 0.1, value: 1 },
    { key: 'V', label: 'Объём раствора V', unit: 'л', color: BLUE, min: 0.1, max: 2, step: 0.1, value: 1 },
  ],
  legend: [[RED, 'частицы растворённого вещества'], [BLUE, 'раствор']],

  makeTask() {
    const [nm, c] = pick([[0.5, 0.5], [1, 0.5], [1, 2], [2, 4], [2, 2], [1, 1]] as [number, number][]);
    return { text: `Растворили ${ru(nm, 1)} моль вещества. Каким должен быть объём раствора, чтобы его концентрация была ${ru(c, 1)} моль/л?`, fixed: { nmol: nm }, target: nm / c, hint: `V=\\dfrac{n}{c}` };
  },

  formulas(p, task) {
    const law = `c=\\dfrac{n}{V}`;
    if (task) return [law];
    return [law, `c=\\dfrac{${red(n(p.nmol, 1))}}{${blue(n(p.V, 1))}}=${yellow(n(p.nmol / p.V, 2))}\\,\\text{моль/л}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const c = p.nmol / p.V;
    const cx = view.w / 2;
    const base = view.h - 78;
    const hh = 40 + p.V * 80;
    const w = Math.min(190, view.w * 0.4);
    slab(view, cx - w / 2, base - 220, w, 220, 'rgba(255,255,255,0.05)', 14);
    slab(view, cx - w / 2 + 3, base - hh - 3, w - 6, hh, `rgba(${Math.round(124 + 90 * clamp(c / 6, 0, 1))},${Math.round(196 - 110 * clamp(c / 6, 0, 1))},${Math.round(255 - 150 * clamp(c / 6, 0, 1))},${0.25 + 0.45 * clamp(c / 4, 0, 1)})`, 10);
    const count = Math.round(p.nmol * 22);
    for (let i = 0; i < count; i++) dot(view, [cx - w / 2 + 14 + hash(i) * (w - 28), base - 12 - hash(i + 99) * (hh - 22)], 3.2, RED, 0.9);
    text(view, `${ru(p.V, 1)} л`, cx + w / 2 + 12, base - hh / 2, BLUE, 'left');
    hint(view, 'Больше воды — бледнее раствор');
    finish(view, task ? 'Подбери объём под условие' : `Концентрация ${ru(c, 2)} моль/л`);
  },

  judge(p, task) {
    const ok = Math.abs(p.V - task.target) < 0.06;
    return judged(ok, `Верно: V = ${ru(task.target, 2)} л.`, p.V > task.target ? 'Воды много: раствор слабее нужного.' : 'Воды мало: раствор крепче нужного.');
  },
};

// ——— Моль и молярная масса ———

export const moleMass: Scene = {
  alive: false,
  section: 'Реакции',
  nav: 'Моль',
  title: 'Моль и число частиц',
  subtitle: 'Один моль — 6,02·10²³ частиц, а его масса в граммах численно равна относительной молекулярной массе. Из массы легко получить число молекул.',
  params: [
    { key: 'm', label: 'Масса образца', unit: 'г', color: BLUE, min: 1, max: 130, step: 1, value: 18 },
    { key: 'M', label: 'Молярная масса', unit: 'г/моль', color: RED, min: 2, max: 100, step: 1, value: 18 },
  ],
  legend: [[BLUE, 'образец'], [YELLOW, 'частицы']],

  makeTask() {
    const M = pick([18, 44, 58, 32]);
    const nm = pick([0.5, 1, 2]);
    return { text: `Молярная масса вещества ${M} г/моль. Какую массу образца нужно взять, чтобы получить ${ru(nm, 1)} моль?`, fixed: { M }, target: M * nm, hint: `m=nM` };
  },

  formulas(p, task) {
    const law = `n=\\dfrac{m}{M},\\qquad N=nN_A`;
    if (task) return [law];
    const nm = p.m / p.M;
    return [law, `n=\\dfrac{${blue(n(p.m, 0))}}{${red(n(p.M, 0))}}=${green(n(nm, 2))}\\,\\text{моль}`, `N=${yellow(n(nm * 6.022, 2))}\\cdot10^{23}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1a1626', '#0a0810', '#c9a7ff');
    const nm = p.m / p.M;
    const cx = view.w / 2;
    const base = view.h - 90;
    const pw = Math.min(260, view.w * 0.6);
    slab(view, cx - pw / 2, base, pw, 10, '#5b6b92', 4);
    const w = 40 + p.m * 1.4;
    slab(view, cx - w / 2, base - 60 - p.m * 0.6, w, 60 + p.m * 0.6, 'rgba(124,196,255,0.35)', 8);
    const count = clamp(Math.round(nm * 18), 1, 60);
    for (let i = 0; i < count; i++) dot(view, [cx - w / 2 + 8 + hash(i + 7) * (w - 16), base - 10 - hash(i + 40) * (40 + p.m * 0.6 - 16)], 3.5, YELLOW);
    text(view, `${ru(p.m, 0)} г`, cx, base + 26, '#c9d2e8');
    text(view, `${ru(nm, 2)} моль · ${ru(nm * 6.022, 2)}·10²³ частиц`, cx, 60, '#fff');
    hint(view, 'Тяжёлые частицы: меньше частиц при той же массе');
    finish(view, task ? 'Подбери массу под условие' : `${ru(nm, 2)} моль`);
  },

  judge(p, task) {
    const ok = Math.abs(p.m - task.target) < 1.1;
    return judged(ok, `Верно: масса ${ru(task.target, 0)} г.`, p.m > task.target ? 'Масса велика: молей получится больше.' : 'Масса мала: молей получится меньше.');
  },
};

// ——— Хроматография ———

export const chroma: Scene = {
  alive: false,
  section: 'Реакции',
  nav: 'Хроматография',
  title: 'Хроматография на бумаге',
  subtitle: 'Растворитель ползёт вверх по бумаге и несёт вещества с разной скоростью. Отношение пути пятна к пути растворителя Rf для каждого вещества своё.',
  params: [{ key: 'front', label: 'Путь растворителя', unit: 'см', color: BLUE, min: 3, max: 10, step: 0.5, value: 6 }],
  legend: [[BLUE, 'фронт растворителя'], [RED, 'красное пятно'], [GREEN, 'зелёное пятно'], [YELLOW, 'жёлтое пятно']],

  makeTask() {
    const d = pick([3, 3.6, 4.2, 4.8]);
    return { text: `Красный пигмент имеет Rf = 0,6. Какой путь должен пройти растворитель, чтобы пятно красного пигмента поднялось на ${ru(d, 1)} см?`, fixed: {}, target: d / 0.6, hint: `R_f=\\dfrac{d_{\\text{пятна}}}{d_{\\text{фронта}}}` };
  },

  formulas(p, task) {
    const law = `R_f=\\dfrac{d_{\\text{пятна}}}{d_{\\text{фронта}}}`;
    if (task) return [law];
    return [law, `d_{\\text{красного}}=0{,}6\\cdot${blue(n(p.front, 1))}=${red(n(0.6 * p.front, 1))}\\,\\text{см}`];
  },

  duration: () => 3,

  draw(view, p, t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const k = t > 0 ? ease(Math.min(1, t / 2.5)) : 1;
    const pw = Math.min(150, view.w * 0.3);
    const top = 40;
    const bottom = view.h - 90;
    const cx = view.w / 2;
    const scale = (bottom - top - 20) / 10;
    slab(view, cx - pw / 2, top, pw, bottom - top, '#f0e8d4', 3);
    line(view, cx - pw / 2 - 8, bottom - 12, cx + pw / 2 + 8, bottom - 12, 'rgba(0,0,0,0.35)', 1, [4, 3]);
    const front = p.front * k;
    const fy = bottom - 12 - front * scale;
    slab(view, cx - pw / 2, fy, pw, bottom - fy, 'rgba(90,168,255,0.2)', 0);
    line(view, cx - pw / 2, fy, cx + pw / 2, fy, BLUE, 2);
    for (const [rf, color, label] of [[0.3, YELLOW, 'жёлтое'], [0.6, RED, 'красное'], [0.85, GREEN, 'зелёное']] as [number, string, string][]) {
      const d = rf * front;
      const sx = cx + (rf - 0.58) * pw * 0.9;
      const sy = bottom - 12 - d * scale;
      view.ctx.fillStyle = color;
      view.ctx.globalAlpha = 0.85;
      view.ctx.beginPath();
      view.ctx.ellipse(sx, sy, 11, 7, 0, 0, TAU);
      view.ctx.fill();
      view.ctx.globalAlpha = 1;
      if (view.w > 380) text(view, `${label} ${ru(d, 1)} см`, cx + pw / 2 + 14, sy + 4, color, 'left');
    }
    text(view, `фронт ${ru(front, 1)} см`, cx - pw / 2 - 12, fy + 4, BLUE, 'right');
    hint(view, 'Нажми «Запустить»: растворитель поднимается по бумаге');
    finish(view, task ? 'Подбери путь растворителя' : `Красное пятно прошло ${ru(0.6 * front, 1)} см`);
  },

  judge(p, task) {
    const ok = Math.abs(p.front - task.target) < 0.26;
    return judged(ok, `Верно: ${ru(task.target, 1)} см.`, p.front > task.target ? 'Растворитель прошёл дальше нужного: пятно поднялось выше.' : 'Растворитель прошёл меньше нужного: пятно ниже.');
  },
};

// ——— Нагрев льда ———

const heatT = (Q: number) => {
  // 100 г: лёд −20…0, плавление, вода 0…100, кипение, пар до 140
  const a = 4.2;
  const b = a + 33.4;
  const c = b + 41.8;
  const d = c + 225.6;
  if (Q < a) return -20 + (Q / a) * 20;
  if (Q < b) return 0;
  if (Q < c) return ((Q - b) / 41.8) * 100;
  if (Q < d) return 100;
  return 100 + ((Q - d) / 20) * 40;
};

export const heating: Scene = {
  alive: false,
  section: 'Вещества',
  nav: 'Нагрев льда',
  title: 'От льда до пара',
  subtitle: 'Пока лёд плавится, а вода кипит, температура стоит, и всё тепло идёт на перестройку вещества. Для ста граммов воды плавление требует 33 кДж, а кипение — 226 кДж.',
  params: [{ key: 'Q', label: 'Подведено тепла', unit: 'кДж', color: RED, min: 0, max: 320, step: 1, value: 20 }],
  legend: [[YELLOW, 'температура'], [BLUE, 'лёд, вода, пар']],

  makeTask() {
    const T = pick([20, 50, 80]);
    return { text: `Сколько кДж нужно, чтобы 100 г льда при −20 °C превратить в воду при ${T} °C? Удельная теплоёмкость льда 2,1 Дж/(г·К), воды 4,18, теплота плавления 334 Дж/г.`, fixed: {}, target: 4.2 + 33.4 + 0.418 * T, hint: `Q=c_1m\\Delta T_1+\\lambda m+c_2m\\Delta T_2` };
  },

  formulas(p, task) {
    const law = `Q=cm\\Delta T,\\qquad Q=\\lambda m,\\qquad Q=Lm`;
    if (task) return [law];
    return [law, `T=${yellow(n(heatT(p.Q), 0))}\\,^\\circ\\text{C}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const box = fullBox(view);
    const at = plot(view, box, [{ color: YELLOW, value: heatT, width: 3 }], { xmax: 320, ymin: -30, ymax: 150, x: 'тепло, кДж', y: '°C' });
    const T = heatT(p.Q);
    mark(view, at(p.Q, T), RED);
    for (const [q0, q1, label] of [[0, 4.2, 'лёд'], [4.2, 37.6, 'плавление'], [37.6, 79.4, 'вода'], [79.4, 305, 'кипение'], [305, 320, 'пар']] as [number, number, string][]) {
      if (box.w > 700 || label === 'плавление' || label === 'кипение') text(view, label, (at(q0, 0)[0] + at(q1, 0)[0]) / 2, at(0, -26)[1], 'rgba(255,255,255,0.5)');
    }
    hint(view, 'Площадки на графике — плавление и кипение');
    finish(view, task ? 'Подбери подведённое тепло' : `Подведено ${ru(p.Q, 0)} кДж, температура ${ru(T, 0)} °C`);
  },

  judge(p, task) {
    const ok = Math.abs(p.Q - task.target) < 1.2;
    return judged(ok, `Верно: примерно ${ru(task.target, 1)} кДж.`, p.Q > task.target ? 'Тепла подведено больше: вода вышла горячее.' : 'Тепла подведено меньше: вода вышла холоднее нужного.');
  },
};

// ——— Треугольник Паскаля ———

const C = (nn: number, k: number): number => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (nn - k + i)) / i;
  return Math.round(r);
};

export const pascal: Scene = {
  alive: false,
  section: 'Вероятность',
  nav: 'Треугольник Паскаля',
  title: 'Сочетания и треугольник Паскаля',
  subtitle: 'Число способов выбрать k предметов из n равно C(n, k). Эти числа образуют треугольник Паскаля: каждое равно сумме двух над ним.',
  params: [
    { key: 'nrow', label: 'Предметов n', unit: '', color: BLUE, min: 2, max: 12, step: 1, value: 6 },
    { key: 'k', label: 'Выбираем k', unit: '', color: YELLOW, min: 0, max: 12, step: 1, value: 2 },
  ],
  legend: [[YELLOW, 'выбранное число C(n, k)'], [BLUE, 'числа, из которых оно складывается']],

  makeTask() {
    const nn = pick([6, 7, 8, 9, 10]);
    const k = pick([2, 3, 4]);
    return { text: `Из ${nn} предметов выбирают несколько, и число способов сделать это равно ${C(nn, k)}. Сколько предметов выбирают?`, fixed: { nrow: nn }, target: C(nn, k), hint: `C(n,k)=\\dfrac{n!}{k!(n-k)!}` };
  },

  formulas(p, task) {
    const law = `C(n,k)=\\dfrac{n!}{k!\\,(n-k)!}`;
    if (task) return [law];
    const k = Math.min(p.k, p.nrow);
    return [law, `C(${blue(n(p.nrow, 0))},${yellow(n(k, 0))})=${green(n(C(p.nrow, k), 0))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const rows = Math.round(p.nrow) + 1;
    const k = Math.min(Math.round(p.k), Math.round(p.nrow));
    const cw = Math.min(54, (view.w - 40) / rows);
    const ch = Math.min(38, (view.h - 110) / rows);
    for (let r = 0; r < rows; r++) for (let i = 0; i <= r; i++) {
      const x = view.w / 2 + (i - r / 2) * cw;
      const y = 46 + r * ch;
      const hit = r === Math.round(p.nrow) && i === k;
      const feeds = r === Math.round(p.nrow) - 1 && (i === k || i === k - 1);
      slab(view, x - cw / 2 + 2, y, cw - 4, ch - 4, hit ? YELLOW : feeds ? 'rgba(124,196,255,0.35)' : 'rgba(124,140,255,0.12)', 5);
      if (cw > 28) text(view, String(C(r, i)), x, y + ch / 2 + 2, hit ? '#10161f' : '#fff');
    }
    hint(view, 'Каждое число — сумма двух чисел над ним');
    finish(view, task ? 'Подбери число выбираемых предметов' : `C(${Math.round(p.nrow)}, ${k}) = ${C(Math.round(p.nrow), k)}`);
  },

  judge(p, task) {
    const k = Math.min(Math.round(p.k), Math.round(p.nrow));
    const c = C(Math.round(p.nrow), k);
    return judged(c === task.target, `Верно: выбираем ${k}, число способов ${c}.`, `При таком k число способов равно ${c}, а нужно ${task.target}.`);
  },
};

export const pack4Scenes: Scene[] = [linesSystem, sineWave, expLog, regression, phyllotaxis, gradient, life, molarity, moleMass, chroma, heating, pascal];
void PURPLE;
void RED;
void glow;
void stroke;
void ring;
void green;
void blue;
void red;
