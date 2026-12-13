// Живое: сердце и кровь, наследственность, естественный отбор.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { GREEN, RED, YELLOW, curve, green, red, ring, yellow, type P } from './common.ts';
import { ball, blend, drift, glow, tint } from './chem-art.ts';
import { caption } from './euclid.ts';
import { noise } from './sky.ts';
import { backdrop, motes, panel } from './themes.ts';

const STROKE = 0.07; // литров за один удар
export const output = (bpm: number) => bpm * STROKE;

/** Точка на ломаной, пройдя долю k её длины. */
function along(points: P[], k: number): P {
  const lengths = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1]));
  let d = (((k % 1) + 1) % 1) * lengths.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
  const s = lengths[i] ? d / lengths[i] : 0;
  return [points[i][0] + (points[i + 1][0] - points[i][0]) * s, points[i][1] + (points[i + 1][1] - points[i][1]) * s];
}

export const heart: Scene = {
  alive: true,
  section: 'Биология',
  nav: 'Сердце и кровь',
  title: 'Два круга крови',
  subtitle: 'Сердце — два насоса рядом. Правый гонит кровь в лёгкие за кислородом, левый разносит её по всему телу.',
  params: [
    { key: 'bpm', label: 'Пульс', unit: 'уд/мин', color: RED, min: 50, max: 180, step: 10, value: 70 },
    { key: 'ans', label: 'Твой ответ: литров в минуту', unit: 'л', color: GREEN, min: 3, max: 13, step: 0.1, value: 3, taskOnly: true },
  ],
  legend: [['#ff5a6e', 'кровь с кислородом'], ['#6f8fff', 'кровь без кислорода']],

  makeTask() {
    const bpm = pick([60, 80, 90, 100, 120]);
    return {
      text: `Пульс ${bpm} ударов в минуту, за удар сердце выталкивает 70 мл. Сколько литров крови оно перекачивает за минуту?`,
      fixed: { bpm },
      target: Math.round(output(bpm) * 10) / 10,
      hint: `V=${red(bpm)}\\cdot 0{,}07\\,\\text{л}`,
    };
  },

  formulas(p, task) {
    const law = `V_{\\text{за минуту}}=\\text{пульс}\\times\\text{ударный объём}`;
    if (task) return [law];
    return [law, `${red(p.bpm)}\\cdot 0{,}07\\,\\text{л}=${yellow(n(output(p.bpm), 1))}\\,\\text{л}`];
  },

  duration: () => 8,

  draw(view, p, _t, _task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#210a12', '#0b0307', '#ff5a6e');
    motes(view, clock, '#ff8a9a', 14);
    const flow = drift('heart', clock, p.bpm / 600);
    const beat = drift('beat', clock, p.bpm / 60) % 1;
    const squeeze = Math.exp(-((beat - 0.15) ** 2) / 0.006) + 0.6 * Math.exp(-((beat - 0.4) ** 2) / 0.005);
    const H = h - 34;
    const cx = w / 2;
    const cy = H * 0.5;
    const lung: P = [cx, H * 0.12];
    const body: P = [cx, H * 0.89];
    const far = Math.min(w * 0.36, 190);
    // [путь, цвет]: по часовой — к лёгким и к телу
    const paths: [P[], string][] = [
      [[[cx - 26, cy - 8], [cx - far * 0.6, cy - 30], [cx - far * 0.55, lung[1]], [cx - 30, lung[1]]], '#6f8fff'],
      [[[cx + 30, lung[1]], [cx + far * 0.55, lung[1]], [cx + far * 0.6, cy - 30], [cx + 26, cy - 8]], '#ff5a6e'],
      [[[cx + 26, cy + 24], [cx + far, cy + 30], [cx + far, body[1]], [cx + 36, body[1]]], '#ff5a6e'],
      [[[cx - 36, body[1]], [cx - far, body[1]], [cx - far, cy + 30], [cx - 26, cy + 24]], '#6f8fff'],
    ];
    paths.forEach(([points, color], k) => {
      curve(view, points, tint(color, 0.18), 22);
      curve(view, points, tint(color, 0.45), 3);
      for (let i = 0; i < 9; i++) ball(view, along(points, flow * 2 + i / 9 + k * 0.03), 5.5, color);
    });
    // лёгкие
    const breath = 1 + 0.07 * Math.sin(clock * 1.6);
    for (const side of [-1, 1]) {
      view.ctx.fillStyle = 'rgba(255,170,190,0.55)';
      view.ctx.beginPath();
      view.ctx.ellipse(lung[0] + side * 24, lung[1], 22 * breath, 30 * breath, side * 0.25, 0, Math.PI * 2);
      view.ctx.fill();
    }
    text(view, 'лёгкие', lung[0], lung[1] + 46, '#ffc4d0');
    // тело
    ball(view, [body[0], body[1] - 24], 11, '#d8a080');
    panel(view, body[0] - 30, body[1] - 12, 60, 28, '#d8a080', 0.55);
    text(view, 'тело', body[0], body[1] + 30, '#e8c0a0');
    // сердце с четырьмя камерами
    const s = 1 + 0.12 * squeeze;
    glow(view, [cx, cy + 8], 90 * s, '#ff2a48', 0.3 + 0.35 * squeeze);
    const c = view.ctx;
    c.fillStyle = '#b8243c';
    c.beginPath();
    c.moveTo(cx, cy + 58 * s);
    c.bezierCurveTo(cx - 72 * s, cy + 14 * s, cx - 52 * s, cy - 48 * s, cx, cy - 18 * s);
    c.bezierCurveTo(cx + 52 * s, cy - 48 * s, cx + 72 * s, cy + 14 * s, cx, cy + 58 * s);
    c.fill();
    for (const [dx, dy, r, color] of [[-20, -8, 14, '#6f8fff'], [20, -8, 14, '#ff5a6e'], [-14, 20, 15, '#5a74d8'], [14, 20, 15, '#d8404e']] as const) {
      ball(view, [cx + dx * s, cy + dy * s], r * (1 - 0.18 * squeeze), color);
    }
    line(view, cx, cy - 16 * s, cx, cy + 48 * s, '#7a1426', 3);
    caption(view, `Пульс ${p.bpm}: ударов в секунду ${ru(p.bpm / 60, 1)}`);
  },

  judge(p, task) {
    return Math.abs(p.ans - task.target) < 0.05
      ? { ok: true, message: `Верно: ${ru(task.target, 1)} л в минуту.` }
      : { ok: false, message: p.ans < task.target ? 'Больше.' : 'Меньше.' };
  },
};

