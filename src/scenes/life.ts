// Живое: сердце и кровь, наследственность, естественный отбор.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { GREEN, RED, YELLOW, curve, dot, green, red, ring, yellow, type P } from './common.ts';
import { ball, blend, drift, glow, tint } from './chem-art.ts';
import { caption } from './euclid.ts';
import { fill, frame, stroke } from './land-art.ts';
import { noise } from './sky.ts';
import { backdrop, panel } from './themes.ts';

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

/** Части сердца, на которые можно нажать (координаты рисунка 400×470). */
const PARTS: { at: P; r: number; name: string; about: string }[] = [
  { at: [154, 224], r: 30, name: 'Правое предсердие', about: 'принимает кровь из тела' },
  { at: [172, 306], r: 36, name: 'Правый желудочек', about: 'гонит кровь в лёгкие' },
  { at: [252, 208], r: 30, name: 'Левое предсердие', about: 'принимает кровь из лёгких' },
  { at: [250, 298], r: 34, name: 'Левый желудочек', about: 'гонит кровь по телу' },
  { at: [234, 110], r: 30, name: 'Аорта', about: 'самая крупная артерия' },
  { at: [200, 160], r: 22, name: 'Лёгочная артерия', about: 'несёт кровь без кислорода в лёгкие' },
  { at: [147, 110], r: 24, name: 'Верхняя полая вена', about: 'кровь от головы и рук' },
  { at: [140, 330], r: 24, name: 'Нижняя полая вена', about: 'кровь от туловища и ног' },
  { at: [304, 194], r: 22, name: 'Лёгочные вены', about: 'несут кровь с кислородом в сердце' },
];

