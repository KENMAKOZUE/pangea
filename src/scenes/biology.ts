// Биология под микроскопом: деление клетки, ДНК, хищники и жертвы.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { GREEN, RED, YELLOW, curve, green, red, ring, yellow, type P } from './common.ts';
import { ball, glow, stick, tint } from './chem-art.ts';
import { callout, numbered } from './callout.ts';
import { caption } from './euclid.ts';
import { fox as foxArt, rabbit as rabbitArt } from './animals.ts';
import { noise } from './sky.ts';
import { backdrop, motes, near, panel } from './themes.ts';

export const STAGES = ['интерфаза', 'профаза', 'метафаза', 'анафаза', 'телофаза', 'две клетки'];
const HUES = ['#ff8ac2', '#ffd97a', '#7cc4ff', '#c9a7ff'];

const ease = (k: number) => {
  const x = Math.min(1, Math.max(0, k));
  return x * x * (3 - 2 * x);
};

/** Живая мембрана: круг с лёгкой рябью и перетяжкой pinch (0..1). */
function membrane(view: View, [x, y]: P, rx: number, ry: number, pinch: number, clock: number) {
  const c = view.ctx;
  c.beginPath();
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    const wobble = 1 + 0.018 * Math.sin(a * 5 + clock * 1.4) + 0.012 * Math.sin(a * 9 - clock * 2);
    const waist = 1 - pinch * Math.exp(-((Math.cos(a) ** 2) / 0.09));
    c.lineTo(x + Math.cos(a) * rx * wobble, y + Math.sin(a) * ry * wobble * waist);
  }
  c.closePath();
  c.fillStyle = 'rgba(80,220,200,0.09)';
  c.fill();
  c.strokeStyle = 'rgba(120,240,220,0.75)';
  c.lineWidth = 3;
  c.stroke();
}

/** Хроматида: изогнутая «колбаска» с перехватом. */
function chromatid(view: View, [x, y]: P, size: number, bend: number, color: string) {
  const c = view.ctx;
  c.strokeStyle = color;
  c.lineWidth = size * 0.26;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x + bend * size * 0.45, y - size * 0.62);
  c.quadraticCurveTo(x - bend * size * 0.3, y, x + bend * size * 0.45, y + size * 0.62);
  c.stroke();
  c.lineCap = 'butt';
  ball(view, [x + bend * size * 0.07, y], size * 0.13, '#ffffff');
}

