// Числа и фигуры: Фибоначчи, доска Гальтона, снежинка Коха, дерево Пифагора.
import { C } from '../colors.ts';
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, purple, red, yellow, type P } from './common.ts';
import { caption, shape, step } from './euclid.ts';

export const fib = (k: number) => {
  let a = 0;
  let b = 1;
  for (let i = 0; i < k; i++) [a, b] = [b, a + b];
  return a;
};
const PHI = (1 + Math.sqrt(5)) / 2;
const ratioGap = (k: number) => Math.abs(fib(k + 1) / fib(k) - PHI);

export const fibonacci: Scene = {
  section: 'Числа',
  nav: 'Фибоначчи',
  title: 'Фибоначчи и золотое сечение',
  subtitle: 'Каждое число — сумма двух предыдущих. Отношение соседних чисел подбирается к золотому сечению.',
  params: [{ key: 'k', label: 'Сколько квадратов', unit: '', color: YELLOW, min: 2, max: 11, step: 1, value: 8 }],
  legend: [[BLUE, 'квадраты Фибоначчи'], [YELLOW, 'спираль']],

  makeTask() {
    const gap = pick([0.1, 0.02, 0.005, 0.001]);
    let k = 2;
    while (ratioGap(k) >= gap) k++;
    return {
      text: `При каком наименьшем n отношение F(n+1)/F(n) отличается от золотого сечения меньше чем на ${ru(gap, 3)}?`,
      fixed: {},
      target: k,
      hint: `\\varphi=\\dfrac{1+\\sqrt5}{2}\\approx1{,}618`,
    };
  },

  formulas(p, task) {
    const law = `F_{n}=F_{n-1}+F_{n-2}`;
    if (task) return [law, `\\left|\\dfrac{F_{n+1}}{F_n}-\\varphi\\right|,\\quad n=${yellow('?')}`];
    return [law, `\\dfrac{F_{${p.k + 1}}}{F_{${p.k}}}=\\dfrac{${fib(p.k + 1)}}{${fib(p.k)}}=${yellow(n(fib(p.k + 1) / fib(p.k), 5))}`, `\\varphi=1{,}61803\\dots`];
  },

  duration: (p) => p.k * 0.7,

  draw(view, p, t) {
    const { w, h } = view;
    const squares: { x: number; y: number; s: number }[] = [];
    let box = { x0: 0, y0: 0, x1: 0, y1: 0 };
    for (let i = 0; i < p.k; i++) {
      const s = fib(i + 1);
      const side = (i + 3) % 4; // сторона прирастает по кругу: вправо, вверх, влево, вниз
      const sq =
        i === 0 ? { x: 0, y: 0, s }
        : side === 0 ? { x: box.x1, y: box.y0, s }
        : side === 1 ? { x: box.x0, y: box.y1, s }
        : side === 2 ? { x: box.x0 - s, y: box.y0, s }
        : { x: box.x0, y: box.y0 - s, s };
      squares.push(sq);
      box = { x0: Math.min(box.x0, sq.x), y0: Math.min(box.y0, sq.y), x1: Math.max(box.x1, sq.x + s), y1: Math.max(box.y1, sq.y + s) };
    }
    const k = Math.min((w - 30) / (box.x1 - box.x0), (h - 70) / (box.y1 - box.y0));
    const to = (x: number, y: number): P => [w / 2 + (x - (box.x0 + box.x1) / 2) * k, (h - 30) / 2 - (y - (box.y0 + box.y1) / 2) * k];
    squares.forEach((sq, i) => {
      if (t > 0 && t < i * 0.7) return;
      const grow = t === 0 ? 1 : step(t, i * 0.7, 0.7);
      shape(view, [to(sq.x, sq.y), to(sq.x + sq.s, sq.y), to(sq.x + sq.s, sq.y + sq.s), to(sq.x, sq.y + sq.s)], BLUE, 0.08, 1);
      if (sq.s * k > 18) text(view, `${sq.s}`, ...to(sq.x + sq.s / 2, sq.y + sq.s / 2), BLUE);
      // четверть окружности: центр в одном из углов квадрата
      const side = (i + 3) % 4;
      const [cx, cy, from] =
        side === 0 ? [sq.x, sq.y + sq.s, -Math.PI / 2]
        : side === 1 ? [sq.x, sq.y, 0]
        : side === 2 ? [sq.x + sq.s, sq.y, Math.PI / 2]
        : [sq.x + sq.s, sq.y + sq.s, Math.PI];
      curve(view, Array.from({ length: 25 }, (_, j) => {
        const a = from + (Math.PI / 2) * grow * (j / 24);
        return to(cx + sq.s * Math.cos(a), cy + sq.s * Math.sin(a));
      }), YELLOW, 2.5);
    });
    caption(view, Array.from({ length: p.k }, (_, i) => fib(i + 1)).join(', '));
  },

  judge(p, task) {
    return p.k === task.target
      ? { ok: true, message: `Верно: n = ${p.k}.` }
      : { ok: false, message: p.k < task.target ? 'Ещё далековато от φ.' : 'Точности хватает и раньше.' };
  },
};