/** Рисунок сердца 400×470 вписан в холст. */
function heartLayout({ w, h }: View) {
  const scale = Math.min(w / 410, (h - 34) / 470);
  return { scale, dx: (w - 400 * scale) / 2, dy: (h - 34 - 470 * scale) / 2 };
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

  tap(view, _p, x, y): Values | null {
    const { scale, dx, dy } = heartLayout(view);
    const at: P = [(x - dx) / scale, (y - dy) / scale];
    const i = PARTS.findIndex((part) => Math.hypot(at[0] - part.at[0], at[1] - part.at[1]) < part.r);
    return i < 0 ? null : { part: i + 1 };
  },

  draw(view, p, _t, task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    const { scale, dx, dy } = heartLayout(view);
    backdrop(view, '#22101a', '#0b0408', '#ff5a6e');
    const flow = drift('heart', clock, p.bpm / 420);
    const beat = drift('beat', clock, p.bpm / 60) % 1;
    // сначала сжимаются предсердия, потом желудочки
    const atria = Math.exp(-((beat - 0.08) ** 2) / 0.003);
    const ventricles = Math.exp(-((beat - 0.32) ** 2) / 0.008);
    const chosen = p.part ? PARTS[p.part - 1] : null;
    c.save();
    frame(view);
    c.translate(dx, dy);
    c.scale(scale, scale);

    const tube = (points: P[], width: number, color: string, dark: string) => {
      stroke(view, points, dark, width + 4);
      stroke(view, points, color, width);
      stroke(view, points.map(([x, y]): P => [x - width * 0.18, y]), 'rgba(255,255,255,0.22)', width * 0.18);
    };
    const blue = '#7d8fe8';
    const blueDark = '#3f4a9a';
    const red = '#e8606a';
    const redDark = '#8f2436';

    // лёгкие с бронхами
    const breath = 1 + 0.035 * Math.sin(clock * 1.6);
    stroke(view, [[200, 24], [200, 72], [132, 112]], '#d9c3b8', 9);
    stroke(view, [[200, 72], [268, 112]], '#d9c3b8', 9);
    for (const side of [-1, 1]) {
      const at = (x: number, y: number): P => [200 + side * (x * breath), 150 + (y - 150) * breath];
      const paint = c.createRadialGradient(200 + side * 135, 130, 10, 200 + side * 135, 160, 120);
      paint.addColorStop(0, '#f3a8b4');
      paint.addColorStop(1, '#a4506a');
      c.fillStyle = paint;
      c.beginPath();
      c.moveTo(...at(70, 62));
      c.bezierCurveTo(...at(130, 40), ...at(188, 130), ...at(184, 232));
      c.bezierCurveTo(...at(182, 272), ...at(128, 250), ...at(96, 238));
      c.bezierCurveTo(...at(62, 200), ...at(58, 100), ...at(70, 62));
      c.fill();
      for (const [x, y] of [[132, 112], [150, 170], [126, 208], [162, 214]] as const) {
        stroke(view, [at(68, 98), at((68 + x) / 2 + 8, (98 + y) / 2 - 8), at(x, y)], 'rgba(255,235,235,0.35)', 3);
      }
    }

    // сосуды позади сердца: лёгочные вены и нисходящая аорта
    tube([[318, 196], [285, 188], [258, 192]], 13, red, redDark);
    tube([[84, 188], [150, 172], [232, 186]], 13, red, redDark);
    tube([[268, 96], [296, 122], [296, 300], [296, 392], [262, 420]], 20, red, redDark);
    // тело: сеть капилляров, где кровь отдаёт кислород
    const net = c.createLinearGradient(130, 0, 270, 0);
    net.addColorStop(0, blue);
    net.addColorStop(1, red);
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = net;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(138, 420);
      c.bezierCurveTo(170, 392 + i * 19, 230, 392 + i * 19, 262, 420);
      c.stroke();
    }
    tube([[154, 236], [142, 300], [136, 380], [138, 420]], 20, blue, blueDark);

    // стенка сердца
    const squeeze = 1 - 0.035 * ventricles;
    const q = (x: number, y: number): P => [200 + (x - 200) * squeeze, 270 + (y - 270) * squeeze];
    glow(view, [208, 270], 150, '#ff2a48', 0.18 + 0.3 * ventricles);
    const shape = (start: P, curves: [P, P, P][], paint: string | CanvasGradient, edge?: string, width = 0) => {
      c.beginPath();
      c.moveTo(...start);
      for (const [c1, c2, end] of curves) c.bezierCurveTo(...c1, ...c2, ...end);
      c.fillStyle = paint;
      c.fill();
      if (edge) {
        c.strokeStyle = edge;
        c.lineWidth = width;
        c.stroke();
      }
    };
    const muscle = c.createRadialGradient(215, 260, 20, 215, 270, 130);
    muscle.addColorStop(0, '#d9546a');
    muscle.addColorStop(1, '#8e1f38');
    shape(q(122, 196), [
      [q(142, 164), q(186, 184), q(200, 200)],
      [q(224, 160), q(290, 162), q(292, 214)],
      [q(316, 268), q(290, 346), q(250, 376)],
      [q(196, 380), q(110, 306), q(112, 244)],
      [q(108, 222), q(112, 206), q(122, 196)],
    ], muscle, '#f4a0ac', 3);
    // четыре камеры; левый желудочек меньше внутри, потому что стенка у него толще
    const shrink = (cx: number, cy: number, k: number) => (x: number, y: number): P => q(cx + (x - cx) * k, cy + (y - cy) * k);
    const ra = shrink(154, 222, 1 - 0.14 * atria);
    shape(ra(126, 212), [[ra(134, 184), ra(182, 190), ra(188, 214)], [ra(194, 244), ra(170, 256), ra(146, 254)], [ra(120, 252), ra(118, 232), ra(126, 212)]], '#5566c4', '#c3ccff', 2);
    const la = shrink(248, 206, 1 - 0.14 * atria);
    shape(la(218, 196), [[la(226, 176), la(276, 176), la(280, 206)], [la(282, 230), la(258, 240), la(238, 236)], [la(212, 232), la(208, 214), la(218, 196)]], '#c23a4e', '#ffc0c8', 2);
    const rv = shrink(170, 300, 1 - 0.2 * ventricles);
    shape(rv(132, 266), [[rv(156, 254), rv(198, 256), rv(208, 268)], [rv(214, 300), rv(222, 340), rv(234, 358)], [rv(186, 356), rv(130, 312), rv(132, 266)]], '#6474d4', '#c3ccff', 2);
    const lv = shrink(248, 292, 1 - 0.24 * ventricles);
    shape(lv(226, 250), [[lv(244, 240), lv(270, 244), lv(272, 260)], [lv(280, 298), lv(268, 336), lv(250, 354)], [lv(232, 328), lv(218, 280), lv(226, 250)]], '#d2465a', '#ffc0c8', 2);
    // клапаны: между предсердием и желудочком открыты, пока желудочки не сжались
    const shut = Math.min(1, ventricles * 1.6);
    for (const [left, right, y] of [[136, 188, 257], [226, 272, 243]] as const) {
      const mid = (left + right) / 2;
      for (const [edge, tip] of [[left, mid - 2], [right, mid + 2]]) {
        const flap: P = [edge + (tip - edge) * (0.35 + 0.65 * shut), y + 20 * (1 - shut)];
        stroke(view, [q(edge, y), q(...flap)], '#fff0e8', 3);
        for (const k of [0.4, 0.6]) line(view, ...q(...flap), ...q(edge + (right - left) * (edge === left ? k * 0.5 : -k * 0.5), y + 44), 'rgba(255,240,232,0.35)', 0.8);
      }
    }

    // сосуды спереди: полые вены, лёгочный ствол, аорта
    tube([[148, 56], [146, 130], [150, 210]], 20, blue, blueDark);
    tube([[226, 92], [224, 58]], 10, red, redDark);
    tube([[248, 90], [252, 56]], 10, red, redDark);
    tube([[238, 252], [224, 196], [222, 130], [228, 96], [248, 84], [268, 96]], 23, red, redDark);
    tube([[190, 262], [198, 190], [204, 142]], 22, '#8a86e0', '#47419a');
    tube([[204, 142], [160, 122], [96, 132]], 14, '#8a86e0', '#47419a');
    tube([[204, 142], [256, 134], [316, 142]], 14, '#8a86e0', '#47419a');
    // полулунные клапаны открываются, когда желудочки выталкивают кровь
    for (const [x, y] of [[193, 242], [235, 238]] as const) {
      const open = 2 + 8 * ventricles;
      stroke(view, [q(x - 11, y), q(x - open, y - 9)], '#fff0e8', 2.5);
      stroke(view, [q(x + 11, y), q(x + open, y - 9)], '#fff0e8', 2.5);
    }

    // клетки крови по кругу
    const ROUTES: [P[], string, number][] = [
      // из тела в правое предсердие и желудочек, оттуда в лёгкие
      [[[138, 420], [136, 380], [142, 300], [154, 232], [162, 236], [162, 280], [180, 318], [194, 290], [190, 262], [198, 190], [204, 142], [160, 122], [96, 132]], blue, 9],
      [[[148, 56], [146, 130], [150, 210], [162, 236]], blue, 3],
      [[[204, 142], [256, 134], [316, 142]], blue, 3],
      // из лёгких в левое сердце и по всему телу
      [[[318, 196], [285, 188], [248, 206], [250, 244], [250, 300], [250, 330], [238, 290], [238, 252], [224, 196], [222, 130], [228, 96], [248, 84], [268, 96], [296, 122], [296, 300], [296, 392], [262, 420]], '#ff7a84', 12],
      [[[84, 188], [150, 172], [232, 186], [248, 206]], '#ff7a84', 4],
      [[[228, 96], [224, 58]], '#ff7a84', 1],
      [[[250, 90], [252, 56]], '#ff7a84', 1],
      [[[262, 420], [200, 440], [138, 420]], '#c87ab4', 3],
    ];
    ROUTES.forEach(([points, color, count], k) => {
      for (let i = 0; i < count; i++) ball(view, along(points, flow + i / count + k * 0.04), 3.6, color);
    });

    if (chosen) ring(view, chosen.at, chosen.r + 4 + Math.sin(clock * 5) * 2, YELLOW, 2.5);
    c.restore();

    // подписи в обычном масштабе, чтобы читались на любом экране
    const put = (name: string, [x, y]: P, color = '#fff') => text(view, name, dx + x * scale, dy + y * scale, color);
    if (w >= 300) {
      put('лёгкие', [62, 262], '#ffc4d0');
      put('тело', [200, 455], '#e8c0a0');
      if (!task) {
        put('ПП', [154, 224]);
        put('ПЖ', [172, 302]);
        put('ЛП', [252, 210]);
        put('ЛЖ', [250, 290]);
        put('аорта', [304, 80], '#ffc0c8');
      }
    }
    text(view, 'Нажми на часть сердца, чтобы узнать, что это', w / 2, 18, 'rgba(255,255,255,0.55)');
    c.restore();
    caption(view, chosen && !task ? `${chosen.name}: ${chosen.about}` : `Пульс ${p.bpm}: ударов в секунду ${ru(p.bpm / 60, 1)}`);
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

const HUNT = 2; // секунды на одного жука

/** Кого схватит птица в этот раз: кого лучше видно, того чаще (в 1,8 раза, как в модели). */
export function victim(k: number, bg: number, isDark: (i: number) => boolean, count: number): number {
  const fit = bg === 1 ? 1.8 : bg === 2 ? 1 / 1.8 : 1;
  const all = Array.from({ length: count }, (_, i) => i);
  const darks = all.filter(isDark);
  const lights = all.filter((i) => !isDark(i));
  const chance = (lights.length * fit) / (lights.length * fit + darks.length);
  const pool = noise(k * 3 + 1) < chance ? lights : darks;
  return pool[Math.min(pool.length - 1, Math.floor(noise(k * 7 + 5) * pool.length))] ?? 0;
}

/** Синица: side — куда смотрит, wing −1…1, peck 0…1 — наклон к жуку, held — жук в клюве. */
function bird(view: View, [x, y]: P, side: number, wing: number, peck: number, held: boolean | null) {
  const c = view.ctx;
  const oval = (cx: number, cy: number, rx: number, ry: number, angle: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, angle, 0, Math.PI * 2);
    c.fill();
  };
  c.save();
  c.translate(x, y);
  c.scale(side * 1.35, 1.35);
  c.rotate(peck * 0.6);
  oval(6, 34, 20, 6, 0, 'rgba(0,0,0,0.25)');
  fill(view, [[-16, -3], [-38, -9], [-34, 2], [-38, 8], [-14, 6]], '#2b4f6e');
  oval(0, 2, 20, 13, -0.15, '#f2c531');
  oval(-4, -3, 17, 9, -0.2, '#5d7c4a');
  fill(view, [[-10, -4], [-26, -4 - wing * 24], [-6, -2 - wing * 14], [9, -3]], '#3a678c');
  fill(view, [[-8, -3], [-22, -3 - wing * 18], [6, -2]], '#5b8cb4');
  oval(18, -8, 11, 10, 0, '#1b2733');
  oval(19, -5, 7, 5, 0.2, '#f5f5ee');
  oval(17, -15, 8, 4, 0, '#2f6f9f');
  dot(view, [22, -10], 2.3, '#000000');
  dot(view, [22.8, -10.8], 0.8, '#ffffff');
  const gape = held === null ? peck * 3 : 3 + Math.abs(wing) * 2;
  fill(view, [[27, -10], [41, -7 - gape * 0.6], [28, -6]], '#4a4a52');
  fill(view, [[27, -6], [39, -5 + gape], [27, -3]], '#35353c');
  if (held !== null) {
    oval(40, -4, 6, 8, 0.6, held ? '#3a2a22' : '#d8c9a8');
    for (const k of [-4, 0, 4]) line(view, 40 + k, -4, 43 + k * 1.8, 7, '#14100c', 1);
  }
  for (const leg of [-3, 6]) line(view, leg, 13, leg + 2, 22 + peck * 3, '#8a7a6a', 1.6);
  c.restore();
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
    const isDark = (i: number) => (i * 17) % count < dark;
    const place = (i: number): P => [
      30 + ((w - 60) * ((i % 8) + 0.2 + noise(i + 71) * 0.6)) / 8 + Math.sin(clock * 0.7 + i) * 3,
      44 + ((h - 130) * (Math.floor(i / 8) + 0.2 + noise(i + 91) * 0.6)) / 5 + Math.cos(clock * 0.6 + i) * 3,
    ];
    // охота: каждые HUNT секунд птица хватает одного жука
    const round = Math.floor(clock / HUNT);
    const stage = clock / HUNT - round;
    const prey = (k: number) => victim(k, p.bg, isDark, count);
    const target = prey(round);
    const eaten = new Set([1, 2, 3, 4, 5].map((back) => prey(round - back)));
    for (let i = 0; i < count; i++) {
      if (eaten.has(i) || (i === target && stage > 0.55)) continue;
      // на месте съеденного вырастает новый жук
      const born = i === prey(round - 6) && !eaten.has(i) ? Math.min(1, stage * 3) : 1;
      beetle(view, place(i), 9 * born, isDark(i) ? '#3a2a22' : '#d8c9a8', (noise(i + 13) - 0.5) * 2.4 + Math.sin(clock + i) * 0.15);
    }
    // перелёт по дуге от прошлой жертвы к новой, потом клюёт и глотает
    const from = place(prey(round - 1));
    const to = place(target);
    const fly = Math.min(1, stage / 0.5);
    const ease = fly * fly * (3 - 2 * fly);
    const side = to[0] >= from[0] ? 1 : -1;
    const peck = stage > 0.5 && stage < 0.68 ? Math.sin(((stage - 0.5) / 0.18) * Math.PI) : 0;
    const bx = from[0] + (to[0] - from[0]) * ease - side * 42;
    const by = from[1] + (to[1] - from[1]) * ease - 10 - Math.sin(Math.PI * fly) * 46;
    const holding = stage >= 0.55 && stage < 0.88;
    bird(view, [bx, by], side, fly < 1 ? Math.sin(clock * 22) : -0.4, peck, holding ? isDark(target) : null);
    if (holding) {
      // крошки летят, когда птица жуёт
      for (let i = 0; i < 6; i++) {
        const k = (stage - 0.55) / 0.33;
        dot(view, [to[0] + (noise(i + round) - 0.5) * 34 * k, to[1] + k * k * 22 - noise(i + 2) * 10 * k], 1.8, isDark(target) ? '#2a1e18' : '#f0e4c8', 1 - k);
      }
      text(view, 'хрум!', bx + side * 26, by - 22, '#ffffff');
    }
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