export const mitosis: Scene = {
  alive: true,
  section: 'Биология',
  nav: 'Деление клетки',
  title: 'Как делится клетка',
  subtitle: 'Митоз: клетка удваивает хромосомы и аккуратно раздаёт копии двум дочерним клеткам.',
  params: [
    { key: 'stage', label: 'Стадия', unit: '', color: GREEN, min: 0, max: 5, step: 1, value: 2 },
    { key: 'pairs', label: 'Хромосом', unit: '', color: YELLOW, min: 2, max: 4, step: 1, value: 4 },
  ],
  legend: [['#50dcc8', 'мембрана'], ['#ff8ac2', 'хромосомы'], ['#d8d8a0', 'веретено деления']],

  makeTask() {
    const target = pick([1, 2, 3, 4]);
    const about = ['', 'хромосомы только что свернулись и стали видны', 'хромосомы выстроились по середине', 'копии разъезжаются к полюсам', 'вокруг копий собираются два ядра'][target];
    return { text: `Найди стадию, на которой ${about}.`, fixed: {}, target, hint: `\\text{про — мета — ана — тело}` };
  },

  formulas(p, task) {
    const law = `\\text{из 1 клетки после }k\\text{ делений получается }2^{k}`;
    if (task) return [law];
    return [law, `\\text{${STAGES[p.stage]}}`, `\\text{хромосом в каждой новой клетке: }${yellow(p.pairs)}`];
  },

  duration: () => 12,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#061a1c', '#02090b', '#50dcc8');
    motes(view, clock, '#8ff5e2', 30);
    const s = t === 0 ? p.stage : Math.min(5, (t / 12) * 5.2);
    const mid: P = [w / 2, (h - 30) / 2];
    const R = Math.min(w * 0.3, (h - 60) / 2.3);
    const stretch = 1 + 0.3 * ease(s - 2.4);
    const split = ease(s - 4);
    const cells: [P, number, number, number][] = split < 0.02
      ? [[mid, R * stretch, R * (1 - 0.06 * ease(s - 2.4)), 0.85 * ease((s - 3.2) / 0.8)]]
      : [[[mid[0] - R * (0.62 + 0.12 * split), mid[1]], R * 0.72, R * 0.78, 0], [[mid[0] + R * (0.62 + 0.12 * split), mid[1]], R * 0.72, R * 0.78, 0]];
    for (const [at, rx, ry, pinch] of cells) membrane(view, at, rx, ry, pinch, clock);
    // органеллы
    for (let i = 0; i < 16; i++) {
      const home = cells[i % cells.length];
      const a = noise(i + 100) * 6.283 + Math.sin(clock * 0.3 + i) * 0.1;
      const d = 0.55 + noise(i + 140) * 0.3;
      const at: P = [home[0][0] + Math.cos(a) * home[1] * d, home[0][1] + Math.sin(a) * home[2] * d * 0.9];
      glow(view, at, 9, i % 2 ? '#ffb86b' : '#8ce99a', 0.45);
      ball(view, at, 2.6, i % 2 ? '#ffb86b' : '#8ce99a');
    }
    // ядро: есть в начале и в конце
    const nucleus = (at: P, r: number, alpha: number) => {
      if (alpha <= 0.02) return;
      glow(view, at, r * 1.25, '#9a7bff', 0.3 * alpha);
      ring(view, at, r, tint('#c9a7ff', 0.8 * alpha), 2);
    };
    nucleus(mid, R * 0.52, 1 - ease(s - 1.1));
    const late = ease(s - 3.4);
    for (const side of [-1, 1]) {
      const x = split < 0.02 ? mid[0] + side * R * 0.78 : cells[side < 0 ? 0 : 1][0][0];
      nucleus([x, mid[1]], R * 0.36, late);
    }
    // веретено деления
    const spindle = ease(s - 1.3) * (1 - ease(s - 3.7));
    const poles: P[] = [[mid[0] - R * stretch * 0.86, mid[1]], [mid[0] + R * stretch * 0.86, mid[1]]];
    const size = R * 0.3;
    const row = (i: number) => mid[1] + (i - (p.pairs - 1) / 2) * size * 0.95;
    for (let i = 0; i < p.pairs; i++) {
      const loose: P = [mid[0] + (noise(i + 7) - 0.5) * R * 0.6, mid[1] + (noise(i + 17) - 0.5) * R * 0.6];
      const line0 = ease(s - 1.1);
      const centre: P = [loose[0] + (mid[0] - loose[0]) * line0, loose[1] + (row(i) - loose[1]) * line0];
      const away = ease((s - 2.2) / 1.2) * R * 0.78;
      for (const side of [-1, 1]) {
        let at: P = [centre[0] + side * (size * 0.12 + away), centre[1] + Math.sin(clock * 2 + i + side) * 1.5];
        if (split >= 0.02) {
          const home = cells[side < 0 ? 0 : 1][0];
          at = [home[0] + (noise(i + 7) - 0.5) * R * 0.3, home[1] + (i - (p.pairs - 1) / 2) * size * 0.4];
        }
        if (spindle > 0.02) line(view, ...poles[side < 0 ? 0 : 1], ...at, tint('#d8d8a0', 0.45 * spindle), 1.2);
        if (s < 0.6) { // хроматин: спутанные нити
          const points = Array.from({ length: 14 }, (_, k) => [loose[0] + Math.sin(k * 1.7 + i * 3 + side + clock * 0.6) * size * 0.55, loose[1] + Math.cos(k * 1.1 + i + side * 2 + clock * 0.5) * size * 0.55] as P);
          curve(view, points, tint(HUES[i], 0.6), 2);
        } else {
          chromatid(view, at, size * (0.7 + 0.3 * ease(s - 0.6)) * (split >= 0.02 ? 0.65 : 1), side * (s > 2.2 ? -0.8 : 0.55), HUES[i]);
        }
      }
    }
    if (spindle > 0.02) for (const pole of poles) { glow(view, pole, 16, '#f0f0b0', 0.8 * spindle); ball(view, pole, 4, '#f0f0b0'); }
    // подписи того, что сейчас видно в клетке
    const home = cells[0];
    const edge = (angle: number): P => [home[0][0] + Math.cos(angle) * home[1], home[0][1] + Math.sin(angle) * home[2]];
    const chromosome: P = split >= 0.02
      ? [cells[1][0][0], cells[1][0][1] - ((p.pairs - 1) / 2) * size * 0.4]
      : [mid[0] + size * 0.12 + ease((s - 2.2) / 1.2) * R * 0.78, row(p.pairs - 1) * ease(s - 1.1) + mid[1] * (1 - ease(s - 1.1))];
    const parts = [
      { name: 'мембрана', tip: edge(Math.PI * 1.22), at: [6, 30] as P, align: 'left' as const },
      { name: s < 0.6 ? 'хроматин' : 'хромосомы', tip: chromosome, at: [w - 6, h - 62] as P, align: 'right' as const },
      ...(s < 1.3 ? [{ name: 'ядро', tip: [mid[0] + R * 0.37, mid[1] - R * 0.37] as P, at: [w - 6, 30] as P, align: 'right' as const }] : []),
      ...(late > 0.5 ? [{ name: 'новое ядро', tip: [cells[cells.length - 1][0][0] + (split < 0.02 ? R * 0.78 : 0), mid[1] - R * 0.36] as P, at: [w - 6, 30] as P, align: 'right' as const }] : []),
      ...(spindle > 0.5 ? [
        { name: 'веретено деления', tip: [(poles[0][0] + 2 * mid[0] - chromosome[0]) / 2, (poles[0][1] + chromosome[1]) / 2] as P, at: [6, h - 62] as P, align: 'left' as const },
        { name: 'полюс клетки', tip: poles[1], at: [w - 6, 30] as P, align: 'right' as const },
      ] : []),
    ];
    if (w < 470) numbered(view, parts, 16);
    else for (const label of parts) callout(view, label);
    const stage = STAGES[Math.round(s)];
    caption(view, task && t < 12 ? `Стадия ${Math.round(s) + 1} из 6` : `${Math.round(s) + 1}. ${stage[0].toUpperCase()}${stage.slice(1)}`);
  },

  judge(p, task) {
    return p.stage === task.target
      ? { ok: true, message: `Верно: это ${STAGES[task.target]}.` }
      : { ok: false, message: `Это ${STAGES[p.stage]}. Нужна другая стадия.` };
  },
};

