// Информатика: двоичные числа, шифр Цезаря, лабиринт.
import { line, text, type View } from '../draw.ts';
import { lang } from '../i18n.ts';
import { pick } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { GREEN, YELLOW, curve, green, ring, yellow, type P } from './common.ts';
import { ball, glow, tint } from './chem-art.ts';
import { caption } from './euclid.ts';
import { noise } from './sky.ts';
import { backdrop, motes, near, panel } from './themes.ts';

const BITS = 6;
export const value = (p: Values) => Array.from({ length: BITS }, (_, i) => (p[`b${i}`] ? 2 ** (BITS - 1 - i) : 0)).reduce((a, b) => a + b, 0);

const bulbs = (view: View): P[] => Array.from({ length: BITS }, (_, i) => [view.w / 2 + (i - (BITS - 1) / 2) * Math.min(80, (view.w - 24) / BITS), view.h * 0.42]);

export const binary: Scene = {
  alive: true,
  section: 'Логика',
  nav: 'Двоичные числа',
  title: 'Числа из лампочек',
  subtitle: 'Компьютер знает только «горит» и «не горит». Нажимай на лампочки: каждая стоит вдвое больше соседней справа.',
  params: [],
  sample: { b0: 1, b2: 1, b4: 1 },
  legend: [['#ffd97a', 'горит — 1'], ['#555a66', 'не горит — 0']],

  makeTask() {
    const target = 5 + Math.floor(Math.random() * 59);
    return { text: `Зажги лампочки так, чтобы получилось число ${target}.`, fixed: {}, target, hint: `\\text{начни с самой большой: }32,16,8,4,2,1` };
  },

  solve: (task) => Object.fromEntries(Array.from({ length: BITS }, (_, i) => [`b${i}`, (task.target >> (BITS - 1 - i)) & 1])),

  formulas(p, task) {
    const law = `32,\\;16,\\;8,\\;4,\\;2,\\;1`;
    if (task) return [law];
    const parts = Array.from({ length: BITS }, (_, i) => (p[`b${i}`] ? 2 ** (BITS - 1 - i) : 0)).filter(Boolean);
    return [law, `${parts.length ? parts.join('+') : '0'}=${yellow(value(p))}`];
  },

  duration: () => 8,

  tap(view, p, x, y) {
    const i = bulbs(view).findIndex((at) => near(at, x, y, Math.min(38, (view.w - 24) / BITS / 2 + 4)));
    return i < 0 ? null : { [`b${i}`]: p[`b${i}`] ? 0 : 1 };
  },

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#1c130c', '#0a0705', '#ffb86b');
    motes(view, clock, '#ffcf8a', 14);
    // при запуске счётчик считает дальше
    const shown = t > 0 && t < 8 && !task ? (value(p) + Math.floor(t * 3)) % 64 : value(p);
    const at = bulbs(view);
    const r = Math.min(28, (w - 24) / BITS / 2.4);
    panel(view, 8, h * 0.42 + r + 18, w - 16, 60, '#c9925a', 0.18);
    at.forEach(([x, y], i) => {
      const on = (shown >> (BITS - 1 - i)) & 1;
      line(view, x, 0, x, y - r, '#3a2c20', 2);
      if (on) glow(view, [x, y], r * 3.2 + 3 * Math.sin(clock * 8 + i), '#ffcc55', 0.6);
      ball(view, [x, y], r, on ? '#ffd97a' : '#3b3f4a');
      const filament: P[] = [[x - 7, y + 6], [x - 3, y - 4], [x, y + 3], [x + 3, y - 4], [x + 7, y + 6]];
      curve(view, filament, on ? '#fff7d8' : '#6a7080', 2);
      view.ctx.fillStyle = '#8a929c';
      view.ctx.fillRect(x - r * 0.42, y - r - 8, r * 0.84, 10);
      text(view, String(on), x, y + r + 40, on ? '#ffd97a' : '#777');
      text(view, String(2 ** (BITS - 1 - i)), x, y + r + 64, '#b89a78');
    });
    view.ctx.fillStyle = '#ffd97a';
    view.ctx.font = '600 52px ui-sans-serif, system-ui, sans-serif';
    view.ctx.textAlign = 'center';
    view.ctx.fillText(task && value(p) === 0 ? '?' : String(shown), w / 2, h * 0.2);
    caption(view, `${shown.toString(2).padStart(BITS, '0')} в двоичной записи = ${shown}`);
  },

  judge(p, task) {
    return value(p) === task.target
      ? { ok: true, message: `Верно: ${task.target} = ${task.target.toString(2)}.` }
      : { ok: false, message: `Сейчас ${value(p)}, нужно ${task.target}.` };
  },
};