const BALLS = 200;
/** Повторяемая «случайность», чтобы анимация не прыгала между кадрами. */
const coin = (ball: number, row: number) => {
  const x = Math.sin(ball * 127.1 + row * 311.7) * 43758.5453;
  return x - Math.floor(x) < 0.5 ? 0 : 1;
};
const choose = (total: number, k: number) => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (total - i + 1)) / i;
  return r;
};

export const galton: Scene = {
  section: 'Числа',
  nav: 'Доска Гальтона',
  title: 'Случайность складывается в колокол',
  subtitle: 'На каждом гвоздике шарик идёт влево или вправо. Одного не предсказать, а двести дают знакомую форму.',
  params: [{ key: 'rows', label: 'Рядов гвоздиков', unit: '', color: PURPLE, min: 3, max: 12, step: 1, value: 8 }],
  legend: [[BLUE, 'шарики'], [RED, 'ожидание по теории'], [PURPLE, 'гвоздики']],

  makeTask() {
    const rows = pick([5, 6, 7, 8, 10]);
    return {
      text: `Сколько нужно рядов, чтобы шанс попасть в самую крайнюю лунку стал 1/${2 ** rows}?`,
      fixed: {},
      target: rows,
      hint: `P=\\left(\\tfrac12\\right)^{${purple('n')}}`,
    };
  },

  formulas(p, task) {
    const law = `P(k)=\\dfrac{C_{${purple('n')}}^{k}}{2^{${purple('n')}}}`;
    if (task) return [law, `\\dfrac{1}{2^{${purple('?')}}}=\\dfrac{1}{${2 ** task.target}}`];
    return [law, `\\text{середина: }${red(n((choose(p.rows, Math.floor(p.rows / 2)) / 2 ** p.rows) * 100))}\\%`, `\\text{край: }\\dfrac{1}{${2 ** p.rows}}`];
  },

  duration: (p) => BALLS * 0.03 + p.rows * 0.18,

  draw(view, p, t) {
    const { w, h } = view;
    const rows = p.rows;
    const gap = Math.min((w - 40) / (rows + 1), 46);
    const rowH = (h * 0.45) / rows;
    const top = 30;
    const peg = (row: number, k: number): P => [w / 2 + (k - row / 2) * gap, top + row * rowH];
    for (let r = 0; r < rows; r++) for (let k = 0; k <= r; k++) dot(view, peg(r, k), 3, PURPLE);
    const bins = new Array<number>(rows + 1).fill(0);
    for (let b = 0; b < BALLS; b++) {
      const age = (t - b * 0.03) / 0.18;
      if (age < 0) break;
      let k = 0;
      for (let r = 0; r < Math.min(rows, Math.floor(age)); r++) k += coin(b, r);
      if (age >= rows) {
        bins[k]++;
        continue;
      }
      const r = Math.floor(age);
      const f = age - r;
      const [x0, y0] = peg(r, k);
      const [x1, y1] = peg(r + 1, k + coin(b, r));
      dot(view, [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f - 4], 3, BLUE);
    }
    const base = h - 52;
    const tall = h * 0.28;
    const expected = bins.map((_, k) => (BALLS * choose(rows, k)) / 2 ** rows);
    const max = Math.max(...expected) * 1.25;
    bins.forEach((count, k) => {
      const x = w / 2 + (k - rows / 2) * gap;
      view.ctx.fillStyle = BLUE;
      view.ctx.globalAlpha = 0.6;
      const height = Math.min(1, count / max) * tall;
      view.ctx.fillRect(x - gap * 0.4, base - height, gap * 0.8, height);
      view.ctx.globalAlpha = 1;
      line(view, x - gap * 0.4, base - (expected[k] / max) * tall, x + gap * 0.4, base - (expected[k] / max) * tall, RED, 2);
      if (count) text(view, `${count}`, x, base + 16, BLUE);
    });
    line(view, 0, base, w, base, C.dim);
    caption(view, `шариков в лунках: ${bins.reduce((a, b) => a + b, 0)} из ${BALLS}`);
  },

  judge(p, task) {
    return p.rows === task.target
      ? { ok: true, message: `Верно: при ${p.rows} рядах шанс 1/${2 ** p.rows}.` }
      : { ok: false, message: `При ${p.rows} рядах шанс 1/${2 ** p.rows}.` };
  },
};

