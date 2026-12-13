// Информатика: гонка сортировок и двоичный поиск.
import { line, text } from '../draw.ts';
import { pick } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, green, red, yellow } from './common.ts';
import { caption } from './euclid.ts';
import { noise } from './sky.ts';

/** order: 0 — вперемешку, 1 — почти по порядку, 2 — задом наперёд. */
export function start(size: number, order: number): number[] {
  const a = Array.from({ length: size }, (_, i) => i + 1);
  if (order === 2) return a.reverse();
  const swaps = order === 1 ? Math.ceil(size / 20) : size;
  for (let i = 0; i < swaps; i++) {
    const x = order === 1 ? Math.floor(noise(i + 900) * (size - 1)) : size - 1 - i;
    const y = order === 1 ? x + 1 : Math.floor(noise(i + 300) * (x + 1));
    [a[x], a[y]] = [a[y], a[x]];
  }
  return a;
}

/** Шаг: сравнение двух мест (value < 0) или запись value в место i. */
type Op = [i: number, j: number, value: number];

export function record(input: number[], algorithm: number): Op[] {
  const a = [...input];
  const ops: Op[] = [];
  const compare = (i: number, j: number) => ops.push([i, j, -1]);
  const write = (i: number, v: number) => { a[i] = v; ops.push([i, i, v]); };
  const swap = (i: number, j: number) => { const v = a[i]; write(i, a[j]); write(j, v); };
  if (algorithm === 0) { // пузырьком
    for (let end = a.length - 1, moved = true; moved; end--) {
      moved = false;
      for (let i = 0; i < end; i++) {
        compare(i, i + 1);
        if (a[i] > a[i + 1]) { swap(i, i + 1); moved = true; }
      }
    }
  } else if (algorithm === 1) { // вставками
    for (let i = 1; i < a.length; i++) {
      for (let j = i; j > 0; j--) {
        compare(j - 1, j);
        if (a[j - 1] <= a[j]) break;
        swap(j - 1, j);
      }
    }
  } else { // слиянием
    const sort = (lo: number, hi: number) => {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      sort(lo, mid);
      sort(mid, hi);
      const left = a.slice(lo, mid);
      const right = a.slice(mid, hi);
      let i = 0;
      let j = 0;
      for (let k = lo; k < hi; k++) {
        if (i < left.length && j < right.length) compare(lo + i, mid + j);
        write(k, j >= right.length || (i < left.length && left[i] <= right[j]) ? left[i++] : right[j++]);
      }
    };
    sort(0, a.length);
  }
  return ops;
}

const NAMES = ['Пузырьком', 'Вставками', 'Слиянием'];
const SECONDS = 12;
let cached = { key: '', from: [] as number[], ops: [] as Op[][] };

function race(size: number, order: number) {
  const key = `${size},${order}`;
  if (cached.key !== key) {
    const from = start(size, order);
    cached = { key, from, ops: [0, 1, 2].map((k) => record(from, k)) };
  }
  return cached;
}