export const ALPHABET = lang === 'en' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
const LETTERS = ALPHABET.length;
export const caesar = (word: string, shift: number) => [...word].map((c) => ALPHABET[(ALPHABET.indexOf(c) + shift + LETTERS) % LETTERS]).join('');
const WORDS = lang === 'en' ? ['PANGEA', 'ARCHIMEDES', 'COMET', 'MOLECULE', 'LABYRINTH', 'EUREKA'] : ['ПАНГЕЯ', 'АРХИМЕД', 'КОМЕТА', 'МОЛЕКУЛА', 'ЛАБИРИНТ', 'ЭВРИКА'];

export const cipher: Scene = {
  alive: true,
  section: 'Логика',
  nav: 'Шифр Цезаря',
  title: 'Тайное письмо',
  subtitle: 'Каждую букву заменяют на ту, что стоит на несколько мест дальше по алфавиту. Покрути диск.',
  params: [
    { key: 'word', label: 'Слово', unit: '', color: GREEN, min: 1, max: 6, step: 1, value: 1 },
    { key: 'shift', label: 'Сдвиг', unit: 'букв', color: YELLOW, min: 0, max: LETTERS - 1, step: 1, value: 3 },
  ],
  legend: [['#e8d9b0', 'внешний диск — обычные буквы'], ['#ffd97a', 'внутренний — шифр']],

  makeTask() {
    const word = pick([1, 2, 3, 4, 5, 6]);
    const target = 3 + Math.floor(Math.random() * (LETTERS - 6));
    return { text: `Перехвачено письмо: ${caesar(WORDS[word - 1], target)}. Найди сдвиг, которым его зашифровали.`, fixed: { word }, hidden: ['word'], target, hint: `\\text{крути сдвиг, пока не получится слово}` };
  },

  formulas(p, task) {
    const law = `\\text{шифр}=(\\text{буква}+${yellow('k')})\\bmod ${LETTERS}`;
    if (task) return [law];
    return [law, `\\text{${WORDS[p.word - 1]}}\\to\\text{${caesar(WORDS[p.word - 1], p.shift)}}`];
  },

  duration: () => 6,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#22180c', '#0d0904', '#d8a848');
    motes(view, clock, '#e8c878', 14);
    const secret = caesar(WORDS[p.word - 1], task ? task.target : p.shift);
    const plain = task ? caesar(secret, -p.shift) : WORDS[p.word - 1];
    const R = Math.max(40, Math.min((w - 20) / 2, (h - 170) / 2));
    const centre: P = [w / 2, R + 12];
    const c = view.ctx;
    const disc = (r: number, fill: string, edge: string) => {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(centre[0], centre[1], r, 0, Math.PI * 2);
      c.fill();
      ring(view, centre, r, edge, 2);
    };
    glow(view, centre, R * 1.35, '#d8a848', 0.25);
    disc(R, '#4a3618', '#d8a848');
    disc(R - 22, '#2a1d0c', '#d8a848');
    disc(R - 46, '#5a421c', '#8a6a30');
    const turn = t > 0 && t < 6 ? p.shift * Math.min(1, t / 4) : p.shift;
    for (let i = 0; i < LETTERS; i++) {
      const a = (i / LETTERS) * Math.PI * 2 - Math.PI / 2;
      const b = ((i - turn) / LETTERS) * Math.PI * 2 - Math.PI / 2;
      const used = WORDS[p.word - 1].includes(ALPHABET[i]) && !task;
      text(view, ALPHABET[i], centre[0] + Math.cos(a) * (R - 11), centre[1] + Math.sin(a) * (R - 11) + 4, used ? '#ffffff' : '#c8b07a');
      text(view, ALPHABET[i], centre[0] + Math.cos(b) * (R - 34), centre[1] + Math.sin(b) * (R - 34) + 4, '#ffd97a');
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + clock * 0.2;
      ball(view, [centre[0] + Math.cos(a) * (R - 60), centre[1] + Math.sin(a) * (R - 60)], 4, '#d8a848');
    }
    ball(view, centre, 12, '#e8c060');
    const step = Math.min(30, (w - 24) / 10);
    const row = (word: string, y: number, color: string, back: string) => [...word].forEach((letter, i) => {
      const x = w / 2 + (i - (word.length - 1) / 2) * step;
      panel(view, x - step / 2 + 1, y - 16, step - 2, 24, back, 0.22);
      text(view, letter, x, y, color);
    });
    row(secret, h - 92, '#ffd97a', '#d8a848');
    row(plain, h - 56, '#ffffff', task ? '#8ce99a' : '#e8d9b0');
    caption(view, task ? `Сдвиг ${p.shift}: читается «${plain}»` : `Сдвиг ${p.shift}`);
  },

  judge(p, task) {
    return p.shift === task.target
      ? { ok: true, message: `Верно: сдвиг ${task.target}.` }
      : { ok: false, message: 'Пока получается бессмыслица.' };
  },
};