export function kochPoints(depth: number): P[] {
  const h = Math.sqrt(3) / 2;
  let points: P[] = [[0, 0], [0.5, h], [1, 0], [0, 0]];
  for (let d = 0; d < depth; d++) {
    const next: P[] = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1];
      const [bx, by] = points[i];
      const dx = (bx - ax) / 3;
      const dy = (by - ay) / 3;
      const p1: P = [ax + dx, ay + dy];
      const tip: P = [p1[0] + dx / 2 - dy * h, p1[1] + dy / 2 + dx * h];
      next.push(p1, tip, [ax + 2 * dx, ay + 2 * dy], [bx, by]);
    }
    points = next;
  }
  return points;
}

export const koch: Scene = {
  section: 'Числа',
  nav: 'Снежинка Коха',
  title: 'Бесконечная граница вокруг конечной площади',
  subtitle: 'Каждый отрезок делим на три части и вместо средней ставим уголок. Периметр растёт без конца, а площадь — нет.',
  params: [{ key: 'depth', label: 'Шаг построения n', unit: '', color: BLUE, min: 0, max: 5, step: 1, value: 3 }],
  legend: [[BLUE, 'граница снежинки']],

  makeTask() {
    const times = pick([1.5, 2, 3, 4]);
    let k = 0;
    while ((4 / 3) ** k < times) k++;
    return {
      text: `На каком шаге периметр впервые станет минимум в ${ru(times)} раза больше, чем у треугольника?`,
      fixed: {},
      target: k,
      hint: `\\dfrac{P_{${blue('n')}}}{P_0}=\\left(\\tfrac43\\right)^{${blue('n')}}`,
    };
  },

  formulas(p, task) {
    const law = `P_{${blue('n')}}=P_0\\left(\\tfrac43\\right)^{${blue('n')}}`;
    if (task) return [law, `\\left(\\tfrac43\\right)^{${blue('?')}}`];
    return [law, `\\dfrac{P}{P_0}=${blue(n((4 / 3) ** p.depth, 3))}`, `\\dfrac{S}{S_0}=${n(8 / 5 - (3 / 5) * (4 / 9) ** p.depth, 3)}\\;\\to\\;1{,}6`];
  },

  duration: (p) => Math.max(0.5, p.depth * 1.2),

  draw(view, p, t) {
    const { w, h } = view;
    const depth = t === 0 ? p.depth : Math.min(p.depth, Math.floor(t / 1.2));
    const size = Math.min(w - 40, (h - 80) / 1.16);
    const to = ([x, y]: P): P => [w / 2 + (x - 0.5) * size, (h - 30) / 2 - (y - Math.sqrt(3) / 6) * size];
    shape(view, kochPoints(depth).map(to), BLUE, 0.12, 1.5);
    caption(view, `шаг ${depth}: сторон ${3 * 4 ** depth}`);
  },

  judge(p, task) {
    return p.depth === task.target
      ? { ok: true, message: `Верно: на шаге ${p.depth} периметр больше в ${ru((4 / 3) ** p.depth, 2)} раза.` }
      : { ok: false, message: `На шаге ${p.depth} периметр больше в ${ru((4 / 3) ** p.depth, 2)} раза.` };
  },
};