/** Основания: номер в values с единицы. */
const BASES: [string, string][] = [['А', '#ff8a7a'], ['Т', '#ffd97a'], ['Г', '#8ce99a'], ['Ц', '#7cc4ff']];
export const complement = (base: number) => [2, 1, 4, 3][base - 1];
export const template = (seq: number) => Array.from({ length: 8 }, (_, i) => 1 + Math.floor(noise(seq * 31 + i) * 4));

function slots(view: View) {
  const gap = Math.min(58, (view.w - 30) / 8);
  return Array.from({ length: 8 }, (_, i) => view.w / 2 + (i - 3.5) * gap);
}

const strand = (p: Values) => Array.from({ length: 8 }, (_, i) => p[`s${i}`] ?? 0);

export const dna: Scene = {
  alive: true,
  section: 'Биология',
  nav: 'ДНК',
  title: 'Двойная спираль',
  subtitle: 'Дострой вторую цепь: нажимай на пустые кружки. А всегда стоит напротив Т, а Г напротив Ц.',
  sample: Object.fromEntries(template(1).map((b, i) => [`s${i}`, complement(b)])),
  params: [{ key: 'seq', label: 'Участок ДНК', unit: '', color: YELLOW, min: 1, max: 6, step: 1, value: 1 }],
  legend: [['#ff8a7a', 'А — аденин'], ['#ffd97a', 'Т — тимин'], ['#8ce99a', 'Г — гуанин'], ['#7cc4ff', 'Ц — цитозин']],

  makeTask() {
    const seq = pick([1, 2, 3, 4, 5, 6]);
    return {
      text: `Дострой вторую цепь для участка ${template(seq).map((b) => BASES[b - 1][0]).join('')} и запусти спираль.`,
      fixed: { seq },
      target: seq,
      hint: `${red('\\text{А}')}-${yellow('\\text{Т}')},\\qquad ${green('\\text{Г}')}-\\text{Ц}`,
    };
  },

  solve: (task) => Object.fromEntries(template(task.target).map((b, i) => [`s${i}`, complement(b)])),

  formulas(p, task) {
    const law = `\\text{правило пар: А—Т, Г—Ц}`;
    if (task) return [];
    const right = template(p.seq).filter((b, i) => strand(p)[i] === complement(b)).length;
    return [law, `\\text{верных пар: }${green(right)}\\text{ из }8`];
  },

  duration: () => 10,

  tap(view, p, x, y) {
    const lower = view.h * 0.64;
    const i = slots(view).findIndex((sx) => near([sx, lower], x, y, 28));
    return i < 0 ? null : { [`s${i}`]: ((p[`s${i}`] ?? 0) % 4) + 1 };
  },

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#140a20', '#06040c', '#c9a7ff');
    motes(view, clock, '#e0b0ff', 30);
    const top = template(p.seq);
    const low = strand(p);
    const xs = slots(view);
    const ok = top.map((b, i) => low[i] === complement(b));
    // в задании верность пары не подсказываем: ответ проверяется только кнопкой «Проверить»
    const quiz = Boolean(task);
    const all = ok.every(Boolean);
    const filled = low.filter(Boolean).length;
    // при запуске лесенка скручивается в спираль и вращается
    const twist = ease(t / 2.5);
    const mid = h * 0.45;
    const half = h * 0.19;
    const r = Math.min(19, (xs[1] - xs[0]) * 0.4);
    const at = (i: number, side: number): { xy: P; depth: number } => {
      const angle = twist * (i * 0.75 + t * 1.3);
      const bob = Math.sin(clock * 1.5 + i * 0.6) * 3 * (1 - twist);
      return { xy: [xs[i], mid + side * half * Math.cos(angle) + bob], depth: side * Math.sin(angle) };
    };
    for (const side of [-1, 1]) {
      const points = Array.from({ length: 57 }, (_, k) => at(0, side) && ((): P => {
        const i = k / 8;
        const x = xs[0] + (xs[1] - xs[0]) * i;
        const angle = twist * (i * 0.75 + t * 1.3);
        return [x, mid + side * half * Math.cos(angle) + Math.sin(clock * 1.5 + i * 0.6) * 3 * (1 - twist)];
      })());
      curve(view, points, tint('#c9a7ff', 0.18), 12);
      curve(view, points, '#b79af0', 3.5);
    }
    for (let i = 0; i < 8; i++) {
      const a = at(i, -1);
      const b = at(i, 1);
      const centre: P = [a.xy[0], (a.xy[1] + b.xy[1]) / 2];
      line(view, ...a.xy, ...centre, BASES[top[i] - 1][1], 5);
      if (quiz ? low[i] : ok[i]) {
        line(view, ...centre, ...b.xy, BASES[low[i] - 1][1], 5);
        if (!quiz) glow(view, centre, 10, '#ffffff', 0.35 + 0.2 * Math.sin(clock * 3 + i));
      }
      const beads: [typeof a, number][] = [[a, top[i]], [b, low[i]]];
      beads.sort((m, n2) => m[0].depth - n2[0].depth);
      for (const [q, base] of beads) {
        const size = r * (1 + q.depth * 0.22);
        if (!base) {
          ball(view, q.xy, size, '#1c1430');
          ring(view, q.xy, size, tint('#ffffff', 0.35 + 0.25 * Math.sin(clock * 3 + i)), 1.5);
          text(view, '?', q.xy[0], q.xy[1] + 4, '#aaa');
          continue;
        }
        if (!quiz && q === b && !ok[i]) glow(view, q.xy, size * 2, '#ff3b30', 0.6);
        ball(view, q.xy, size, BASES[base - 1][1]);
        text(view, BASES[base - 1][0], q.xy[0], q.xy[1] + 4, '#000');
      }
    }
    if (twist < 0.05) {
      const parts = [
        { name: 'сахаро-фосфатная цепь', tip: [xs[1] + (xs[2] - xs[1]) / 2, mid - half] as P, at: [6, mid - half - 44] as P, align: 'left' as const },
        { name: 'пара оснований', tip: [xs[6], mid - half * 0.45] as P, at: [w - 6, mid - half - 44] as P, align: 'right' as const },
        { name: 'достраиваемая цепь', tip: [xs[1] + (xs[2] - xs[1]) / 2, mid + half] as P, at: [6, mid + half + 40] as P, align: 'left' as const },
      ];
      if (w < 470) numbered(view, parts, 16);
      else for (const label of parts) callout(view, label);
    }
    const good = !quiz && all;
    panel(view, w / 2 - 90, h - 68, 180, 26, good ? '#8ce99a' : '#c9a7ff', 0.12);
    text(view, quiz ? `заполнено: ${filled} из 8` : good ? 'обе цепи совпали' : `пар: ${ok.filter(Boolean).length} из 8`, w / 2, h - 51, good ? '#8ce99a' : '#cbb8ee');
    caption(view, quiz ? (filled < 8 ? 'Нажимай на кружки нижней цепи' : 'Цепь заполнена: проверь ответ') : all ? (t > 0 ? 'Двойная спираль собрана' : 'Нажми «Запустить»: лесенка скрутится') : 'Нажимай на кружки нижней цепи');
  },

  judge(p, task) {
    const right = template(task.target).filter((b, i) => strand(p)[i] === complement(b)).length;
    return right === 8 ? { ok: true, message: 'Цепь достроена без ошибок.' } : { ok: false, message: `Верных пар ${right} из 8.` };
  },
};

