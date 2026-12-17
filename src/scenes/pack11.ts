// Одиннадцатая пачка: информатика. Стек и очередь, хеш-таблица, дерево поиска, код Хаффмана, растровое изображение,
// перцептрон, RSA, маршрутизация пакетов, дерево решений.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, blue, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { TAU, clamp, finish, hint, judged, plot, split, stage, type Rect } from './kit.ts';
import { slab } from './pack2.ts';

const fullBox = (view: { w: number; h: number }): Rect => ({ x: 12, y: 28, w: view.w - 24, h: view.h - 68 });

// ——— Стек и очередь ———

export const stackQueue: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Стек и очередь',
  title: 'Последним пришёл — первым ушёл?',
  subtitle: 'Из стека достают последний положенный элемент, как верхнюю тарелку в стопке. Из очереди — самый первый, как в магазине. Один и тот же набор операций даёт разные результаты.',
  params: [
    { key: 'k', label: 'Положили элементов', unit: '', color: YELLOW, min: 3, max: 8, step: 1, value: 5 },
    { key: 'q', label: 'Структура (0 стек, 1 очередь)', unit: '', color: BLUE, min: 0, max: 1, step: 1, value: 0 },
    { key: 'pops', label: 'Достали элементов', unit: '', color: RED, min: 1, max: 3, step: 1, value: 2 },
  ],
  legend: [[YELLOW, 'в структуре'], [RED, 'вынутые']],

  makeTask() {
    const k = pick([4, 5, 6, 7]);
    const q = pick([0, 1]);
    const sum = q ? 3 : 2 * k - 1;
    return { text: `Числа 1, 2, …, ${k} положили по порядку, потом достали два элемента. Их сумма равна ${sum}. Какая это структура: 0 — стек, 1 — очередь?`, fixed: { k, pops: 2 }, target: q, hint: `\\text{стек: последним вошёл — первым вышел}` };
  },

  formulas(p, task) {
    const law = `\\text{стек}=\\text{LIFO},\\qquad\\text{очередь}=\\text{FIFO}`;
    if (task) return [law];
    const out = p.q ? Array.from({ length: p.pops }, (_, i) => i + 1) : Array.from({ length: p.pops }, (_, i) => p.k - i);
    return [law, `\\text{вынуто: }${yellow(out.join(',\\;'))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const out = p.q ? Array.from({ length: p.pops }, (_, i) => i + 1) : Array.from({ length: p.pops }, (_, i) => p.k - i);
    const rest = Array.from({ length: p.k }, (_, i) => i + 1).filter((v) => !out.includes(v));
    const cx = view.w / 2;
    if (!p.q) {
      const bh = Math.min(28, (view.h - 170) / Math.max(rest.length, 1));
      rest.forEach((v, i) => {
        const y = view.h - 80 - (i + 1) * bh;
        slab(view, cx - 40, y, 80, bh - 3, YELLOW, 4);
        text(view, `${v}`, cx, y + bh / 2 + 3, '#06100d');
      });
      text(view, 'вершина стека', cx, Math.max(46, view.h - 80 - rest.length * bh - 8), '#c9d2e8');
    } else {
      const w = Math.min(46, (view.w - 120) / Math.max(rest.length, 1));
      rest.forEach((v, i) => {
        slab(view, 60 + i * w, view.h / 2 - 12, w - 4, 28, YELLOW, 5);
        text(view, `${v}`, 60 + i * w + (w - 4) / 2, view.h / 2 + 7, '#06100d');
      });
      text(view, 'выход', 56, view.h / 2 - 22, '#c9d2e8', 'left');
      text(view, 'вход', 60 + rest.length * w, view.h / 2 - 22, '#c9d2e8', 'left');
    }
    out.forEach((v, i) => {
      slab(view, view.w - 90, 60 + i * 34, 54, 28, RED, 6);
      text(view, `${v}`, view.w - 63, 60 + i * 34 + 19, '#fff');
    });
    text(view, 'вынули', view.w - 63, 48, '#c9d2e8');
    text(view, p.q ? 'очередь: первым вошёл — первым вышел' : 'стек: последним вошёл — первым вышел', cx, view.h - 60, p.q ? BLUE : YELLOW);
    hint(view, 'Числа клали по порядку 1, 2, 3, …');
    finish(view, task ? 'Определи структуру' : `Вынуто: ${out.join(', ')}`);
  },

  judge(p, task) {
    const ok = p.q === task.target;
    return judged(ok, `Верно: это ${task.target ? 'очередь' : 'стек'}.`, `Для ${p.q ? 'очереди' : 'стека'} сумма была бы другой.`);
  },
};

// ——— Хеш-таблица ———

const KEYS = [17, 25, 38, 44, 51, 63, 70];
const collisions = (m: number) => {
  const cnt: Record<number, number> = {};
  for (const k of KEYS) cnt[k % m] = (cnt[k % m] ?? 0) + 1;
  return Object.values(cnt).reduce((s, c) => s + Math.max(0, c - 1), 0);
};
const BEST = Math.min(...Array.from({ length: 9 }, (_, i) => collisions(i + 5)));

export const hashTable: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Хеш-таблица',
  title: 'Куда положить ключ',
  subtitle: 'Хеш-функция превращает ключ в номер ячейки, здесь это остаток от деления на размер таблицы. Если два ключа попадают в одну ячейку, возникает столкновение, и поиск замедляется.',
  params: [{ key: 'm', label: 'Размер таблицы', unit: '', color: YELLOW, min: 5, max: 13, step: 1, value: 7 }],
  legend: [[YELLOW, 'ключ в ячейке'], [RED, 'столкновение']],

  makeTask() {
    return { text: 'В таблицу кладут ключи 17, 25, 38, 44, 51, 63, 70 по правилу «остаток от деления на размер». Подбери размер таблицы от 5 до 13, при котором столкновений меньше всего.', fixed: {}, target: BEST, hint: `h(k)=k\\bmod m` };
  },

  formulas(p, task) {
    const law = `h(k)=k\\bmod m`;
    if (task) return [law];
    return [law, `\\text{столкновений: }${red(n(collisions(p.m), 0))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const m = p.m;
    const w = Math.min(60, (view.w - 60) / m);
    const x0 = (view.w - w * m) / 2;
    const y0 = 80;
    const cells: number[][] = Array.from({ length: m }, () => []);
    KEYS.forEach((k) => cells[k % m].push(k));
    cells.forEach((c, i) => {
      slab(view, x0 + i * w + 2, y0, w - 4, 36, 'rgba(255,255,255,0.08)', 6);
      text(view, `${i}`, x0 + i * w + w / 2, y0 - 8, '#c9d2e8');
      c.forEach((k, j) => {
        slab(view, x0 + i * w + 4, y0 + 42 + j * 28, w - 8, 24, j ? RED : YELLOW, 5);
        text(view, `${k}`, x0 + i * w + w / 2, y0 + 59 + j * 28, '#06100d');
      });
    });
    text(view, `столкновений: ${collisions(m)}`, view.w / 2, view.h - 62, collisions(m) ? RED : GREEN);
    hint(view, 'Ключ k попадает в ячейку k mod m');
    finish(view, task ? 'Подбери размер таблицы' : `Размер ${m}: столкновений ${collisions(m)}`);
  },

  judge(p, task) {
    const ok = collisions(p.m) === task.target;
    return judged(ok, `Верно: размер ${p.m}.`, `При размере ${p.m} столкновений ${collisions(p.m)}, есть лучше.`);
  },
};

// ——— Дерево поиска ———

type Node = { k: number; l?: Node; r?: Node };
const insert = (t: Node | undefined, k: number): Node => {
  if (!t) return { k };
  if (k < t.k) t.l = insert(t.l, k);
  else t.r = insert(t.r, k);
  return t;
};
const TREE = [50, 30, 70, 20, 40, 60, 80, 35, 45].reduce<Node | undefined>((t, k) => insert(t, k), undefined)!;
const search = (x: number) => {
  const path: number[] = [];
  let t: Node | undefined = TREE;
  while (t) {
    path.push(t.k);
    if (x === t.k) return { path, found: true };
    t = x < t.k ? t.l : t.r;
  }
  return { path, found: false };
};

export const bst: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Дерево поиска',
  title: 'Двоичное дерево поиска',
  subtitle: 'В каждой вершине меньшие ключи лежат слева, а большие справа. Поэтому поиск на каждом шаге отбрасывает половину оставшегося дерева, и число сравнений порядка логарифма от числа ключей.',
  params: [{ key: 'x', label: 'Искомый ключ', unit: '', color: YELLOW, min: 1, max: 99, step: 1, value: 45 }],
  legend: [[YELLOW, 'путь поиска']],

  makeTask() {
    const k = pick([2, 3, 4]);
    return { text: `Найди ключ, который лежит в дереве и число сравнений при поиске которого равно ${k} (корень — первое сравнение).`, fixed: {}, target: k, hint: `\\text{глубина}\\le\\log_2 N` };
  },

  formulas(p, task) {
    const law = `x<k\\;\\Rightarrow\\;\\text{влево},\\quad x>k\\;\\Rightarrow\\;\\text{вправо}`;
    if (task) return [law];
    const s = search(p.x);
    return [law, `\\text{сравнений: }${yellow(n(s.path.length, 0))}${s.found ? '' : '\\;(\\text{ключа нет})'}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const s = search(p.x);
    const pos = new Map<number, P>();
    const place = (t: Node | undefined, depth: number, lo: number, hi: number) => {
      if (!t) return;
      const x = view.w * 0.08 + ((lo + hi) / 2) * view.w * 0.84;
      pos.set(t.k, [x, 66 + depth * Math.min(58, (view.h - 150) / 3.5)]);
      place(t.l, depth + 1, lo, (lo + hi) / 2);
      place(t.r, depth + 1, (lo + hi) / 2, hi);
    };
    place(TREE, 0, 0, 1);
    const walk = (t: Node | undefined) => {
      if (!t) return;
      for (const c of [t.l, t.r]) {
        if (c) {
          const a = pos.get(t.k)!;
          const b = pos.get(c.k)!;
          line(view, a[0], a[1], b[0], b[1], s.path.includes(t.k) && s.path.includes(c.k) ? YELLOW : 'rgba(255,255,255,0.3)', 2);
          walk(c);
        }
      }
    };
    walk(TREE);
    pos.forEach((q, k) => {
      dot(view, q, 15, s.path.includes(k) ? YELLOW : 'rgba(255,255,255,0.15)');
      text(view, `${k}`, q[0], q[1] + 5, s.path.includes(k) ? '#06100d' : '#fff');
    });
    text(view, s.found ? `ключ ${p.x} найден, сравнений: ${s.path.length}` : `ключа ${p.x} нет, сравнений: ${s.path.length}`, view.w / 2, view.h - 62, s.found ? GREEN : RED);
    hint(view, 'Жёлтым подсвечен путь поиска от корня');
    finish(view, task ? 'Подбери ключ' : `Сравнений: ${s.path.length}`);
  },

  judge(p, task) {
    const s = search(p.x);
    const ok = s.found && s.path.length === task.target;
    return judged(ok, `Верно: ключ ${p.x}.`, !s.found ? 'Такого ключа в дереве нет.' : `Число сравнений для этого ключа: ${s.path.length}.`);
  },
};

// ——— Код Хаффмана ———

const FREQ = [20, 15, 10, 5];
const huff = (fa: number) => {
  const f = [fa, ...FREQ];
  type H = { w: number; id: number; syms: number[] };
  let nodes: H[] = f.map((w, i) => ({ w, id: i, syms: [i] }));
  const len = f.map(() => 0);
  let id = f.length;
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.w - b.w || a.id - b.id);
    const [a, b] = nodes;
    for (const s of [...a.syms, ...b.syms]) len[s]++;
    nodes = [...nodes.slice(2), { w: a.w + b.w, id: id++, syms: [...a.syms, ...b.syms] }];
  }
  const total = f.reduce((s, w, i) => s + w * len[i], 0);
  return { len, total, sum: f.reduce((s, w) => s + w, 0) };
};

export const huffman: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Код Хаффмана',
  title: 'Короткие коды для частых букв',
  subtitle: 'Хаффман присваивает частым символам короткие коды, а редким — длинные. Дерево строится объединением двух самых редких символов, пока не останется один корень.',
  params: [{ key: 'fa', label: 'Частота символа A', unit: '%', color: YELLOW, min: 5, max: 60, step: 5, value: 25 }],
  legend: [[YELLOW, 'символ A']],

  makeTask() {
    return { text: 'Частоты символов B, C, D, E равны 20, 15, 10 и 5. Подбери наименьшую частоту символа A (с шагом 5), при которой его код станет однобитным.', fixed: {}, target: 1, hint: `\\text{средняя длина}=\\dfrac{\\sum f_i\\,\\ell_i}{\\sum f_i}` };
  },

  formulas(p, task) {
    const law = `\\bar\\ell=\\dfrac{\\sum f_i\\,\\ell_i}{\\sum f_i}`;
    if (task) return [law];
    const h = huff(p.fa);
    return [law, `\\bar\\ell=\\dfrac{${n(h.total, 0)}}{${n(h.sum, 0)}}=${yellow(n(h.total / h.sum, 2))}\\,\\text{бит}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const h = huff(p.fa);
    const f = [p.fa, ...FREQ];
    const names = ['A', 'B', 'C', 'D', 'E'];
    const y0 = 40;
    const rowH = Math.min(46, (view.h - y0 - 80) / 5.8);
    const bw = Math.min(view.w - 200, 300);
    f.forEach((w, i) => {
      const y = y0 + i * rowH;
      text(view, names[i], 34, y + rowH * 0.6, i === 0 ? YELLOW : '#fff');
      slab(view, 56, y, (w / 60) * bw, rowH - 6, i === 0 ? YELLOW : '#7c8cff', 5);
      text(view, `${w}`, 62 + (w / 60) * bw, y + rowH * 0.6, '#c9d2e8', 'left');
      text(view, `${h.len[i]}`, view.w - 40, y + rowH * 0.6, GREEN, 'right');
    });
    text(view, `средняя длина кода: ${ru(h.total / h.sum, 2)}`, view.w / 2, y0 + 5 * rowH + 14, '#fff');
    hint(view, 'Чем реже символ, тем длиннее его код');
    finish(view, task ? 'Подбери частоту A' : `Длина кода символа A в битах: ${h.len[0]}`);
  },

  judge(p, task) {
    const ok = huff(p.fa).len[0] === task.target && (p.fa <= 5 || huff(p.fa - 5).len[0] > task.target);
    return judged(ok, `Верно: частота ${p.fa} %.`, huff(p.fa).len[0] > task.target ? 'Символ A пока слишком редкий: его код длиннее одного бита.' : 'Можно меньше: подбери наименьшую частоту.');
  },
};

// ——— Растровое изображение ———

const fileBytes = (side: number, bits: number) => (side * side * bits) / 8;

export const raster: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Растровое изображение',
  title: 'Пиксели и размер файла',
  subtitle: 'Растровая картинка — сетка пикселей, у каждого есть цвет. Размер файла равен числу пикселей, умноженному на число бит на пиксель. Больше бит — больше оттенков и больше файл.',
  params: [
    { key: 'side', label: 'Сторона квадрата', unit: 'пикс.', color: YELLOW, min: 4, max: 64, step: 4, value: 16 },
    { key: 'bits', label: 'Бит на пиксель', unit: 'бит', color: BLUE, min: 1, max: 24, step: 1, value: 8 },
  ],
  legend: [[YELLOW, 'пиксель']],

  makeTask() {
    const bits = pick([8, 16, 24]);
    const side = pick([8, 16, 32, 48]);
    return { text: `Квадратная картинка, глубина цвета (бит на пиксель): ${bits}, имеет размер в байтах ${ru(fileBytes(side, bits), 0)}. Какова сторона квадрата в пикселях?`, fixed: { bits }, target: side, hint: `V=\\dfrac{a^{2}\\cdot b}{8}` };
  },

  formulas(p, task) {
    const law = `V=\\dfrac{a^{2}\\cdot b}{8}\\,\\text{байт}`;
    if (task) return [law];
    return [law, `V=\\dfrac{${yellow(n(p.side, 0))}^2\\cdot${blue(n(p.bits, 0))}}{8}=${green(n(fileBytes(p.side, p.bits), 0))}\\,\\text{байт}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const S = Math.min(view.w - 60, view.h - 150, 260);
    const x0 = (view.w - S) / 2;
    const y0 = 40;
    const cell = S / p.side;
    const levels = Math.max(2, 2 ** Math.min(p.bits, 8));
    for (let i = 0; i < p.side; i++) {
      for (let j = 0; j < p.side; j++) {
        const v = Math.sqrt(((i + 0.5) / p.side - 0.5) ** 2 + ((j + 0.5) / p.side - 0.5) ** 2) / 0.7071;
        const q = Math.round((1 - v) * (levels - 1)) / (levels - 1);
        const g = Math.round(255 * clamp(q, 0, 1));
        view.ctx.fillStyle = `rgb(${g},${Math.round(g * 0.85)},${Math.round(g * 0.4 + 40)})`;
        view.ctx.fillRect(x0 + j * cell, y0 + i * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
    text(view, `пикселей: ${p.side * p.side}, размер в байтах: ${ru(fileBytes(p.side, p.bits), 0)}`, view.w / 2, y0 + S + 28, YELLOW);
    hint(view, 'Меньше бит — меньше градаций цвета');
    finish(view, task ? 'Подбери сторону квадрата' : `Размер файла в байтах: ${ru(fileBytes(p.side, p.bits), 0)}`);
  },

  judge(p, task) {
    const ok = p.side === task.target;
    return judged(ok, `Верно: ${task.target} × ${task.target} пикселей.`, `Сейчас размер файла в байтах: ${ru(fileBytes(p.side, p.bits), 0)}.`);
  },
};

// ——— Перцептрон ———

const fire = (w1: number, w2: number, b: number, x1: number, x2: number) => (w1 * x1 + w2 * x2 + b > 0 ? 1 : 0);
const GATES: Record<string, number[]> = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], NAND: [1, 1, 1, 0], NOR: [1, 0, 0, 0] };
const GNAMES = ['AND', 'OR', 'NAND', 'NOR'];

export const perceptron: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Перцептрон',
  title: 'Нейрон, который выбирает',
  subtitle: 'Искусственный нейрон умножает входы на веса, прибавляет сдвиг и выдаёт 1, если результат больше нуля. Подбирая веса, его можно научить логическим операциям.',
  params: [
    { key: 'w1', label: 'Вес w₁', unit: '', color: RED, min: -2, max: 2, step: 0.5, value: 1 },
    { key: 'w2', label: 'Вес w₂', unit: '', color: BLUE, min: -2, max: 2, step: 0.5, value: 1 },
    { key: 'b', label: 'Сдвиг b', unit: '', color: YELLOW, min: -2, max: 2, step: 0.5, value: 0 },
  ],
  legend: [[GREEN, 'выход 1'], [RED, 'выход 0']],

  makeTask() {
    const g = pick([0, 1, 2, 3]);
    return { text: `Подбери веса и сдвиг, чтобы нейрон реализовал логическую операцию ${GNAMES[g]}: выходы для входов (0;0), (0;1), (1;0), (1;1) должны быть ${GATES[GNAMES[g]].join(', ')}.`, fixed: {}, target: g, hint: `y=[w_1x_1+w_2x_2+b>0]` };
  },

  formulas(p, task) {
    const law = `y=\\begin{cases}1,&w_1x_1+w_2x_2+b>0\\\\0,&\\text{иначе}\\end{cases}`;
    if (task) return [law];
    return [law, `${red(n(p.w1, 1))}x_1+${blue(n(p.w2, 1))}x_2+${yellow(n(p.b, 1))}>0`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const S = Math.min(view.w - 120, view.h - 140, 220);
    const x0 = view.w / 2 - S / 2;
    const y0 = 56;
    const X = (x: number): number => x0 + 20 + x * (S - 40);
    const Y = (y: number): number => y0 + S - 20 - y * (S - 40);
    slab(view, x0, y0, S, S, 'rgba(255,255,255,0.05)', 10);
    // граница решения
    view.ctx.save();
    view.ctx.beginPath();
    view.ctx.rect(x0, y0, S, S);
    view.ctx.clip();
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 24; j++) {
        const u = (i + 0.5) / 24 * 1.6 - 0.3;
        const v = (j + 0.5) / 24 * 1.6 - 0.3;
        view.ctx.fillStyle = p.w1 * u + p.w2 * v + p.b > 0 ? 'rgba(108,255,154,0.16)' : 'rgba(255,107,107,0.1)';
        view.ctx.fillRect(x0 + (i / 24) * S, y0 + S - ((j + 1) / 24) * S, S / 24 + 1, S / 24 + 1);
      }
    }
    view.ctx.restore();
    for (const [x1, x2] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      const y = fire(p.w1, p.w2, p.b, x1, x2);
      dot(view, [X(x1), Y(x2)], 14, y ? GREEN : RED);
      text(view, `${y}`, X(x1), Y(x2) + 5, '#06100d');
    }
    const out = [0, 1, 2, 3].map((i) => fire(p.w1, p.w2, p.b, i >> 1, i & 1));
    const gate = GNAMES.find((g) => GATES[g].every((v, i) => v === out[i]));
    text(view, `выходы: ${out.join(' ')} — ${gate ?? 'не стандартная операция'}`, view.w / 2, y0 + S + 30, gate ? GREEN : '#c9d2e8');
    text(view, 'x₁ →', x0 + S + 22, Y(0) + 4, '#c9d2e8');
    text(view, 'x₂ ↑', x0 + 10, y0 - 8, '#c9d2e8');
    hint(view, 'Зелёная область — где нейрон выдаёт 1');
    finish(view, task ? 'Подбери веса' : gate ? `Операция ${gate}` : 'Своя таблица выходов');
  },

  judge(p, task) {
    const want = GATES[GNAMES[task.target]];
    const out = [0, 1, 2, 3].map((i) => fire(p.w1, p.w2, p.b, i >> 1, i & 1));
    const ok = want.every((v, i) => v === out[i]);
    return judged(ok, `Верно: нейрон реализует ${GNAMES[task.target]}.`, `Сейчас выходы: ${out.join(', ')}.`);
  },
};

// ——— RSA ———

const modpow = (b: number, e: number, m: number) => {
  let r = 1;
  b %= m;
  while (e > 0) {
    if (e & 1) r = (r * b) % m;
    b = (b * b) % m;
    e >>= 1;
  }
  return r;
};
const RSA_N = 55;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

export const rsa: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Шифр RSA',
  title: 'Шифр с открытым ключом',
  subtitle: 'Для зашифровки сообщения m возводят в степень e и берут остаток от деления на n. Расшифровать может только тот, кто знает разложение n на простые множители. На маленьких числах это легко, на огромных — практически невозможно.',
  params: [
    { key: 'm', label: 'Сообщение', unit: '', color: YELLOW, min: 2, max: 50, step: 1, value: 8 },
    { key: 'e', label: 'Открытая экспонента e', unit: '', color: BLUE, min: 3, max: 13, step: 2, value: 3 },
  ],
  legend: [[YELLOW, 'сообщение'], [RED, 'шифртекст']],

  makeTask() {
    const e = pick([3, 7, 9]);
    const m = pick([4, 9, 12, 17, 23, 31, 42]);
    return { text: `Открытый ключ: n = 55, e = ${e}. Сообщение зашифровано, получено c = ${modpow(m, e, RSA_N)}. Подбери исходное сообщение.`, fixed: { e }, target: m, hint: `c=m^{e}\\bmod n` };
  },

  formulas(p, task) {
    const law = `c=m^{e}\\bmod n,\\qquad n=5\\cdot11=55`;
    if (task) return [law];
    return [law, `c=${yellow(n(p.m, 0))}^{${blue(n(p.e, 0))}}\\bmod55=${red(n(modpow(p.m, p.e, RSA_N), 0))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const c = modpow(p.m, p.e, RSA_N);
    const ok = gcd(p.e, 40) === 1;
    const cx = view.w / 2;
    const y = view.h / 2 - 20;
    const narrow = view.w < 400;
    const box = (x: number, yy: number, label: string, v: string, col: string) => {
      slab(view, x - 56, yy - 17, 112, 34, 'rgba(255,255,255,0.07)', 10);
      text(view, label, x, yy - 23, '#c9d2e8');
      text(view, v, x, yy + 6, col);
    };
    const items: [string, string, string][] = [['сообщение', `${p.m}`, YELLOW], [`m^${p.e} mod 55`, `${c}`, RED], ['расшифровано', ok ? `${p.m}` : '?', ok ? GREEN : '#c9d2e8']];
    if (narrow) {
      // на узком экране этапы идут сверху вниз
      items.forEach(([l, v, col], i) => {
        const yy = 62 + i * 52;
        slab(view, cx - 90, yy - 16, 180, 32, 'rgba(255,255,255,0.07)', 10);
        text(view, `${l}: ${v}`, cx, yy + 5, col);
        if (i < 2) vector(view, [cx, yy + 18], [cx, yy + 34], '#c9d2e8', '');
      });
      text(view, ok ? 'ключ e подходит' : 'e и 40 имеют общий делитель', cx, 62 + 3 * 52 - 14, ok ? GREEN : RED);
    } else {
      const gap = Math.min(150, (view.w - 140) / 2);
      items.forEach(([l, v, col], i) => box(cx + (i - 1) * gap, y, l, v, col));
      vector(view, [cx - gap + 58, y], [cx - 58, y], '#c9d2e8', '');
      vector(view, [cx + 58, y], [cx + gap - 58, y], '#c9d2e8', '');
      text(view, ok ? 'ключ e подходит: расшифровка возможна' : 'e и 40 имеют общий делитель: этот ключ плохой', cx, y + 70, ok ? GREEN : RED);
    }
    hint(view, 'Секретная экспонента d находится по e и числу 40');
    finish(view, task ? 'Подбери исходное сообщение' : `Шифртекст ${c}`);
  },

  judge(p, task) {
    const ok = p.m === task.target;
    return judged(ok, `Верно: сообщение ${task.target}.`, `Для такого сообщения шифртекст был бы ${modpow(p.m, p.e, RSA_N)}.`);
  },
};

// ——— Маршрутизация пакетов ———

const NODE: P[] = [[0.1, 0.5], [0.3, 0.2], [0.35, 0.8], [0.6, 0.2], [0.65, 0.8], [0.9, 0.5]];
const EDGE: [number, number, number][] = [[0, 1, 2], [0, 2, 5], [1, 2, 1], [1, 3, 4], [2, 4, 3], [3, 4, 1], [3, 5, 3], [4, 5, 2], [2, 3, 6]];
const dijkstra = (cut: number) => {
  const dist = NODE.map((_, i) => (i === 0 ? 0 : Infinity));
  const prev: number[] = NODE.map(() => -1);
  const done: boolean[] = NODE.map(() => false);
  for (let it = 0; it < NODE.length; it++) {
    let u = -1;
    dist.forEach((d, i) => {
      if (!done[i] && (u < 0 || d < dist[u])) u = i;
    });
    if (u < 0 || dist[u] === Infinity) break;
    done[u] = true;
    EDGE.forEach(([a, b, w], idx) => {
      if (idx + 1 === cut) return;
      for (const [s, t] of [[a, b], [b, a]]) {
        if (s === u && dist[u] + w < dist[t]) {
          dist[t] = dist[u] + w;
          prev[t] = u;
        }
      }
    });
  }
  const path: number[] = [];
  for (let v = 5; v >= 0; v = prev[v]) {
    path.unshift(v);
    if (prev[v] < 0) break;
  }
  return { d: dist[5], path };
};

export const routing: Scene = {
  alive: false,
  section: 'Графы',
  nav: 'Маршрутизация пакетов',
  title: 'Как пакет находит путь',
  subtitle: 'Маршрутизаторы знают задержку каждой линии и выбирают путь с наименьшей суммой. Если линия выходит из строя, пакет идёт в обход, и задержка меняется.',
  params: [{ key: 'cut', label: 'Оборванная линия (0 — все целы)', unit: '', color: RED, min: 0, max: 9, step: 1, value: 0 }],
  legend: [[YELLOW, 'путь пакета'], [RED, 'оборванная линия']],

  makeTask() {
    const base = dijkstra(0).d;
    const cands = EDGE.map((_, i) => i + 1).filter((i) => dijkstra(i).d !== base && dijkstra(i).d < Infinity);
    const e = pick(cands);
    return { text: `Пакет идёт от узла 0 к узлу 5, сейчас задержка ${base} мс. Оборви одну линию так, чтобы кратчайшая задержка стала ${dijkstra(e).d} мс.`, fixed: {}, target: dijkstra(e).d, hint: `d=\\sum w_i\\to\\min` };
  },

  formulas(p, task) {
    const law = `d=\\min\\sum_i w_i`;
    if (task) return [law];
    return [law, `d=${yellow(n(dijkstra(p.cut).d, 0))}\\,\\text{мс}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const box = fullBox(view);
    const X = (i: number): P => [box.x + 20 + NODE[i][0] * (box.w - 40), box.y + 24 + NODE[i][1] * (box.h - 70)];
    const r = dijkstra(p.cut);
    EDGE.forEach(([a, b, w], idx) => {
      const A = X(a);
      const B = X(b);
      const cut = idx + 1 === p.cut;
      const onPath = r.path.some((v, i) => i < r.path.length - 1 && ((v === a && r.path[i + 1] === b) || (v === b && r.path[i + 1] === a)));
      line(view, A[0], A[1], B[0], B[1], cut ? RED : onPath ? YELLOW : 'rgba(255,255,255,0.3)', onPath ? 4 : 2, cut ? [5, 5] : []);
      text(view, `${w}`, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 6, cut ? RED : '#c9d2e8');
    });
    NODE.forEach((_, i) => {
      dot(view, X(i), 13, i === 0 ? GREEN : i === 5 ? RED : '#7c8cff');
      text(view, `${i}`, X(i)[0], X(i)[1] + 5, '#06100d');
    });
    hint(view, 'Числа у линий — задержка в миллисекундах');
    if (task) text(view, Number.isFinite(r.d) ? `задержка ${r.d} мс` : 'связи нет', view.w / 2, box.y + box.h + 18, YELLOW);
    finish(view, task ? 'Подбери линию' : `Кратчайшая задержка ${r.d} мс`);
  },

  judge(p, task) {
    const d = dijkstra(p.cut).d;
    const ok = d === task.target;
    return judged(ok, `Верно: задержка ${d} мс.`, `При такой поломке задержка ${Number.isFinite(d) ? d : 'бесконечна'} мс.`);
  },
};

// ——— Дерево решений ———

const DATA: [number, number, number][] = [[1, 2, 0], [2, 7, 0], [3, 4, 0], [4, 8, 0], [5, 3, 0], [6, 6, 1], [7, 2, 1], [8, 7, 1], [9, 4, 1], [7, 9, 0], [3, 9, 1], [8, 3, 1]];
const gini = (set: [number, number, number][]) => {
  if (!set.length) return 0;
  const p1 = set.filter((s) => s[2] === 1).length / set.length;
  return 1 - p1 * p1 - (1 - p1) * (1 - p1);
};
const split2 = (feature: number, t: number) => {
  const left = DATA.filter((d) => d[feature] <= t);
  const right = DATA.filter((d) => d[feature] > t);
  return { left, right, g: (left.length * gini(left) + right.length * gini(right)) / DATA.length };
};
const BEST_T = Math.min(...Array.from({ length: 9 }, (_, i) => split2(0, i + 1).g));

export const decisionTree: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Дерево решений',
  title: 'Где провести границу',
  subtitle: 'Дерево решений делит данные порогом по одному признаку так, чтобы в каждой части было как можно меньше смеси классов. Чистоту части измеряют индексом Джини: у однородной группы он равен нулю.',
  params: [
    { key: 'f', label: 'Признак (0 — x, 1 — y)', unit: '', color: BLUE, min: 0, max: 1, step: 1, value: 0 },
    { key: 't', label: 'Порог', unit: '', color: YELLOW, min: 1, max: 9, step: 1, value: 5 },
  ],
  legend: [[GREEN, 'класс 1'], [RED, 'класс 0'], [YELLOW, 'порог']],

  makeTask() {
    return { text: 'Подбери порог по признаку x, при котором взвешенный индекс Джини двух частей наименьший.', fixed: { f: 0 }, target: BEST_T, hint: `G=\\dfrac{n_L G_L+n_R G_R}{n}` };
  },

  formulas(p, task) {
    const law = `G=1-p_0^2-p_1^2,\\qquad G_{\\text{разбиения}}=\\dfrac{n_L G_L+n_R G_R}{n}`;
    if (task) return [law];
    return [law, `G=${yellow(n(split2(p.f, p.t).g, 3))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const S = Math.min(view.w - 60, view.h - 130, 280);
    const x0 = view.w / 2 - S / 2;
    const y0 = 40;
    const X = (v: number) => x0 + (v / 10) * S;
    const Y = (v: number) => y0 + S - (v / 10) * S;
    slab(view, x0, y0, S, S, 'rgba(255,255,255,0.05)', 8);
    if (p.f === 0) line(view, X(p.t + 0.5), y0, X(p.t + 0.5), y0 + S, YELLOW, 2.5);
    else line(view, x0, Y(p.t + 0.5), x0 + S, Y(p.t + 0.5), YELLOW, 2.5);
    DATA.forEach(([x, y, c]) => dot(view, [X(x), Y(y)], 7, c ? GREEN : RED));
    const s = split2(p.f, p.t);
    text(view, `G = ${ru(s.g, 3)}  (до порога ${s.left.length}, после ${s.right.length})`, view.w / 2, y0 + S + 28, YELLOW);
    hint(view, 'Чем чище каждая часть, тем меньше индекс Джини');
    finish(view, task ? 'Подбери порог' : `Индекс разбиения ${ru(s.g, 3)}`);
  },

  judge(p, task) {
    const ok = p.f === 0 && Math.abs(split2(0, p.t).g - task.target) < 1e-9;
    return judged(ok, `Верно: порог ${p.t}.`, `Индекс разбиения сейчас ${ru(split2(p.f, p.t).g, 3)}, есть меньше.`);
  },
};

export const pack11Scenes: Scene[] = [stackQueue, hashTable, bst, huffman, raster, perceptron, rsa, routing, decisionTree];
void TAU;
void ring;
void plot;
void split;