/** Доля белых цветков у потомства: ген белой окраски — a, рецессивный. */
export const whiteShare = (mom: number, dad: number) => ((mom - 1) / 2) * ((dad - 1) / 2);
const GENES = ['AA', 'Aa', 'aa'];
/** Гаметы родителя: 1 — AA, 2 — Aa, 3 — aa. */
const gametes = (g: number) => [g === 3 ? 'a' : 'A', g === 1 ? 'A' : 'a'];

function flower(view: View, [x, y]: P, r: number, white: boolean, sway: number) {
  if (r < 0.5) return;
  line(view, x, y + r * 2.6, x + sway, y, '#3f8a46', Math.max(1, r * 0.3));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283 - 1.57;
    ball(view, [x + sway + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85], r * 0.68, white ? '#eef0f8' : '#b25ad8');
  }
  ball(view, [x + sway, y], r * 0.42, '#ffd24a');
}

export const punnett: Scene = {
  alive: true,
  section: 'Биология',
  nav: 'Наследственность',
  title: 'Горох Менделя',
  subtitle: 'У каждого растения две копии гена, потомку достаётся по одной от родителя. Квадрат Пеннета показывает все варианты.',
  params: [
    { key: 'mom', label: 'Первый родитель: AA, Aa, aa', unit: '', color: YELLOW, min: 1, max: 3, step: 1, value: 2 },
    { key: 'dad', label: 'Второй родитель: AA, Aa, aa', unit: '', color: GREEN, min: 1, max: 3, step: 1, value: 2 },
  ],
  legend: [['#b25ad8', 'пурпурный (есть хотя бы одна A)'], ['#eef0f8', 'белый (только aa)']],

  makeTask() {
    const target = pick([25, 50]);
    return { text: `Подбери родителей так, чтобы белых цветков было ${target}% потомства.`, fixed: {}, target, hint: `\\text{белый цветок — это }aa\\text{: }a\\text{ нужна от обоих родителей}` };
  },

  formulas(p, task) {
    const law = `P(aa)=P(a_1)\\cdot P(a_2)`;
    if (task) return [law];
    return [law, `\\text{${GENES[p.mom - 1]}}\\times\\text{${GENES[p.dad - 1]}}:\\;\\text{белых }${yellow(whiteShare(p.mom, p.dad) * 100)}\\%`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#13241a', '#081009', '#8ce99a');
    const size = Math.min(70, w / 6, h / 7);
    const x0 = w / 2 - size * 0.6;
    const y0 = 62;
    const mom = gametes(p.mom);
    const dad = gametes(p.dad);
    flower(view, [w / 2 - size * 1.9, y0 + size], 13, p.mom === 3, Math.sin(clock) * 2);
    text(view, GENES[p.mom - 1], w / 2 - size * 1.9, y0 + size + 52, YELLOW);
    flower(view, [x0 + size * 1.9 + 34, 30], 11, p.dad === 3, Math.sin(clock + 2) * 2);
    text(view, GENES[p.dad - 1], x0 + size * 1.9 + 74, 36, GREEN);
    for (let i = 0; i < 2; i++) {
      text(view, dad[i], x0 + size * (i + 0.5), y0 - 8, GREEN);
      text(view, mom[i], x0 - 14, y0 + size * (i + 0.5) + 4, YELLOW);
    }
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const pair = [mom[row], dad[col]].sort().join('');
        const white = pair === 'aa';
        panel(view, x0 + col * size + 2, y0 + row * size + 2, size - 4, size - 4, white ? '#e8ecff' : '#b25ad8', 0.16);
        flower(view, [x0 + (col + 0.5) * size, y0 + (row + 0.4) * size], size * 0.13, white, Math.sin(clock * 1.3 + row * 2 + col) * 1.5);
        text(view, pair, x0 + (col + 0.5) * size, y0 + (row + 1) * size - 9, '#dfe8e0');
      }
    }
    // грядка из 40 потомков: вырастают по очереди
    const top = y0 + size * 2 + 36;
    const bottom = h - 56;
    const white = Math.round(40 * whiteShare(p.mom, p.dad));
    view.ctx.fillStyle = '#3a2818';
    view.ctx.beginPath();
    view.ctx.roundRect(12, bottom + 6, w - 24, 14, 7);
    view.ctx.fill();
    let shown = 0;
    for (let i = 0; i < 40; i++) {
      const rank = i; // белые разбросаны по грядке равномерно
      const isWhite = (rank * 7 + 3) % 40 < white;
      const grow = t === 0 ? 1 : Math.min(1, Math.max(0, (t - i * 0.14) / 0.8));
      if (grow > 0.9) shown++;
      const x = 24 + ((w - 48) * ((i % 20) + 0.5)) / 20;
      const y = top + (Math.floor(i / 20) * (bottom - top)) / 2 + 8;
      flower(view, [x, y + (1 - grow) * 14], Math.min(8, (w - 48) / 70) * grow, isWhite, Math.sin(clock * 1.6 + i) * 1.6);
    }
    caption(view, task && t < 8 ? 'Запусти: вырастет 40 растений' : `Из 40 растений ${t === 0 ? 'в среднем ' : ''}белых ${white}${t > 0 && shown < 40 ? ` (выросло ${shown})` : ''}`);
  },

  judge(p, task) {
    const got = whiteShare(p.mom, p.dad) * 100;
    return got === task.target ? { ok: true, message: `Верно: белых ${got}%.` } : { ok: false, message: `Сейчас белых ${got}%.` };
  },
};