export const SIZE = 13;

/** Лабиринт: true — проход. Строится одинаково для одного и того же номера. */
export function maze(seed: number): boolean[] {
  const open = Array<boolean>(SIZE * SIZE).fill(false);
  const stack: [number, number][] = [[1, 1]];
  open[SIZE + 1] = true;
  let k = seed * 1000;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const ways = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dy]) => x + dx > 0 && x + dx < SIZE - 1 && y + dy > 0 && y + dy < SIZE - 1 && !open[(y + dy) * SIZE + x + dx]);
    if (!ways.length) { stack.pop(); continue; }
    const [dx, dy] = ways[Math.floor(noise(++k) * ways.length)];
    open[(y + dy / 2) * SIZE + x + dx / 2] = true;
    open[(y + dy) * SIZE + x + dx] = true;
    stack.push([x + dx, y + dy]);
  }
  // несколько лишних проходов, чтобы дорог стало больше одной
  for (let i = 0; i < 14; i++) {
    const x = 1 + Math.floor(noise(seed * 77 + i) * (SIZE - 2));
    const y = 1 + Math.floor(noise(seed * 99 + i) * (SIZE - 2));
    if ((x + y) % 2 === 1) open[y * SIZE + x] = true;
  }
  return open;
}

/** Обход: 1 — в ширину, 2 — в глубину. order — в каком порядке смотрели клетки. */
export function explore(seed: number, algo: number) {
  const open = maze(seed);
  const start = SIZE + 1;
  const goal = SIZE * (SIZE - 1) - 2;
  const from = new Map<number, number>([[start, -1]]);
  const list = [start];
  const order: number[] = [];
  while (list.length) {
    const at = algo === 1 ? list.shift()! : list.pop()!;
    order.push(at);
    if (at === goal) break;
    for (const next of [at - 1, at - SIZE, at + 1, at + SIZE]) {
      if (!open[next] || from.has(next)) continue;
      from.set(next, at);
      list.push(next);
    }
  }
  const path = [goal];
  while (from.get(path[0])! >= 0) path.unshift(from.get(path[0])!);
  return { order, path };
}

const ALGO = ['в ширину', 'в глубину'];

