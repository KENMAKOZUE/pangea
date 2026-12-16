// Вторая пачка тем из каталога: парабола, бинарный поиск, ханойские башни, решето Эратосфена, титрование,
// логистический рост, ПЦР, магнитуда землетрясений, цунами и парадокс дней рождения.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, red, ring, yellow, type P } from './common.ts';
import { fill, gradient, stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, split, stage, type Rect } from './kit.ts';
import { panel } from './themes.ts';
import type { View } from '../draw.ts';

const G = 9.81;
export const ease = (x: number) => x * x * (3 - 2 * x);
/** Скруглённый прямоугольник одним цветом или градиентом. */
export function slab(view: View, x: number, y: number, w: number, h: number, color: string | CanvasGradient, r = 4) {
  const c = view.ctx;
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
const rect = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ——— Парабола ———

const roots = (a: number, b: number, c: number): number[] => {
  if (Math.abs(a) < 1e-9) return Math.abs(b) < 1e-9 ? [] : [-c / b];
  const d = b * b - 4 * a * c;
  if (Math.abs(d) < 1e-9) return [-b / (2 * a)];
  return d < 0 ? [] : [(-b - Math.sqrt(d)) / (2 * a), (-b + Math.sqrt(d)) / (2 * a)].sort((x, y) => x - y);
};

export const parabola: Scene = {
  alive: false,
  section: 'Анализ',
  nav: 'Парабола',
  title: 'Парабола и её корни',
  subtitle: 'График y = ax² + bx + c — парабола. Знак a задаёт направление ветвей, а дискриминант — сколько раз кривая пересекает ось x.',
  params: [
    { key: 'a', label: 'Коэффициент a', unit: '', color: BLUE, min: -3, max: 3, step: 0.5, value: 1 },
    { key: 'b', label: 'Коэффициент b', unit: '', color: GREEN, min: -10, max: 10, step: 1, value: 2 },
    { key: 'c', label: 'Свободный член c', unit: '', color: YELLOW, min: -10, max: 10, step: 0.5, value: -3 },
  ],
  legend: [[BLUE, 'парабола'], [RED, 'корни'], [YELLOW, 'вершина']],

  makeTask() {
    const [a, b] = pick([[1, 2], [1, 4], [1, 6], [2, 4], [2, 8], [0.5, 2], [0.5, 4], [-1, 4], [-1, 6], [-2, 4]]);
    return {
      text: `У параболы y = ${ru(a)}x² ${b < 0 ? '−' : '+'} ${ru(Math.abs(b))}x + c коэффициенты a и b заданы. Подбери c, чтобы парабола ровно касалась оси x одной точкой.`,
      fixed: { a, b },
      target: (b * b) / (4 * a),
      hint: `D=b^2-4ac=0\\;\\Rightarrow\\;c=\\dfrac{b^2}{4a}`,
    };
  },

  formulas(p, task) {
    const base = `y=ax^2+bx+c,\\qquad D=b^2-4ac`;
    if (task) return [base];
    const d = p.b * p.b - 4 * p.a * p.c;
    const k = roots(p.a, p.b, p.c).length;
    return [base, `D=${blue(n(p.b, 0))}^2-4\\cdot${blue(n(p.a))}\\cdot${yellow(n(p.c))}=${green(n(d))}`, k === 2 ? `x_{1,2}=\\dfrac{-b\\pm\\sqrt{D}}{2a}` : k === 1 ? `D=0\\;\\Rightarrow\\;x=-\\dfrac{b}{2a}` : `D<0\\;\\Rightarrow\\;\\text{корней нет}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#10203a', '#070b16', '#7cc4ff');
    const box: Rect = { x: 12, y: 28, w: view.w - 24, h: view.h - 68 };
    const f = (x: number) => p.a * x * x + p.b * x + p.c;
    const at = plot(view, box, [{ color: BLUE, value: f, width: 3 }], { xmin: -6, xmax: 6, ymin: -10, ymax: 10, x: 'x', y: 'y' });
    // оси координат
    const o = at(0, 0);
    line(view, box.x, o[1], box.x + box.w, o[1], 'rgba(255,255,255,0.55)', 1.5);
    line(view, o[0], box.y, o[0], box.y + box.h, 'rgba(255,255,255,0.55)', 1.5);
    const rs = roots(p.a, p.b, p.c).filter((x) => Math.abs(x) <= 6);
    for (const r of rs) {
      mark(view, at(r, 0), RED);
      if (view.w > 420) text(view, `x = ${ru(r, 1)}`, at(r, 0)[0], at(r, 0)[1] + 18, RED);
    }
    if (Math.abs(p.a) > 1e-9) {
      const vx = -p.b / (2 * p.a);
      const vy = f(vx);
      if (Math.abs(vx) <= 6 && Math.abs(vy) <= 10) {
        mark(view, at(vx, vy), YELLOW);
        if (view.w > 420 && !task) text(view, `вершина (${ru(vx, 1)}; ${ru(vy, 1)})`, at(vx, vy)[0] + 8, at(vx, vy)[1] + (p.a > 0 ? 20 : -12), YELLOW, 'left');
      }
    }
    hint(view, 'Меняй коэффициенты и смотри, как движется кривая');
    const k = roots(p.a, p.b, p.c).length;
    finish(view, task ? 'Подбери коэффициент так, чтобы парабола коснулась оси' : Math.abs(p.a) < 1e-9 ? 'При a = 0 парабола превращается в прямую' : k === 2 ? 'Два корня: парабола дважды пересекает ось x' : k === 1 ? 'Один корень: парабола касается оси' : 'Корней нет: парабола не доходит до оси');
  },

  judge(p, task) {
    const ok = Math.abs(p.c - task.target) < 0.26;
    return judged(ok, `Верно: c = ${ru(task.target, 1)}, дискриминант равен нулю.`, p.b * p.b - 4 * p.a * p.c > 0 ? 'Парабола пересекает ось дважды: свободный член мал, подними вершину.' : 'Парабола не доходит до оси: свободный член слишком велик.');
  },
};

// ——— Бинарный поиск ———

/** Сколько сравнений нужно, чтобы найти x среди 1…100. */
export const binarySteps = (x: number) => {
  let lo = 1;
  let hi = 100;
  let s = 0;
  for (;;) {
    const mid = Math.floor((lo + hi) / 2);
    s++;
    if (mid === x || lo >= hi) return s;
    if (mid < x) lo = mid + 1;
    else hi = mid - 1;
  }
};

export const binary: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Бинарный поиск',
  title: 'Угадай число за семь шагов',
  subtitle: 'В упорядоченном списке сравнивают со средним и выбрасывают половину. Для ста чисел хватает семи шагов.',
  params: [{ key: 'x', label: 'Загаданное число', unit: '', color: YELLOW, min: 1, max: 100, step: 1, value: 37 }],
  legend: [[GREEN, 'ещё возможно'], [YELLOW, 'проверяемое число'], [BLUE, 'отброшено']],

  makeTask() {
    const k = pick([2, 3, 4, 5, 6, 7]);
    return {
      text: `Выбери число от 1 до 100 так, чтобы бинарный поиск нашёл его ровно за ${k} ${k < 5 ? 'шага' : 'шагов'}. Сравнение начинается со среднего числа 50.`,
      fixed: {},
      target: k,
      hint: `\\text{за }k\\text{ шагов:}\\;\\le 2^k-1\\;\\text{чисел}`,
    };
  },

  formulas(p, task) {
    const law = `k\\le\\lceil\\log_2(N+1)\\rceil`;
    if (task) return [law];
    return [law, `N=100\\;\\Rightarrow\\;k\\le ${n(Math.ceil(Math.log2(101)), 0)}`, `\\text{число }${yellow(n(p.x, 0))}\\text{ найдено за }${green(n(binarySteps(p.x), 0))}\\text{ шагов}`];
  },

  duration: (p) => clamp(binarySteps(p.x) * 1.1 + 1, 3, 9),

  draw(view, p, t, task) {
    stage(view, '#0f1d2b', '#070b12', '#7cffc4');
    const total = binarySteps(p.x);
    const dur = this.duration(p, task);
    const done = t > 0 ? Math.min(total, Math.floor((t / dur) * (total + 0.6))) : 0;
    let lo = 1;
    let hi = 100;
    let mid = Math.floor((lo + hi) / 2);
    for (let i = 1; i <= done; i++) {
      mid = Math.floor((lo + hi) / 2);
      if (mid === p.x) break;
      if (mid < p.x) lo = mid + 1;
      else hi = mid - 1;
      mid = Math.floor((lo + hi) / 2);
    }
    const found = done >= total;
    const cols = 20;
    const gap = 3;
    const cw = Math.min(46, (view.w - 36 - gap * (cols - 1)) / cols);
    const rows = 5;
    const ch = Math.min(cw * 1.1, (view.h - 150) / rows - gap);
    const x0 = (view.w - (cw * cols + gap * (cols - 1))) / 2;
    const y0 = 52;
    for (let v = 1; v <= 100; v++) {
      const cx = x0 + ((v - 1) % cols) * (cw + gap);
      const cy = y0 + Math.floor((v - 1) / cols) * (ch + gap);
      const alive = v >= lo && v <= hi;
      const probe = t > 0 && v === mid && !found;
      slab(view, cx, cy, cw, ch, probe ? YELLOW : v === p.x && found ? GREEN : alive ? 'rgba(124,255,196,0.28)' : 'rgba(124,140,255,0.1)', 3);
      if (cw > 20) text(view, String(v), cx + cw / 2, cy + ch / 2 + 4, probe ? '#10161f' : alive ? '#fff' : 'rgba(255,255,255,0.28)');
    }
    // счётчик шагов и пометка загаданного числа
    const cy = y0 + rows * (ch + gap) + 24;
    text(view, t > 0 ? `шаг ${done} из ${total}` : 'нажми «Запустить»', view.w / 2, cy, '#c9d2e8');
    const bar = Math.min(360, view.w - 80);
    slab(view, (view.w - bar) / 2, cy + 14, bar, 8, 'rgba(255,255,255,0.1)', 4);
    slab(view, (view.w - bar) / 2, cy + 14, (bar * done) / total, 8, GREEN, 4);
    text(view, `осталось чисел: ${Math.max(0, hi - lo + 1)}`, view.w / 2, cy + 44, 'rgba(255,255,255,0.6)');
    hint(view, 'Каждый шаг выбрасывает половину оставшегося');
    finish(view, found ? `Число ${p.x} найдено за ${total} ${total < 5 ? 'шага' : 'шагов'}` : task ? 'Подбери число и посмотри, сколько шагов нужно' : `Число ${p.x}: поиск займёт ${total} ${total < 5 ? 'шага' : 'шагов'}`);
  },

  judge(p, task) {
    const s = binarySteps(p.x);
    return judged(s === task.target, `Верно: число ${p.x} находится ровно за ${task.target}.`, s > task.target ? `Это число ищется за ${s} шагов: слишком много, возьми ближе к середине.` : `Это число находится быстрее, за ${s} шагов: возьми дальше от середины.`);
  },
};

// ——— Ханойские башни ———

const hanoiMoves = (k: number, a = 0, b = 2, c = 1, out: [number, number, number][] = []) => {
  if (k === 0) return out;
  hanoiMoves(k - 1, a, c, b, out);
  out.push([k, a, b]);
  hanoiMoves(k - 1, c, b, a, out);
  return out;
};

export const hanoi: Scene = {
  alive: false,
  section: 'Алгоритмы',
  nav: 'Ханойские башни',
  title: 'Ханойские башни',
  subtitle: 'Чтобы переложить башню из n дисков, нужно 2ⁿ − 1 ходов: каждый новый диск удваивает работу и добавляет один ход.',
  params: [{ key: 'disks', label: 'Число дисков', unit: '', color: BLUE, min: 1, max: 7, step: 1, value: 4 }],
  legend: [[BLUE, 'диски: чем больше, тем шире'], [YELLOW, 'диск в пути']],

  makeTask() {
    const k = pick([3, 4, 5, 6, 7]);
    return { text: `Наименьшее число ходов, за которое башню переносят по правилам головоломки, равно ${2 ** k - 1}. Сколько в башне дисков?`, fixed: {}, target: k, hint: `2^k-1=\\text{ходы}` };
  },

  formulas(p, task) {
    const law = `M(k)=2M(k-1)+1=2^k-1`;
    if (task) return [law];
    return [law, `M(${blue(n(p.disks, 0))})=2^{${blue(n(p.disks, 0))}}-1=${green(n(2 ** p.disks - 1, 0))}`];
  },

  duration: (p) => clamp((2 ** p.disks - 1) * 0.6, 2, 12),

  draw(view, p, t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const k = Math.round(p.disks);
    const moves = hanoiMoves(k);
    const dur = this.duration(p, task);
    const pos = t > 0 ? Math.min(moves.length, (t / dur) * moves.length) : 0;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const pegs: number[][] = [[], [], []];
    for (let d = k; d >= 1; d--) pegs[0].push(d);
    for (let i = 0; i < idx; i++) {
      const [d, from, to] = moves[i];
      pegs[from].pop();
      pegs[to].push(d);
    }
    const base = view.h - 100;
    const pw = view.w / 3;
    const dh = Math.min(26, (view.h - 220) / Math.max(5, k + 1));
    const maxW = Math.min(pw - 24, 190);
    const widthOf = (d: number) => 36 + ((maxW - 36) * (d - 1)) / Math.max(1, k - 1);
    const hue = (d: number) => `hsl(${230 + d * 14}, 70%, ${58 - d * 1.5}%)`;
    slab(view, 14, base, view.w - 28, 8, '#2b3358', 4);
    for (let i = 0; i < 3; i++) {
      const cx = pw * (i + 0.5);
      slab(view, cx - 3, base - (k + 1.4) * dh, 6, (k + 1.4) * dh, '#4a5486', 3);
    }
    const mover = idx < moves.length && t > 0 ? moves[idx] : null;
    if (mover) pegs[mover[1]].pop();
    for (let i = 0; i < 3; i++) {
      const cx = pw * (i + 0.5);
      pegs[i].forEach((d, level) => slab(view, cx - widthOf(d) / 2, base - (level + 1) * dh, widthOf(d), dh - 3, hue(d), 6));
    }
    if (mover) {
      const [d, from, to] = mover;
      const topY = base - (k + 1.8) * dh;
      const fromY = base - (pegs[from].length + 1) * dh;
      const toY = base - (pegs[to].length + 1) * dh;
      const u = ease(frac);
      const x = pw * (from + 0.5) + (pw * (to - from)) * clamp((frac - 0.3) / 0.4, 0, 1);
      const y = frac < 0.3 ? fromY + (topY - fromY) * ease(frac / 0.3) : frac < 0.7 ? topY : topY + (toY - topY) * ease((frac - 0.7) / 0.3);
      void u;
      slab(view, x - widthOf(d) / 2, y, widthOf(d), dh - 3, YELLOW, 6);
    }
    text(view, `ходов сделано: ${t > 0 ? Math.min(idx, moves.length) : 0} из ${moves.length}`, view.w / 2, view.h - 68, '#c9d2e8');
    hint(view, 'Перенеси башню вправо: большой диск не кладут на малый');
    finish(view, task ? 'Подбери число дисков под нужное число ходов' : `Дисков: ${k}, ходов: ${2 ** k - 1}`);
  },

  judge(p, task) {
    const ok = Math.round(p.disks) === task.target;
    return judged(ok, `Верно: дисков ${task.target}, значит ходов 2^${task.target} − 1 = ${2 ** task.target - 1}.`, 2 ** p.disks - 1 > 2 ** task.target - 1 ? 'Дисков слишком много: ходов получается больше.' : 'Дисков слишком мало: ходов получается меньше.');
  },
};

// ——— Решето Эратосфена ———

const primesTo = (N: number) => {
  const sieve = new Array(N + 1).fill(true);
  sieve[0] = sieve[1] = false;
  for (let i = 2; i * i <= N; i++) if (sieve[i]) for (let j = i * i; j <= N; j += i) sieve[j] = false;
  return sieve.reduce<number[]>((acc, v, i) => (v ? [...acc, i] : acc), []);
};

export const sieve: Scene = {
  alive: false,
  section: 'Числа',
  nav: 'Решето Эратосфена',
  title: 'Решето Эратосфена',
  subtitle: 'Вычёркиваем кратные двух, трёх, пяти, семи — всё, что остаётся, простые числа. Среди первых ста их ровно двадцать пять.',
  params: [{ key: 'N', label: 'Верхняя граница', unit: '', color: GREEN, min: 20, max: 100, step: 10, value: 50 }],
  legend: [[GREEN, 'простое число'], [YELLOW, 'делитель, чьи кратные вычёркиваем'], [BLUE, 'составное число']],

  makeTask() {
    const N = pick([20, 30, 40, 50, 70, 100]);
    return { text: `Среди чисел от 1 до N ровно ${primesTo(N).length} простых. Найди N: оно кратно десяти.`, fixed: {}, target: N, hint: `\\pi(N)=\\text{число простых}\\le N` };
  },

  formulas(p, task) {
    const law = `\\pi(N)\\approx\\dfrac{N}{\\ln N}`;
    if (task) return [law];
    const N = Math.round(p.N);
    return [law, `\\pi(${green(n(N, 0))})=${yellow(n(primesTo(N).length, 0))}\\;\\text{(точно)}`, `\\dfrac{N}{\\ln N}\\approx${n(N / Math.log(N), 1)}`];
  },

  duration: () => 8,

  draw(view, p, t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const N = Math.round(p.N);
    const small = primesTo(Math.floor(Math.sqrt(N)));
    const per = 8 / (small.length + 1);
    const step = t > 0 ? Math.min(small.length, Math.floor(t / per)) : small.length;
    const crossed = new Set<number>();
    for (let i = 0; i < Math.min(step + (t > 0 ? 1 : 0), small.length); i++) for (let j = small[i] * small[i]; j <= N; j += small[i]) crossed.add(j);
    const cur = t > 0 && step < small.length ? small[step] : 0;
    const cols = 10;
    const rows = Math.ceil(N / cols);
    const gap = 4;
    const cw = Math.min(54, (view.w - 40 - gap * (cols - 1)) / cols);
    const ch = Math.min(cw, (view.h - 150) / rows - gap);
    const x0 = (view.w - (cw * cols + gap * (cols - 1))) / 2;
    for (let v = 1; v <= N; v++) {
      const cx = x0 + ((v - 1) % cols) * (cw + gap);
      const cy = 46 + Math.floor((v - 1) / cols) * (ch + gap);
      const dead = v === 1 || crossed.has(v) && v !== cur;
      const prime = t === 0 ? primesTo(N).includes(v) : !dead && v > 1 && (v === cur || !crossed.has(v));
      slab(view, cx, cy, cw, ch, v === cur ? YELLOW : dead ? 'rgba(124,140,255,0.1)' : prime ? 'rgba(124,255,196,0.3)' : 'rgba(255,255,255,0.08)', 4);
      text(view, String(v), cx + cw / 2, cy + ch / 2 + 4, v === cur ? '#10161f' : dead ? 'rgba(255,255,255,0.25)' : '#fff');
    }
    const found = primesTo(N).length;
    hint(view, 'Нажми «Запустить»: решето пройдётся по числам');
    finish(view, t > 0 && step < small.length ? `Вычёркиваем кратные ${cur}` : task ? 'Подбери границу и посчитай простые' : `До ${N} простых чисел: ${found}`);
  },

  judge(p, task) {
    const ok = Math.round(p.N) === task.target;
    return judged(ok, `Верно: до ${task.target} ровно ${primesTo(task.target).length} простых.`, primesTo(Math.round(p.N)).length > primesTo(task.target).length ? 'Простых получается больше нужного: возьми границу меньше.' : 'Простых получается меньше нужного: возьми границу больше.');
  },
};

// ——— Титрование ———

const acidVol = 20;
const baseConc = 0.1;
const phAfter = (acid: number, v: number) => {
  const nA = acid * acidVol;
  const nB = baseConc * v;
  const tot = acidVol + v;
  if (Math.abs(nA - nB) < 1e-6) return 7;
  return nA > nB ? -Math.log10((nA - nB) / tot) : 14 + Math.log10((nB - nA) / tot);
};

export const titration: Scene = {
  alive: false,
  section: 'Реакции',
  nav: 'Титрование',
  title: 'Титрование кислоты щёлочью',
  subtitle: 'Щёлочь по каплям добавляют к кислоте, пока индикатор не изменит цвет. Тогда количества кислоты и щёлочи равны.',
  params: [
    { key: 'acid', label: 'Концентрация кислоты', unit: 'моль/л', color: RED, min: 0.05, max: 0.3, step: 0.05, value: 0.1 },
    { key: 'V', label: 'Добавлено щёлочи', unit: 'мл', color: BLUE, min: 0, max: 70, step: 0.5, value: 10 },
  ],
  legend: [[BLUE, 'щёлочь в бюретке'], [RED, 'кислота в колбе'], [YELLOW, 'кривая pH']],

  makeTask() {
    const acid = pick([0.1, 0.15, 0.2, 0.25]);
    return { text: `В колбе 20 мл соляной кислоты с концентрацией ${ru(acid, 2)} моль/л. Добавляют щёлочь NaOH 0,1 моль/л. Сколько миллилитров нужно, чтобы кислота нейтрализовалась?`, fixed: { acid }, target: (acid * acidVol) / baseConc, hint: `c_AV_A=c_BV_B` };
  },

  formulas(p, task) {
    const law = `c_AV_A=c_BV_B`;
    if (task) return [law];
    const eq = (p.acid * acidVol) / baseConc;
    return [law, `V_B=\\dfrac{${red(n(p.acid, 2))}\\cdot20}{0{,}1}=${green(n(eq, 1))}\\,\\text{мл}`, `\\mathrm{pH}=${yellow(n(phAfter(p.acid, p.V), 1))}`];
  },

  duration: () => 5,

  draw(view, p, t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const V = t > 0 ? p.V * Math.min(1, t / 4) : p.V;
    const ph = phAfter(p.acid, V);
    const [pane, chart] = split(view, 0.42);
    const cx = pane.x + pane.w / 2;
    const top = pane.y + 16;
    // бюретка
    const bh = Math.min(130, pane.h * 0.36);
    slab(view, cx - 9, top, 18, bh, 'rgba(255,255,255,0.12)', 6);
    const left = 1 - V / 70;
    slab(view, cx - 7, top + bh * (1 - left) + 2, 14, bh * left - 4, '#5aa8ff', 5);
    for (let i = 0; i <= 7; i++) line(view, cx + 9, top + (bh * i) / 7, cx + 15, top + (bh * i) / 7, 'rgba(255,255,255,0.4)');
    slab(view, cx - 3, top + bh, 6, 16, 'rgba(255,255,255,0.3)', 2);
    if (t > 0 && t < 4) dot(view, [cx, top + bh + 22 + ((t * 8) % 1) * 30], 3, '#5aa8ff');
    // колба: бесцветная до равновесия, розовая после
    const fy = top + bh + 40;
    const fh = Math.min(100, pane.y + pane.h - fy - 26);
    const pink = clamp((ph - 7.5) / 2, 0, 1);
    const c = view.ctx;
    c.beginPath();
    c.moveTo(cx - 12, fy);
    c.lineTo(cx - 12, fy + fh * 0.25);
    c.lineTo(cx - 50, fy + fh);
    c.lineTo(cx + 50, fy + fh);
    c.lineTo(cx + 12, fy + fh * 0.25);
    c.lineTo(cx + 12, fy);
    c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.lineWidth = 2;
    c.stroke();
    c.save();
    c.clip();
    c.fillStyle = `rgba(${Math.round(150 + 90 * pink)}, ${Math.round(190 - 100 * pink)}, ${Math.round(235 - 40 * pink)}, ${0.3 + 0.45 * pink})`;
    c.fillRect(cx - 60, fy + fh * 0.45, 120, fh);
    c.restore();
    text(view, ph > 8 ? 'индикатор розовый' : ph < 6 ? 'кислая среда' : 'почти нейтральная', cx, pane.y + pane.h - 4, '#c9d2e8');
    // кривая pH
    const at = plot(view, chart, [{ color: YELLOW, value: (v) => phAfter(p.acid, v), width: 2.5 }], { xmax: 70, ymin: 0, ymax: 14, x: 'мл щёлочи', y: 'pH' });
    line(view, ...at(0, 7), ...at(70, 7), 'rgba(255,255,255,0.28)', 1, [4, 4]);
    mark(view, at(V, ph), RED);
    hint(view, 'Добавляй щёлочь: у точки эквивалентности pH резко прыгает');
    finish(view, task ? 'Найди объём, при котором pH равно 7' : `Добавлено ${ru(V, 1)} мл, pH = ${ru(ph, 1)}`);
  },

  judge(p, task) {
    const ok = Math.abs(p.V - task.target) < 0.26;
    return judged(ok, `Верно: ${ru(task.target, 1)} мл, количества вещества кислоты и щёлочи равны.`, p.V < task.target ? 'Кислота ещё осталась в колбе: щёлочи добавлено мало.' : 'Щёлочи добавлено больше нужного: раствор стал щелочным.');
  },
};

// ——— Логистический рост ———

const logistic = (K: number, r: number, N0: number, t: number) => K / (1 + ((K - N0) / N0) * Math.exp(-r * t));

export const growth: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'Логистический рост',
  title: 'Колония бактерий в чашке',
  subtitle: 'Сначала колония растёт почти по экспоненте, потом пища и место заканчиваются, и численность выходит на плато K.',
  params: [
    { key: 'r', label: 'Скорость роста r', unit: '1/ч', color: GREEN, min: 0.1, max: 1, step: 0.01, value: 0.4 },
    { key: 'K', label: 'Ёмкость среды K', unit: 'кл.', color: BLUE, min: 200, max: 2000, step: 100, value: 1000 },
  ],
  legend: [[GREEN, 'число бактерий N(t)'], [BLUE, 'ёмкость среды K'], [YELLOW, 'половина ёмкости, рост самый быстрый']],

  makeTask() {
    const T = pick([8, 10, 12, 15]);
    const K = 1000;
    return { text: `Колония из 10 клеток живёт в чашке с ёмкостью ${K}. Какой должна быть скорость роста r, чтобы колония достигла половины ёмкости ровно за ${T} часов?`, fixed: { K }, target: Math.log((K - 10) / 10) / T, hint: `r=\\dfrac{\\ln((K-N_0)/N_0)}{T}` };
  },

  formulas(p, task) {
    const law = `N(t)=\\dfrac{K}{1+\\frac{K-N_0}{N_0}e^{-rt}}`;
    if (task) return [law];
    const th = Math.log((p.K - 10) / 10) / p.r;
    return [law, `N=\\dfrac{K}{2}\\;\\text{при}\\;t=\\dfrac{\\ln((K-N_0)/N_0)}{r}=${yellow(n(th, 1))}\\,\\text{ч}`];
  },

  duration: () => 8,

  draw(view, p, t, task) {
    stage(view, '#0f1d17', '#060d0a', '#7cffa8');
    const [pane, chart] = split(view, 0.42);
    const xmax = 30;
    const hours = t > 0 ? (t / this.duration(p, task)) * xmax : 0;
    const N = logistic(p.K, p.r, 10, hours);
    // чашка Петри: колонии лежат по спирали, поэтому узор не дрожит
    const cx = pane.x + pane.w / 2;
    const cy = pane.y + pane.h / 2;
    const R = Math.min(pane.w, pane.h) / 2 - 10;
    const shell = view.ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R);
    shell.addColorStop(0, 'rgba(255,230,140,0.22)');
    shell.addColorStop(1, 'rgba(255,230,140,0.08)');
    view.ctx.fillStyle = shell;
    view.ctx.beginPath();
    view.ctx.arc(cx, cy, R, 0, TAU);
    view.ctx.fill();
    ring(view, [cx, cy], R, 'rgba(255,255,255,0.45)', 2);
    const shown = Math.round((N / 2000) * 260);
    for (let i = 0; i < shown; i++) {
      const rr = (R - 8) * Math.sqrt((i + 0.5) / 260);
      const a = i * 2.39996;
      dot(view, [cx + rr * Math.cos(a), cy + rr * Math.sin(a)], 3, GREEN, 0.85);
    }
    text(view, `${Math.round(N)}`, cx, cy + R + 14, '#c9d2e8');
    const at = plot(view, chart, [{ color: GREEN, value: (x) => logistic(p.K, p.r, 10, x), width: 2.5 }], { xmax, ymin: 0, ymax: 2000, x: 'часы', y: 'бактерии', till: t > 0 ? hours : xmax });
    line(view, ...at(0, p.K), ...at(xmax, p.K), BLUE, 1.5, [6, 5]);
    line(view, ...at(0, p.K / 2), ...at(xmax, p.K / 2), 'rgba(255,224,102,0.45)', 1, [3, 4]);
    mark(view, at(hours, N), YELLOW);
    hint(view, 'Нажми «Запустить»: колония растёт по часам');
    finish(view, task ? 'Подбери скорость роста под условие' : N > p.K * 0.95 ? 'Колония заполнила чашку: рост остановился' : N > p.K / 2 ? 'Рост замедляется: ресурсы заканчиваются' : 'Пока ресурсов много, рост почти экспоненциальный');
  },

  judge(p, task) {
    const ok = Math.abs(p.r - task.target) < 0.011;
    return judged(ok, `Верно: r ≈ ${ru(task.target, 2)} в час.`, p.r > task.target ? 'Колония растёт быстрее: половины ёмкости она достигнет раньше срока.' : 'Колония растёт медленнее: половины ёмкости она достигнет позже срока.');
  },
};

// ——— ПЦР ———

export const pcr: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'ПЦР',
  title: 'ПЦР: размножение ДНК',
  subtitle: 'Нагрев разделяет цепи, остывание даёт праймерам сесть, полимераза достраивает. Каждый цикл удваивает число копий: после n циклов их 2ⁿ.',
  params: [{ key: 'cycles', label: 'Число циклов', unit: '', color: GREEN, min: 0, max: 30, step: 1, value: 10 }],
  legend: [[GREEN, 'молекулы ДНК'], [RED, 'нагрев 95 °C'], [BLUE, 'остывание 55 °C'], [YELLOW, 'достройка 72 °C']],

  makeTask() {
    const [target, label] = pick<[number, string]>([[1e3, 'тысячи'], [1e4, 'десяти тысяч'], [1e5, 'ста тысяч'], [1e6, 'миллиона'], [1e9, 'миллиарда']]);
    return { text: `Из одной молекулы ДНК нужно получить копий не меньше ${label}, затратив как можно меньше циклов. Сколько циклов нужно?`, fixed: {}, target: Math.ceil(Math.log2(target)), hint: `2^n\\ge N\\;\\Rightarrow\\;n=\\lceil\\log_2N\\rceil` };
  },

  formulas(p, task) {
    const law = `N=N_0\\cdot2^n`;
    if (task) return [law];
    return [law, `N=2^{${green(n(p.cycles, 0))}}=${yellow(n(2 ** p.cycles, 0))}`];
  },

  duration: (p) => clamp(p.cycles * 0.5 + 1, 2, 8),

  draw(view, p, t, task) {
    stage(view, '#101a2e', '#070b16', '#7cffc4');
    const [pane, chart] = split(view, 0.4);
    const dur = this.duration(p, task);
    const c = t > 0 ? Math.min(p.cycles, (t / dur) * p.cycles) : p.cycles;
    const whole = Math.floor(c);
    const part = c - whole;
    const copies = 2 ** whole;
    // пробирка: копии — одинаковые коротенькие двойные чёрточки по спирали
    const cx = pane.x + pane.w / 2;
    const top = pane.y + 12;
    const tw = Math.min(110, pane.w * 0.55);
    const th = pane.h - 56;
    slab(view, cx - tw / 2, top, tw, th, 'rgba(255,255,255,0.08)', 12);
    ring(view, [cx, top + th / 2], 0, 'transparent');
    const shown = Math.min(copies, 70);
    for (let i = 0; i < shown; i++) {
      const rr = Math.sqrt((i + 0.5) / 70);
      const a = i * 2.39996;
      const x = cx + (tw / 2 - 12) * rr * Math.cos(a);
      const y = top + th / 2 + (th / 2 - 14) * rr * Math.sin(a);
      line(view, x - 6, y - 1.5, x + 6, y - 1.5, GREEN, 2);
      line(view, x - 6, y + 1.5, x + 6, y + 1.5, GREEN, 2);
    }
    const phases: [string, string][] = [['разделение цепей', RED], ['присоединение праймеров', BLUE], ['достройка', YELLOW]];
    const ph = phases[Math.min(2, Math.floor(part * 3))];
    if (t > 0) text(view, ph[0], cx, pane.y + pane.h - 6, ph[1]);
    const lg = (x: number) => Math.log10(2 ** x);
    const at = plot(view, chart, [{ color: GREEN, value: lg, width: 2.5 }], { xmax: 30, ymin: 0, ymax: 9.5, x: 'циклы', y: 'lg N' });
    mark(view, at(c, lg(c)), YELLOW);
    line(view, ...at(0, 6), ...at(30, 6), 'rgba(255,255,255,0.28)', 1, [4, 4]);
    if (chart.w > 160) text(view, 'миллион', at(30, 6)[0] - 4, at(30, 6)[1] - 4, 'rgba(255,255,255,0.5)', 'right');
    hint(view, 'Нажми «Запустить»: цикл за циклом копий становится вдвое больше');
    finish(view, task ? 'Подбери число циклов под нужное число копий' : `Циклов: ${whole}, копий: ${copies}`);
  },

  judge(p, task) {
    const ok = Math.round(p.cycles) === task.target;
    return judged(ok, `Верно: циклов ${task.target}, копий 2^${task.target} = ${2 ** task.target}.`, p.cycles > task.target ? 'Циклов больше нужного: можно остановиться раньше.' : 'Циклов не хватает: копий получится меньше.');
  },
};

// ——— Магнитуда землетрясений ———

const logE = (m: number) => 1.5 * m + 4.8;

export const magnitude: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Магнитуда',
  title: 'Магнитуда и энергия землетрясений',
  subtitle: 'Шкала логарифмическая: на каждую единицу магнитуды амплитуда колебаний растёт в 10 раз, а выделившаяся энергия в 32.',
  params: [
    { key: 'm1', label: 'Магнитуда первого', unit: '', color: BLUE, min: 3, max: 9, step: 0.1, value: 5 },
    { key: 'm2', label: 'Магнитуда второго', unit: '', color: RED, min: 3, max: 9, step: 0.1, value: 7 },
  ],
  legend: [[BLUE, 'первое землетрясение'], [RED, 'второе землетрясение']],

  makeTask() {
    const m1 = pick([4, 5, 6]);
    const dM = pick([1, 2, 3]);
    const k = dM === 1 ? 'примерно в тридцать два раза' : dM === 2 ? 'ровно в тысячу раз' : 'примерно в тридцать одну тысячу шестьсот раз';
    return { text: `Первое землетрясение имело магнитуду ${ru(m1, 1)}. Какой должна быть магнитуда второго, чтобы оно выделило энергии ${k} больше?`, fixed: { m1 }, target: m1 + dM, hint: `\\dfrac{E_2}{E_1}=10^{1{,}5\\,\\Delta M}` };
  },

  formulas(p, task) {
    const law = `\\lg E=1{,}5\\,M+4{,}8`;
    if (task) return [law];
    const d = p.m2 - p.m1;
    return [law, `\\dfrac{E_2}{E_1}=10^{1{,}5\\cdot${n(d, 1)}}=${yellow(n(10 ** (1.5 * d), 0))}`, `\\dfrac{A_2}{A_1}=10^{${n(d, 1)}}=${green(n(10 ** d, 0))}`];
  },

  duration: () => 2,

  draw(view, p, t, task) {
    stage(view, '#1f1612', '#0c0806', '#ffb86c');
    const grow = t > 0 ? ease(Math.min(1, t / 1.6)) : 1;
    const left = 64;
    const maxW = view.w - left - 40;
    const bar = (m: number, y: number, color: string, label: string) => {
      const frac = (logE(m) - logE(3)) / (logE(9) - logE(3));
      slab(view, left, y, maxW, 22, 'rgba(255,255,255,0.07)', 8);
      slab(view, left, y, Math.max(8, maxW * frac * grow), 22, color, 8);
      text(view, label, left - 8, y + 16, '#c9d2e8', 'right');
      text(view, `M ${ru(m, 1)}`, left + maxW * frac * grow + 10, y + 16, '#fff', 'left');
    };
    const y1 = view.h * 0.3;
    bar(p.m1, y1, BLUE, 'первое');
    bar(p.m2, y1 + 48, RED, 'второе');
    // шкала по энергии: деления каждые 1,5 порядка = одна магнитуда
    for (let m = 3; m <= 9; m++) {
      const x = left + (maxW * (logE(m) - logE(3))) / (logE(9) - logE(3));
      line(view, x, y1 - 14, x, y1 + 82, 'rgba(255,255,255,0.12)', 1);
      text(view, String(m), x, y1 - 20, 'rgba(255,255,255,0.45)');
    }
    const d = p.m2 - p.m1;
    const ratio = 10 ** (1.5 * d);
    text(view, `энергия второго к энергии первого: ×${ru(ratio, ratio < 100 ? 1 : 0)}`, view.w / 2, y1 + 120, YELLOW);
    hint(view, 'Каждое деление шкалы — одна магнитуда, а не равный шаг энергии');
    finish(view, task ? 'Подбери магнитуду, дающую нужное отношение энергий' : `Разница ${ru(Math.abs(d), 1)}: амплитуда ×${ru(10 ** Math.abs(d), 0)}, энергия ×${ru(10 ** (1.5 * Math.abs(d)), 0)}`);
  },

  judge(p, task) {
    const ok = Math.abs(p.m2 - task.target) < 0.06;
    return judged(ok, `Верно: M = ${ru(task.target, 1)}.`, p.m2 > task.target ? 'Энергии получается больше нужной: магнитуду уменьши.' : 'Энергии получается меньше нужной: магнитуду увеличь.');
  },
};

// ——— Цунами ———

export const tsunami: Scene = {
  alive: true,
  section: 'Земля',
  nav: 'Цунами',
  title: 'Скорость цунами',
  subtitle: 'У длинной волны скорость v = √(gh) зависит только от глубины. Над четырьмя километрами цунами летит как реактивный самолёт, у берега замедляется и растёт.',
  params: [{ key: 'h', label: 'Глубина океана', unit: 'м', color: BLUE, min: 50, max: 6000, step: 50, value: 4000 }],
  legend: [[BLUE, 'волна и океан'], [YELLOW, 'скорость волны']],

  makeTask() {
    const D = pick([1500, 2000, 3000]);
    const h = pick([1000, 2000, 3000, 4000, 5000]);
    const T = +(D / (3.6 * Math.sqrt(G * h))).toFixed(1);
    return { text: `Волна цунами должна пройти ${D} км за ${ru(T, 1)} ч. На какой глубине океана это возможно?`, fixed: {}, target: (D / (3.6 * T)) ** 2 / G, hint: `v=\\dfrac{D}{T},\\;h=\\dfrac{v^2}{g}` };
  },

  formulas(p, task) {
    const law = `v=\\sqrt{gh}`;
    if (task) return [law];
    const v = Math.sqrt(G * p.h);
    return [law, `v=\\sqrt{9{,}8\\cdot${blue(n(p.h, 0))}}=${yellow(n(v, 0))}\\,\\text{м/с}=${green(n(v * 3.6, 0))}\\,\\text{км/ч}`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#0b2036', '#060c18', '#7cc4ff');
    const v = Math.sqrt(G * p.h);
    const sea = view.h * 0.4;
    const floorY = (x: number) => {
      const u = x / view.w;
      const shelf = u < 0.6 ? 0 : (u - 0.6) / 0.4;
      return sea + 20 + (view.h * 0.28) * (1 - shelf * 0.94) * Math.min(1, p.h / 4000 + 0.12);
    };
    const water: P[] = [[0, sea]];
    for (let x = 0; x <= view.w; x += 6) water.push([x, sea]);
    water.push([view.w, floorY(view.w)]);
    for (let x = view.w; x >= 0; x -= 6) water.push([x, floorY(x)]);
    fill(view, water, gradient(view, 0, sea, 0, sea + 200, [[0, 'rgba(60,140,230,0.55)'], [1, 'rgba(20,60,130,0.8)']]));
    fill(view, [[0, floorY(0)], ...Array.from({ length: Math.ceil(view.w / 6) + 1 }, (_, i) => [i * 6, floorY(i * 6)] as P), [view.w, view.h], [0, view.h]], '#4a3a28');
    // волна: бежит вправо со скоростью, пропорциональной v, и растёт на мелководье
    const speed = (v / 200) * 140;
    const phase = (t > 0 ? t : clock) * speed;
    const wave: P[] = [];
    for (let x = 0; x <= view.w; x += 4) {
      const depth = floorY(x) - sea;
      const amp = 15 * Math.min(2.2, Math.sqrt((view.h * 0.28 + 20) / Math.max(30, depth)));
      const lambda = (v / 200) * 150;
      const d = (x - phase) / lambda;
      const off = (((d % 4) + 4) % 4) - 2;
      const packet = Math.exp(-(off * off) / 0.9);
      wave.push([x, sea - amp * Math.sin(d * TAU) * packet]);
    }
    stroke(view, wave, '#bfe3ff', 3);
    // линейка скорости
    slab(view, 24, view.h - 84, view.w - 48, 8, 'rgba(255,255,255,0.1)', 4);
    slab(view, 24, view.h - 84, ((view.w - 48) * Math.min(1, v / 250)), 8, YELLOW, 4);
    text(view, `${ru(v * 3.6, 0)} км/ч`, 24, view.h - 94, YELLOW, 'left');
    text(view, 'берег', view.w - 40, sea - 30, '#c9d2e8');
    hint(view, 'Чем глубже океан, тем быстрее бежит волна');
    finish(view, task ? 'Подбери глубину под условие' : `Глубина ${ru(p.h, 0)} м: скорость ${ru(v * 3.6, 0)} км/ч, 2000 км за ${ru(2000 / (v * 3.6), 1)} ч`);
  },

  judge(p, task) {
    const ok = Math.abs(p.h - task.target) < 150;
    return judged(ok, `Верно: примерно ${ru(Math.round(task.target / 50) * 50, 0)} м.`, p.h > task.target ? 'Глубина великовата: волна идёт быстрее, чем нужно.' : 'Глубина мала: волна идёт медленнее нужного.');
  },
};

// ——— Парадокс дней рождения ———

export const probSame = (k: number) => {
  let q = 1;
  for (let i = 0; i < k; i++) q *= (365 - i) / 365;
  return 1 - q;
};

export const birthday: Scene = {
  alive: false,
  section: 'Вероятность',
  nav: 'Дни рождения',
  title: 'Парадокс дней рождения',
  subtitle: 'В группе из 23 человек шанс совпадения дней рождения уже выше половины: пар в группе много, и каждая даёт шанс.',
  params: [{ key: 'people', label: 'Людей в группе', unit: '', color: PURPLE, min: 2, max: 60, step: 1, value: 15 }],
  legend: [[PURPLE, 'люди'], [BLUE, 'пары'], [YELLOW, 'вероятность совпадения']],

  makeTask() {
    const q = pick([0.5, 0.7, 0.9, 0.95, 0.99]);
    let k = 2;
    while (probSame(k) < q) k++;
    return { text: `Какое наименьшее число людей должно быть в группе, чтобы вероятность совпадения дней рождения была не меньше ${Math.round(q * 100)}%?`, fixed: {}, target: k, hint: `P=1-\\dfrac{365\\cdot364\\cdots(365-k+1)}{365^k}` };
  },

  formulas(p, task) {
    const law = `P=1-\\prod_{i=0}^{k-1}\\dfrac{365-i}{365}`;
    if (task) return [law];
    const k = Math.round(p.people);
    return [law, `k=${blue(n(k, 0))}:\\;P=${yellow(n(probSame(k) * 100, 1))}\\,\\%`, `\\binom{${n(k, 0)}}{2}=${green(n((k * (k - 1)) / 2, 0))}\\;\\text{пар}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1c1430', '#0a0714', '#c9a7ff');
    const [pane, chart] = split(view, 0.46);
    const k = Math.round(p.people);
    const cx = pane.x + pane.w / 2;
    const cy = pane.y + pane.h / 2;
    const R = Math.min(pane.w, pane.h) / 2 - 22;
    const pts: P[] = Array.from({ length: k }, (_, i) => [cx + R * Math.cos((i / k) * TAU - Math.PI / 2), cy + R * Math.sin((i / k) * TAU - Math.PI / 2)]);
    view.ctx.lineWidth = 1;
    view.ctx.strokeStyle = `rgba(124,140,255,${clamp(0.5 / Math.sqrt(k), 0.05, 0.4)})`;
    view.ctx.beginPath();
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) {
      view.ctx.moveTo(pts[i][0], pts[i][1]);
      view.ctx.lineTo(pts[j][0], pts[j][1]);
    }
    view.ctx.stroke();
    for (const pt of pts) dot(view, pt, k > 40 ? 3.5 : 5, PURPLE);
    text(view, `${(k * (k - 1)) / 2} пар`, cx, cy + 4, '#c9d2e8');
    const P = (x: number) => {
      const lo = Math.floor(x);
      return probSame(lo) + (probSame(lo + 1) - probSame(lo)) * (x - lo);
    };
    const at = plot(view, chart, [{ color: YELLOW, value: P, width: 2.5 }], { xmin: 2, xmax: 60, ymin: 0, ymax: 1, x: 'людей', y: 'вероятность' });
    line(view, ...at(2, 0.5), ...at(60, 0.5), 'rgba(255,255,255,0.3)', 1, [4, 4]);
    mark(view, at(k, P(k)), RED);
    hint(view, 'Каждая линия — пара людей, у которой может совпасть день');
    finish(view, task ? 'Подбери число людей под нужную вероятность' : `${k} человек: вероятность ${ru(P(k) * 100, 1)} %`);
  },

  judge(p, task) {
    const ok = Math.round(p.people) === task.target;
    return judged(ok, `Верно: в группе ${task.target} человек.`, p.people > task.target ? 'Людей больше, чем нужно: можно меньше.' : 'Людей мало: вероятность ещё ниже нужной.');
  },
};

export const pack2Scenes: Scene[] = [parabola, hanoi, sieve, titration, growth, pcr, magnitude, tsunami, birthday];
void rect;
void curve;
void green;
void red;
void blue;
void yellow;
void panel;