/** Доля тёмных жуков по поколениям. bg: 1 — тёмная кора, 2 — светлая, 3 — пятнистая. */
export function darkShare(bg: number, generation: number) {
  const fit = bg === 1 ? 1.8 : bg === 2 ? 1 / 1.8 : 1;
  const odds = 0.25 * fit ** generation;
  return odds / (1 + odds);
}

function beetle(view: View, [x, y]: P, r: number, color: string, angle: number) {
  const c = view.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  for (const side of [-1, 1]) for (const k of [-0.6, 0, 0.6]) line(view, 0, r * k, side * r * 1.25, r * (k * 1.5), '#14100c', 1.4);
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(0, 0, r * 0.75, r, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  line(view, x + Math.sin(angle) * r * 0.9, y - Math.cos(angle) * r * 0.9, x - Math.sin(angle) * r * 0.9, y + Math.cos(angle) * r * 0.9, 'rgba(0,0,0,0.45)', 1);
  ball(view, [x + Math.sin(angle) * r, y - Math.cos(angle) * r], r * 0.36, '#2a2420');
}

export const selection: Scene = {
  alive: true,
  section: 'Биология',
  nav: 'Естественный отбор',
  title: 'Кого не заметили птицы',
  subtitle: 'Птицы чаще склёвывают жуков, которых лучше видно на коре. Выжившие оставляют потомство того же цвета.',
  params: [
    { key: 'bg', label: 'Кора: тёмная, светлая, пятнистая', unit: '', color: YELLOW, min: 1, max: 3, step: 1, value: 1 },
    { key: 'gen', label: 'Прошло поколений', unit: '', color: GREEN, min: 0, max: 12, step: 1, value: 0 },
  ],
  legend: [['#4a3a30', 'тёмные жуки'], ['#d8c9a8', 'светлые жуки']],

  makeTask() {
    const [share, target] = pick([[50, 3], [75, 5], [90, 7]]);
    return {
      text: `Кора тёмная, вначале тёмных жуков 20%. Через сколько поколений их впервые станет больше ${share}%?`,
      fixed: { bg: 1 },
      target,
      hint: `\\text{двигай поколения и смотри на долю}`,
    };
  },

  formulas(p, task) {
    const law = `\\dfrac{\\text{тёмных}}{\\text{светлых}}\\text{ растёт в }1{,}8\\text{ раза}`;
    if (task) return [`\\text{выживает тот, кого хуже видно}`];
    const share = darkShare(p.bg, p.gen);
    return [p.bg === 1 ? law : p.bg === 2 ? `\\text{теперь так же растёт доля светлых}` : `\\text{обоих видно одинаково}`, `\\text{тёмных: }${green(n(share * 100, 0))}\\%,\\;\\text{светлых: }${yellow(n((1 - share) * 100, 0))}\\%`];
  },

  duration: () => 12,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const gen = t > 0 && t < 12 ? Math.floor(t) : t >= 12 ? 12 : p.gen;
    const shown = task && t > 0 ? Math.min(gen, p.gen) : gen;
    const share = darkShare(p.bg, shown);
    const base = p.bg === 1 ? '#4c3b30' : p.bg === 2 ? '#c6b494' : '#8a765e';
    const c = view.ctx;
    c.fillStyle = base;
    c.beginPath();
    c.roundRect(0, 0, w, h, 18);
    c.fill();
    // трещины и лишайники на коре
    for (let i = 0; i < 70; i++) {
      const x = noise(i + 3) * w;
      const y = noise(i + 33) * h;
      curve(view, [[x, y], [x + (noise(i) - 0.5) * 14, y + 16], [x + (noise(i + 1) - 0.5) * 18, y + 34 + noise(i + 2) * 20]], blend(base, i % 3 ? '#000000' : '#ffffff', 0.22), 3);
    }
    for (let i = 0; i < 26; i++) glow(view, [noise(i + 500) * w, noise(i + 600) * h], 10 + noise(i + 7) * 22, p.bg === 2 ? '#e8e4c8' : '#7a8a5a', p.bg === 3 ? 0.55 : 0.25);
    const count = 40;
    const dark = Math.round(count * share);
    for (let i = 0; i < count; i++) {
      const rank = (i * 17) % count;
      const col = i % 8;
      const row = Math.floor(i / 8);
      const x = 30 + ((w - 60) * (col + 0.2 + noise(i + 71) * 0.6)) / 8 + Math.sin(clock * 0.7 + i) * 3;
      const y = 40 + ((h - 120) * (row + 0.2 + noise(i + 91) * 0.6)) / 5 + Math.cos(clock * 0.6 + i) * 3;
      beetle(view, [x, y], 9, rank < dark ? '#3a2a22' : '#d8c9a8', (noise(i + 13) - 0.5) * 2.4 + Math.sin(clock + i) * 0.15);
    }
    // птица летает и высматривает
    const bx = ((clock * 60) % (w + 160)) - 80;
    const by = h * 0.22 + Math.sin(clock * 1.7) * 26;
    const flap = Math.sin(clock * 9) * 14;
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.beginPath();
    c.ellipse(bx + 12, by + 40, 18, 7, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#2f6f9f';
    c.beginPath();
    c.ellipse(bx, by, 20, 10, 0, 0, Math.PI * 2);
    c.fill();
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(bx - 8, by);
      c.lineTo(bx - 4, by + side * (16 + flap));
      c.lineTo(bx + 8, by);
      c.fill();
    }
    ball(view, [bx + 20, by - 4], 8, '#3f8fc8');
    ring(view, [bx + 22, by - 6], 1.6, '#000000', 2);
    c.fillStyle = '#f0a030';
    c.beginPath();
    c.moveTo(bx + 27, by - 6);
    c.lineTo(bx + 37, by - 3);
    c.lineTo(bx + 27, by - 1);
    c.fill();
    panel(view, 16, h - 66, w - 32, 22, '#000000', 0.5);
    c.fillStyle = '#3a2a22';
    c.fillRect(20, h - 62, (w - 40) * share, 14);
    c.fillStyle = '#d8c9a8';
    c.fillRect(20 + (w - 40) * share, h - 62, (w - 40) * (1 - share), 14);
    panel(view, 16, h - 36, w - 32, 28, '#000000', 0.55);
    caption(view, `Поколение ${shown}: тёмных ${ru(share * 100, 0)}%`);
  },

  judge(p, task) {
    return p.gen === task.target
      ? { ok: true, message: `Верно: в поколении ${task.target}.` }
      : { ok: false, message: `В поколении ${p.gen} тёмных ${ru(darkShare(1, p.gen) * 100, 0)}%.` };
  },
};