export const labyrinth: Scene = {
  alive: true,
  section: 'Алгоритмы',
  nav: 'Лабиринт',
  title: 'Как компьютер ищет выход',
  subtitle: 'Поиск в ширину расходится волной во все стороны. Поиск в глубину идёт по одному коридору до конца и только потом возвращается.',
  params: [
    { key: 'seed', label: 'Лабиринт', unit: '', color: GREEN, min: 1, max: 8, step: 1, value: 1 },
    { key: 'algo', label: 'Поиск: в ширину, в глубину', unit: '', color: YELLOW, min: 1, max: 2, step: 1, value: 1 },
  ],
  legend: [['#6fd8ff', 'просмотренные клетки'], [YELLOW, 'найденный путь'], ['#8ce99a', 'вход и выход']],

  makeTask() {
    const fair = [1, 2, 3, 4, 5, 6, 7, 8].filter((s) => explore(s, 1).order.length !== explore(s, 2).order.length);
    const seed = pick(fair);
    const target = explore(seed, 1).order.length < explore(seed, 2).order.length ? 1 : 2;
    return { text: 'Каким поиском выход в этом лабиринте найдётся, просмотрев меньше клеток? Проверь оба и оставь лучший.', fixed: { seed }, target, hint: `\\text{после запуска внизу написано, сколько клеток просмотрено}` };
  },

  formulas(p, task) {
    const law = `\\text{в ширину — путь всегда кратчайший}`;
    if (task) return [law];
    const { path } = explore(p.seed, p.algo);
    return [law, `\\text{${ALGO[p.algo - 1]}: путь }${green(path.length - 1)}\\text{ шагов}`];
  },

  duration: () => 7,

  draw(view, p, t, _task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#061510', '#020806', '#4fe0a0');
    const open = maze(p.seed);
    const { order, path } = explore(p.seed, p.algo);
    const cell = Math.min((w - 16) / SIZE, (h - 46) / SIZE);
    const left = (w - cell * SIZE) / 2;
    const at = (i: number): P => [left + ((i % SIZE) + 0.5) * cell, 8 + (Math.floor(i / SIZE) + 0.5) * cell];
    const seen = t === 0 ? 0 : Math.min(order.length, Math.floor((t / 5) * order.length));
    const c = view.ctx;
    for (let i = 0; i < SIZE * SIZE; i++) {
      const [x, y] = at(i);
      if (open[i]) {
        c.fillStyle = '#14241c';
        c.fillRect(x - cell / 2, y - cell / 2, cell + 0.5, cell + 0.5);
      } else {
        // живая изгородь
        ball(view, [x, y], cell * 0.56, '#2f7a44');
        ball(view, [x + (noise(i) - 0.5) * cell * 0.4, y + (noise(i + 5) - 0.5) * cell * 0.4], cell * 0.27, '#48a05a');
      }
    }
    for (let k = 0; k < seen; k++) {
      const fresh = Math.max(0, 1 - (seen - k) / 8);
      glow(view, at(order[k]), cell * 0.7, fresh > 0 ? '#d8f6ff' : '#3fb8ff', 0.4 + 0.5 * fresh);
    }
    const done = seen >= order.length && t > 0;
    if (done) {
      const grow = Math.min(path.length, Math.floor((t - 5) * path.length) + 1);
      const points = path.slice(0, Math.max(2, grow)).map(at);
      curve(view, points, tint('#ffd97a', 0.35), cell * 0.55);
      curve(view, points, YELLOW, 3);
      glow(view, at(path[Math.floor((clock * 9) % path.length)]), cell, '#fff2b0', 1);
    }
    for (const i of [SIZE + 1, SIZE * (SIZE - 1) - 2]) {
      glow(view, at(i), cell * 1.4, '#8ce99a', 0.6 + 0.2 * Math.sin(clock * 4));
      ball(view, at(i), cell * 0.3, '#8ce99a');
    }
    caption(view, t === 0 ? `Поиск ${ALGO[p.algo - 1]}. Нажми «Запустить»` : done ? `Просмотрено клеток: ${order.length}, путь: ${path.length - 1}` : `Ищу… клеток: ${seen}`);
  },

  judge(p, task) {
    return p.algo === task.target
      ? { ok: true, message: `Верно: поиск ${ALGO[task.target - 1]} посмотрел меньше клеток.` }
      : { ok: false, message: 'Другой поиск справляется быстрее.' };
  },
};