export const sorting: Scene = {
  section: 'Алгоритмы',
  nav: 'Гонка сортировок',
  title: 'Гонка сортировок',
  subtitle: 'Три способа расставить столбики по росту. Все делают одинаковое число шагов в секунду — кто закончит первым?',
  params: [
    { key: 'size', label: 'Сколько столбиков', unit: '', color: YELLOW, min: 10, max: 100, step: 5, value: 40 },
    { key: 'order', label: 'Начало: 0 вперемешку, 1 почти готово, 2 наоборот', unit: '', color: GREEN, min: 0, max: 2, step: 1, value: 0 },
    { key: 'ans', label: 'Победит: 1 пузырьком, 2 вставками, 3 слиянием', unit: '', color: RED, min: 1, max: 3, step: 1, value: 1, taskOnly: true },
  ],
  legend: [[YELLOW, 'столбики'], [RED, 'сравниваются сейчас'], [GREEN, 'готово']],

  makeTask() {
    const [size, order] = pick([[60, 0], [80, 1], [60, 2], [100, 0], [50, 1]]);
    const counts = race(size, order).ops.map((o) => o.length);
    const target = counts.indexOf(Math.min(...counts)) + 1;
    const kind = ['вперемешку', 'почти по порядку', 'задом наперёд'][order];
    return {
      text: `${size} столбиков, стоят ${kind}. Кто закончит первым? Выбери номер и запусти гонку.`,
      fixed: { size, order },
      target,
      hint: `\\text{пузырёк и вставки: }\\sim ${red('n^2')},\\quad\\text{слияние: }\\sim ${green('n\\log n')}`,
    };
  },

  formulas(p, task) {
    const law = `\\text{вставки, пузырёк}\\sim ${yellow('n')}^2,\\quad \\text{слияние}\\sim ${yellow('n')}\\log_2 ${yellow('n')}`;
    if (task) return [law];
    const counts = race(p.size, p.order).ops.map((o) => o.length);
    return [law, `\\text{шагов: }${counts[0]},\\;${counts[1]},\\;${counts[2]}`];
  },

  duration: () => SECONDS,

  draw(view, p, t) {
    const { w, h } = view;
    const { from, ops } = race(p.size, p.order);
    const longest = Math.max(1, ...ops.map((o) => o.length));
    const step = Math.floor((longest * Math.min(t, SECONDS)) / SECONDS);
    const lane = (h - 30) / 3;
    ops.forEach((list, k) => {
      const a = [...from];
      const done = Math.min(step, list.length);
      for (let i = 0; i < done; i++) if (list[i][2] >= 0) a[list[i][0]] = list[i][2];
      const finished = done === list.length && t > 0;
      const active = !finished && done > 0 ? list[done - 1] : null;
      const bar = (w - 24) / a.length;
      const floor = lane * (k + 1) - 2;
      a.forEach((v, i) => {
        view.ctx.fillStyle = finished ? GREEN : active && (i === active[0] || i === active[1]) ? RED : YELLOW;
        const height = (v / a.length) * (lane - 26);
        view.ctx.fillRect(12 + i * bar, floor - height, Math.max(1, bar - 1), height);
      });
      line(view, 12, floor, w - 12, floor, '#333');
      text(view, `${NAMES[k]}: ${done} шагов${finished ? ' ✓' : ''}`, 12, floor - lane + 18, finished ? GREEN : '#ddd', 'left');
    });
    caption(view, step >= longest && t > 0 ? `Первым закончил способ «${NAMES[ops.map((o) => o.length).indexOf(Math.min(...ops.map((o) => o.length)))]}»` : 'Шаг — это сравнение или перестановка');
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Угадано: победил способ «${NAMES[task.target - 1]}».` }
      : { ok: false, message: `Победил способ «${NAMES[task.target - 1]}».` };
  },
};

/** Проверки при поиске числа x в 1..size делением пополам. */
export function halving(size: number, x: number) {
  const tries: { lo: number; hi: number; mid: number }[] = [];
  let lo = 1;
  let hi = size;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    tries.push({ lo, hi, mid });
    if (mid === x) break;
    if (mid < x) lo = mid + 1;
    else hi = mid - 1;
  }
  return tries;
}

export const search: Scene = {
  section: 'Алгоритмы',
  nav: 'Угадай число',
  title: 'Поиск делением пополам',
  subtitle: 'Загадано число. Если каждый раз спрашивать про середину и отбрасывать половину, хватает совсем немного вопросов.',
  params: [
    { key: 'size', label: 'Чисел всего', unit: '', color: YELLOW, min: 10, max: 2000, step: 10, value: 1000 },
    { key: 'where', label: 'Где загаданное', unit: '%', color: GREEN, min: 1, max: 100, step: 1, value: 73 },
    { key: 'ans', label: 'Твой ответ: вопросов в худшем случае', unit: '', color: RED, min: 1, max: 20, step: 1, value: 1, taskOnly: true },
  ],
  legend: [[YELLOW, 'где ещё может быть'], [RED, 'вопрос о середине'], [GREEN, 'загаданное число']],

  makeTask() {
    const size = pick([100, 500, 1000, 2000]);
    return {
      text: `Чисел ${size}. Сколько вопросов понадобится самое большее, если всегда делить пополам?`,
      fixed: { size },
      hidden: ['where'],
      target: Math.ceil(Math.log2(size + 1)),
      hint: `\\text{каждый вопрос делит остаток пополам: }2^{${red('k')}}>${yellow('n')}`,
    };
  },

  formulas(p, task) {
    const law = `${red('k')}_{\\max}=\\lceil\\log_2(${yellow('n')}+1)\\rceil`;
    if (task) return [law];
    return [law, `\\text{вопросов сейчас: }${red(halving(p.size, target(p)).length)},\\;\\text{перебором: }${green(target(p))}`];
  },

  duration: (p, task) => (task ? Math.ceil(Math.log2(p.size + 1)) : halving(p.size, target(p)).length) * 0.9,

  draw(view, p, t, task) {
    const { w, h } = view;
    // в задаче показываем самый долгий поиск
    const worst = task ? 1 : target(p);
    const tries = halving(p.size, worst);
    const shown = Math.min(tries.length, Math.ceil(t / 0.9));
    const row = Math.min(30, (h - 60) / Math.max(1, tries.length));
    const px = (v: number) => 14 + ((w - 28) * (v - 1)) / Math.max(1, p.size - 1);
    for (let i = 0; i <= shown && i < tries.length; i++) {
      const y = 20 + i * row;
      const { lo, hi, mid } = tries[i];
      line(view, 14, y, w - 14, y, '#222', 6);
      line(view, px(lo), y, Math.max(px(lo) + 2, px(hi)), y, YELLOW, 6);
      if (i < shown) {
        line(view, px(mid), y - 9, px(mid), y + 9, RED, 3);
        text(view, `${mid}?`, Math.min(w - 30, Math.max(30, px(mid))), y - 8, RED);
      }
    }
    line(view, px(worst), 8, px(worst), 20 + tries.length * row, GREEN, 1, [3, 4]);
    caption(view, shown === tries.length && t > 0 ? `Найдено ${worst} за ${tries.length} вопросов` : `Вопросов задано: ${shown}`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: хватит ${task.target} вопросов.` }
      : { ok: false, message: p.ans < task.target ? 'Столько вопросов не всегда хватит.' : 'Можно и быстрее.' };
  },
};

/** Загаданное число по положению в процентах. */
function target(p: Record<string, number>) {
  return Math.max(1, Math.round((p.size * p.where) / 100));
}