const HUNT = 0.02;
const GAIN = 0.5;
const SPAN = 60; // лет

/** Модель Лотки — Вольтерры: [кролики, лисы] по шагам. */
export function populations(p: Values): [number, number][] {
  let x = p.x0;
  let y = p.y0;
  const out: [number, number][] = [[x, y]];
  const slope = (a: number, b: number): [number, number] => [p.r * a - HUNT * a * b, GAIN * HUNT * a * b - p.c * b];
  const dt = SPAN / 1200;
  for (let i = 0; i < 1200; i++) {
    const k1 = slope(x, y);
    const k2 = slope(x + (k1[0] * dt) / 2, y + (k1[1] * dt) / 2);
    const k3 = slope(x + (k2[0] * dt) / 2, y + (k2[1] * dt) / 2);
    const k4 = slope(x + k3[0] * dt, y + k3[1] * dt);
    x += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    y += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    out.push([x, y]);
  }
  return out;
}

function rabbit(view: View, [x, y]: P, s: number, face: number) {
  const c = view.ctx;
  c.fillStyle = '#e8e2d8';
  for (const [dx, dy, rx, ry] of [[0, 0, 7, 5], [6, -4, 4, 3.6], [5, -11, 1.4, 5], [8, -10, 1.4, 5], [-7, -1, 2.4, 2.4]]) {
    c.beginPath();
    c.ellipse(x + dx * s * face, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    c.fill();
  }
}

function fox(view: View, [x, y]: P, s: number, face: number) {
  const c = view.ctx;
  const shape = (color: string, points: [number, number][]) => {
    c.fillStyle = color;
    c.beginPath();
    for (const [dx, dy] of points) c.lineTo(x + dx * s * face, y + dy * s);
    c.fill();
  };
  shape('#e8722c', [[-9, -3], [5, -4], [6, 3], [-8, 3]]);
  shape('#e8722c', [[-8, -2], [-18, -6], [-16, 3]]);
  shape('#f5efe6', [[-18, -6], [-14, -2], [-16, 3]]);
  shape('#e8722c', [[4, -4], [8, -11], [10, -6], [13, -11], [13, -5], [17, -1], [8, 1]]);
  for (const dx of [-6, -2, 2, 5]) shape('#7a3a18', [[dx, 3], [dx + 2, 3], [dx + 1, 9]]);
}

export const ecosystem: Scene = {
  alive: true,
  section: 'Биология',
  nav: 'Кролики и лисы',
  title: 'Хищники и жертвы',
  subtitle: 'Много кроликов — лисы сыты и плодятся. Много лис — кроликов мало, и лисы голодают. Числа ходят по кругу.',
  params: [
    { key: 'r', label: 'Плодовитость кроликов', unit: '', color: GREEN, min: 0.4, max: 1.6, step: 0.2, value: 1 },
    { key: 'c', label: 'Смертность лис', unit: '', color: RED, min: 0.2, max: 1.2, step: 0.1, value: 0.6 },
    { key: 'x0', label: 'Кроликов вначале', unit: '', color: GREEN, min: 20, max: 120, step: 10, value: 90 },
    { key: 'y0', label: 'Лис вначале', unit: '', color: RED, min: 10, max: 80, step: 10, value: 30 },
  ],
  legend: [[GREEN, 'кролики'], [RED, 'лисы']],

  makeTask() {
    const target = pick([40, 60, 80, 100]);
    return {
      text: `Подбери смертность лис так, чтобы в равновесии держалось ${target} кроликов.`,
      fixed: { r: 1, x0: 90, y0: 30 },
      target,
      hint: `x^*=\\dfrac{${red('c')}}{0{,}5\\cdot 0{,}02}=100\\,${red('c')}`,
    };
  },

  formulas(p, task) {
    const law = `\\dot x=${green('r')}x-0{,}02\\,xy,\\quad \\dot y=0{,}01\\,xy-${red('c')}y`;
    if (task) return [law];
    return [law, `\\text{равновесие: }x^*=${green(n(100 * p.c, 0))},\\;y^*=${red(n(p.r / HUNT, 0))}`];
  },

  duration: () => 14,

  draw(view, p, t, _task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#0b1a2a', '#08130a', '#8ce99a');
    const data = populations(p);
    const now = Math.min(data.length - 1, Math.floor((t / 14) * (data.length - 1)));
    const [x, y] = data[now];
    const meadow = h * 0.56;
    const c = view.ctx;
    // луг с холмами и травой
    for (const [color, lift, wave] of [['#123a1e', 0.52, 0.011], ['#185028', 0.34, 0.017]] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, meadow);
      for (let px = 0; px <= w; px += 12) c.lineTo(px, meadow - meadow * lift + Math.sin(px * wave + lift * 9) * 14);
      c.lineTo(w, meadow);
      c.fill();
    }
    glow(view, [w * 0.84, 40], 70, '#ffe9a0', 0.55);
    ball(view, [w * 0.84, 40], 14, '#ffe9a0');
    for (let i = 0; i < 70; i++) {
      const gx = noise(i + 500) * w;
      const gy = meadow - noise(i + 600) * meadow * 0.34;
      line(view, gx, gy, gx + Math.sin(clock * 1.5 + i) * 2.5, gy - 8, '#2e7a3e', 1.5);
    }
    const crowd: { gy: number; draw: () => void }[] = [];
    const herd = (count: number, seed: number, kind: 'rabbit' | 'fox', speed: number) => {
      for (let i = 0; i < count; i++) {
        const gx = 20 + ((noise(i + seed) * (w - 40) + Math.sin(clock * speed + i * 2) * 26 + w) % w) * 0.96;
        const depth = noise(i + seed + 50);
        const gy = meadow - 8 - depth * meadow * 0.3;
        const size = (kind === 'fox' ? 36 : 40) * (0.62 + depth * -0.0 + (1 - depth) * 0.0 + (gy / meadow) * 0.5);
        const dir = Math.cos(clock * speed + i * 2) >= 0 ? 1 : -1;
        crowd.push({ gy, draw: () => (kind === 'rabbit' ? rabbitArt(view, gx, gy, size, dir, clock * 5 + i * 1.7) : foxArt(view, gx, gy, size, dir, clock * 9 + i)) });
      }
    };
    herd(Math.min(30, Math.round(x / 5)), 700, 'rabbit', 0.8);
    herd(Math.min(10, Math.round(y / 6)), 800, 'fox', 0.5);
    crowd.sort((a, b) => a.gy - b.gy).forEach((item) => item.draw());
    // графики
    const top = meadow + 18;
    const bottom = h - 44;
    const most = Math.max(...data.map((d) => Math.max(...d))) * 1.08;
    const px = (i: number) => 14 + ((w - 28) * i) / (data.length - 1);
    const py = (v: number) => bottom - ((bottom - top) * v) / most;
    panel(view, 8, top - 8, w - 16, bottom - top + 14, '#ffffff', 0.03);
    const upto = t === 0 ? data.length - 1 : now;
    for (const [k, color] of [[0, GREEN], [1, RED]] as const) {
      const points: P[] = [];
      for (let i = 0; i <= upto; i += 2) points.push([px(i), py(data[i][k])]);
      if (upto % 2) points.push([px(upto), py(data[upto][k])]);
      curve(view, points, tint(color, 0.25), 6);
      curve(view, points, color, 2);
      if (t > 0) glow(view, [px(now), py(data[now][k])], 10, color, 1);
    }
    text(view, `кроликов ${ru(x, 0)}`, 16, top + 8, GREEN, 'left');
    text(view, `лис ${ru(y, 0)}`, w - 16, top + 8, RED, 'right');
    line(view, 14, bottom, w - 14, bottom, 'rgba(255,255,255,0.25)', 1);
    for (let year = 0; year <= SPAN; year += 20) {
      const tickX = px(Math.round((year / SPAN) * (data.length - 1)));
      line(view, tickX, bottom, tickX, bottom + 4, 'rgba(255,255,255,0.35)', 1);
      text(view, String(year), tickX, bottom + 15, '#8a93a6');
    }
    caption(view, t === 0 ? 'Нажми «Запустить»: пройдёт 60 лет' : `Год ${ru((now / (data.length - 1)) * SPAN, 0)}: кроликов ${ru(x, 0)}, лис ${ru(y, 0)}`);
  },

  judge(p, task) {
    const got = Math.round(100 * p.c);
    return got === task.target
      ? { ok: true, message: `Верно: равновесие на ${got} кроликах.` }
      : { ok: false, message: `Равновесие сейчас на ${got} кроликах.` };
  },
};