/** Все квадраты дерева Пифагора: ствол — отрезок от -0,5 до 0,5, ось y вверх. */
export function treeSquares(angle: number, depth: number) {
  const squares: { level: number; points: P[] }[] = [];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const grow = (p: P, q: P, level: number) => {
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const top0: P = [p[0] - dy, p[1] + dx];
    const top1: P = [q[0] - dy, q[1] + dx];
    squares.push({ level, points: [p, q, top1, top0] });
    if (level >= depth) return;
    const apex: P = [top0[0] + c * (dx * c - dy * s), top0[1] + c * (dy * c + dx * s)];
    grow(top0, apex, level + 1);
    grow(apex, top1, level + 1);
  };
  grow([-0.5, 0], [0.5, 0], 1);
  return squares;
}

export const tree: Scene = {
  section: 'Пифагор',
  nav: 'Дерево',
  title: 'Дерево Пифагора',
  subtitle: 'На квадрате строим прямоугольный треугольник, на его катетах — два новых квадрата, и так далее.',
  params: [
    { key: 'depth', label: 'Этажей', unit: '', color: GREEN, min: 1, max: 10, step: 1, value: 7 },
    { key: 'angle', label: 'Угол треугольника', unit: '°', color: RED, min: 25, max: 65, step: 1, value: 45 },
  ],
  legend: [[GREEN, 'квадраты'], [RED, 'угол наклона веток']],

  makeTask() {
    const depth = pick([4, 5, 6, 7, 8]);
    return {
      text: `Вырасти дерево ровно из ${2 ** depth - 1} квадратов.`,
      fixed: { angle: 45 },
      target: depth,
      hint: `1+2+4+\\dots+2^{${green('n')}-1}=2^{${green('n')}}-1`,
    };
  },

  formulas(p, task) {
    const law = `a^2+b^2=c^2`;
    if (task) return [law, `2^{${green('?')}}-1=${2 ** task.target - 1}`];
    return [law, `\\text{квадратов: }2^{${green(p.depth)}}-1=${green(2 ** p.depth - 1)}`, `\\text{площадь каждого этажа равна площади ствола}`];
  },

  duration: (p) => p.depth * 0.5,

  draw(view, p, t) {
    const { w, h } = view;
    const show = t === 0 ? p.depth : Math.min(p.depth, Math.floor(t / 0.5) + 1);
    const a = (p.angle * Math.PI) / 180;
    const colors = [GREEN, BLUE, YELLOW, PURPLE, RED];
    // сначала строим всё дерево в своих координатах, потом вписываем его в холст целиком
    const squares = treeSquares(a, p.depth);
    const xs = squares.flatMap((q) => q.points.map((v) => v[0]));
    const ys = squares.flatMap((q) => q.points.map((v) => v[1]));
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const top = Math.max(...ys);
    const size = Math.min((w - 30) / (x1 - x0), (h - 60) / top);
    const to = ([x, y]: P): P => [w / 2 + (x - (x0 + x1) / 2) * size, h - 40 - y * size];
    for (const q of squares) {
      if (q.level <= show) shape(view, q.points.map(to), colors[(q.level - 1) % colors.length], 0.18, 1);
    }
    caption(view, `квадратов: ${2 ** show - 1}`);
  },

  judge(p, task) {
    return p.depth === task.target
      ? { ok: true, message: `Верно: ${2 ** p.depth - 1} квадратов.` }
      : { ok: false, message: `Получилось ${2 ** p.depth - 1}.` };
  },
};
