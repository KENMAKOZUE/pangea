// Живое: сердце и кровь, наследственность, естественный отбор.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { GREEN, RED, YELLOW, curve, dot, green, red, ring, yellow, type P } from './common.ts';
import { ball, blend, drift, glow, tint } from './chem-art.ts';
import { caption } from './euclid.ts';
import { callout, labelBox, numbered, type Callout } from './callout.ts';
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

/** Части сердца: tip — куда показывает линия (координаты рисунка), side — в какой колонке подпись. */
const PARTS: { name: string; about: string; tip: P; side: 'left' | 'right'; row: number }[] = [
  { name: 'верхняя полая вена', about: 'кровь от головы и рук', tip: [232, 128], side: 'left', row: 118 },
  { name: 'лёгочная артерия', about: 'несёт кровь без кислорода в лёгкие', tip: [218, 172], side: 'left', row: 168 },
  { name: 'правое предсердие', about: 'принимает кровь из тела', tip: [232, 238], side: 'left', row: 228 },
  { name: 'трёхстворчатый клапан', about: 'не пускает кровь назад', tip: [240, 296], side: 'left', row: 290 },
  { name: 'правый желудочек', about: 'гонит кровь в лёгкие', tip: [262, 352], side: 'left', row: 352 },
  { name: 'нижняя полая вена', about: 'кровь от туловища и ног', tip: [233, 440], side: 'left', row: 430 },
  { name: 'аорта', about: 'самая крупная артерия', tip: [362, 112], side: 'right', row: 100 },
  { name: 'лёгочные вены', about: 'несут кровь с кислородом в сердце', tip: [440, 226], side: 'right', row: 186 },
  { name: 'левое предсердие', about: 'принимает кровь из лёгких', tip: [362, 232], side: 'right', row: 250 },
  { name: 'митральный клапан', about: 'не пускает кровь назад', tip: [355, 286], side: 'right', row: 296 },
  { name: 'левый желудочек', about: 'гонит кровь по телу', tip: [368, 338], side: 'right', row: 342 },
  { name: 'перегородка', about: 'не даёт крови смешаться', tip: [316, 350], side: 'right', row: 400 },
];

/** Рисунок занимает x 150…480, y 62…470; на узком холсте под ним список названий. */
function heartLayout({ w, h }: View) {
  const narrow = w < 470;
  const space = h - (narrow ? 128 : 40);
  const scale = narrow ? Math.min((w - 20) / 330, space / 420) : Math.min((w - 250) / 270, (h - 40) / 420);
  const dx = w / 2 - 308 * scale;
  const dy = 6 + (space - 420 * scale) / 2 - 56 * scale;
  return { narrow, scale, at: ([x, y]: P): P => [dx + x * scale, dy + y * scale], dx, dy };
}

function heartCallouts(view: View, chosen: number): Callout[] {
  const { at } = heartLayout(view);
  return PARTS.map((part, i) => ({
    name: part.name,
    tip: at(part.tip),
    at: [part.side === 'left' ? 6 : view.w - 6, at([0, part.row])[1]],
    align: part.side,
    active: chosen === i + 1,
  }));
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
    const { narrow } = heartLayout(view);
    const i = heartCallouts(view, 0).findIndex((label, k) => {
      if (Math.hypot(x - label.tip[0], y - label.tip[1]) < 20) return true;
      if (narrow) return Math.abs(y - (view.h - 112 + Math.floor(k / 2) * 14 - 4)) < 7 && (x < view.w / 2) === (k % 2 === 0);
      const box = labelBox(view, label);
      return x >= box.left && x <= box.left + box.width && Math.abs(y - label.at[1]) < 11;
    });
    return i < 0 ? null : { part: i + 1 };
  },

  draw(view, p, _t, _task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    const { narrow, scale, dx, dy } = heartLayout(view);
    backdrop(view, '#1c0f18', '#0a0407', '#ff5a6e');
    const flow = drift('heart', clock, p.bpm / 520);
    const beat = drift('beat', clock, p.bpm / 60) % 1;
    // сначала сжимаются предсердия, потом желудочки
    const atria = Math.exp(-((beat - 0.08) ** 2) / 0.003);
    const ventricles = Math.exp(-((beat - 0.32) ** 2) / 0.008);
    c.save();
    frame(view);
    c.save();
    c.translate(dx, dy);
    c.scale(scale, scale);

    const BLUE_IN = '#7f95e6';
    const BLUE_EDGE = '#34427f';
    const RED_IN = '#e66a72';
    const RED_EDGE = '#7d1f31';
    const VIOLET = '#9a8ade';
    const path = (start: P, curves: [P, P, P][]) => {
      c.beginPath();
      c.moveTo(...start);
      for (const [c1, c2, end] of curves) c.bezierCurveTo(...c1, ...c2, ...end);
    };
    /** Сосуд: тёмная стенка и светлый просвет одной и той же кривой. */
    const vessel = (start: P, curves: [P, P, P][], width: number, color: string, edge: string) => {
      c.lineCap = 'butt';
      c.lineJoin = 'round';
      path(start, curves);
      c.strokeStyle = edge;
      c.lineWidth = width + 5;
      c.stroke();
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    };
    const straight = (a: P, b: P): [P, P, P] => [a, b, b];

    // позади сердца: лёгочные вены, нижняя полая вена, нисходящая аорта
    vessel([150, 252], [straight([150, 252], [340, 248])], 15, RED_IN, RED_EDGE);
    vessel([160, 278], [straight([160, 278], [340, 262])], 15, RED_IN, RED_EDGE);
    vessel([465, 218], [straight([465, 218], [370, 230])], 15, RED_IN, RED_EDGE);
    vessel([465, 252], [straight([465, 252], [370, 250])], 15, RED_IN, RED_EDGE);
    vessel([233, 470], [straight([233, 470], [240, 280])], 30, BLUE_IN, BLUE_EDGE);
    vessel([392, 190], [[[408, 240], [404, 400], [404, 470]]], 28, RED_IN, RED_EDGE);

    // мышца сердца
    const squeeze = 1 - 0.03 * ventricles;
    const q = (x: number, y: number): P => [305 + (x - 305) * squeeze, 310 + (y - 310) * squeeze];
    const blob = (start: P, curves: [P, P, P][], paint: string | CanvasGradient, edge: string, width: number, move = q) => {
      path(move(...start), curves.map(([a, b, d]): [P, P, P] => [move(...a), move(...b), move(...d)]));
      c.fillStyle = paint;
      c.fill();
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke();
    };
    const muscle = c.createRadialGradient(310, 320, 30, 310, 310, 140);
    muscle.addColorStop(0, '#d65a6c');
    muscle.addColorStop(1, '#9a2c42');
    blob([210, 214], [
      [[226, 186], [280, 196], [300, 214]],
      [[320, 190], [390, 184], [398, 220]],
      [[432, 268], [430, 356], [378, 428]],
      [[330, 434], [232, 396], [204, 326]],
      [[190, 288], [194, 236], [210, 214]],
    ], muscle, '#f2a2ac', 3);

    // полости; у левого желудочка стенка самая толстая
    const inner = (cx: number, cy: number, k: number) => (x: number, y: number) => q(cx + (x - cx) * k, cy + (y - cy) * k);
    blob([214, 226], [[[228, 208], [272, 208], [282, 232]], [[288, 262], [280, 284], [266, 290]], [[240, 296], [216, 286], [212, 266]], [[208, 250], [208, 236], [214, 226]]], '#5d70c8', '#c9d2ff', 2.5, inner(248, 250, 1 - 0.13 * atria));
    blob([320, 222], [[[334, 206], [382, 208], [388, 232]], [[392, 256], [382, 272], [368, 276]], [[350, 280], [322, 274], [318, 260]], [[314, 246], [314, 232], [320, 222]]], '#c94454', '#ffc6cc', 2.5, inner(352, 244, 1 - 0.13 * atria));
    blob([218, 308], [[[240, 298], [272, 298], [294, 304]], [[302, 338], [322, 374], [356, 404]], [[308, 408], [240, 378], [220, 340]], [[212, 326], [212, 314], [218, 308]]], '#6a7ed6', '#c9d2ff', 2.5, inner(262, 345, 1 - 0.16 * ventricles));
    blob([324, 290], [[[344, 282], [380, 282], [392, 296]], [[402, 326], [396, 362], [376, 392]], [[352, 374], [332, 342], [322, 312]], [[318, 302], [320, 294], [324, 290]]], '#d34c5c', '#ffc6cc', 2.5, inner(358, 330, 1 - 0.2 * ventricles));
    // проходы из предсердий в желудочки и створки клапанов
    const shut = Math.min(1, ventricles * 1.6);
    for (const [left, right, y, color] of [[226, 272, 292, '#6174cc'], [332, 378, 280, '#cd4857']] as const) {
      c.fillStyle = color;
      c.fillRect(left + 3, y - 8, right - left - 6, 22);
      const mid = (left + right) / 2;
      for (const [edge, tip] of [[left, mid], [right, mid]]) {
        const end = q(edge + (tip - edge) * (0.45 + 0.55 * shut), y + 18 * (1 - shut));
        stroke(view, [q(edge, y - 1), end], '#fff4ec', 4);
        line(view, ...end, ...q(edge + (tip - edge) * 0.3, y + 46), 'rgba(255,244,236,0.45)', 1);
      }
    }

    // спереди: верхняя полая вена, лёгочные ветви, аорта, лёгочный ствол
    vessel([236, 70], [[[234, 130], [236, 180], [240, 230]]], 30, BLUE_IN, BLUE_EDGE);
    vessel([300, 176], [[[270, 150], [220, 168], [160, 164]]], 22, VIOLET, BLUE_EDGE);
    vessel([300, 176], [[[340, 160], [400, 166], [465, 162]]], 22, VIOLET, BLUE_EDGE);
    for (const [from, till] of [[[318, 118], [308, 66]], [[344, 108], [344, 60]], [[368, 116], [382, 68]]] as [P, P][]) vessel(from, [straight(from, till)], 13, RED_IN, RED_EDGE);
    vessel([330, 300], [[[318, 250], [296, 190], [304, 140]], [[314, 96], [386, 94], [392, 190]]], 34, RED_IN, RED_EDGE);
    vessel([278, 312], [[[284, 260], [284, 210], [300, 176]]], 28, VIOLET, BLUE_EDGE);
    // клапаны на выходе из желудочков открываются при сжатии
    for (const [x, y] of [[280, 298], [328, 290]] as const) {
      const open = 3 + 9 * ventricles;
      stroke(view, [q(x - 13, y), q(x - open, y - 11)], '#fff4ec', 3);
      stroke(view, [q(x + 13, y), q(x + open, y - 11)], '#fff4ec', 3);
    }

    // кровь: сверху и снизу — в правую половину и в лёгкие, из лёгких — в левую и по телу
    const ROUTES: [P[], string, number][] = [
      [[[236, 70], [236, 180], [244, 250], [248, 298], [262, 350], [284, 330], [280, 290], [284, 220], [300, 176], [220, 166], [160, 164]], '#c3d0ff', 10],
      [[[233, 470], [240, 290], [246, 252]], '#c3d0ff', 4],
      [[[300, 176], [380, 163], [465, 162]], '#c3d0ff', 3],
      [[[465, 220], [370, 232], [352, 250], [355, 290], [366, 345], [340, 332], [330, 292], [308, 220], [304, 140], [330, 102], [370, 106], [390, 140], [398, 260], [404, 470]], '#ffd0d4', 13],
      [[[150, 252], [260, 249], [352, 250]], '#ffd0d4', 4],
      [[[344, 106], [344, 60]], '#ffd0d4', 1],
    ];
    ROUTES.forEach(([points, color, count], k) => {
      for (let i = 0; i < count; i++) dot(view, along(points, flow + i / count + k * 0.05), 3.2, color);
    });
    // стрелки на концах сосудов
    const head = ([x, y]: P, angle: number) => fill(view, [[x + 9 * Math.cos(angle), y + 9 * Math.sin(angle)], [x + 7 * Math.cos(angle + 2.4), y + 7 * Math.sin(angle + 2.4)], [x + 7 * Math.cos(angle - 2.4), y + 7 * Math.sin(angle - 2.4)]], '#ffffff');
    head([236, 92], Math.PI / 2);
    head([233, 448], -Math.PI / 2);
    head([172, 164], Math.PI);
    head([452, 162], 0);
    head([344, 74], -Math.PI / 2);
    head([404, 452], Math.PI / 2);
    head([448, 219], Math.PI + 0.12);
    head([448, 252], Math.PI);
    head([172, 251], 0);
    c.restore();

    // подписи в обычном масштабе
    const chosen = p.part ?? 0;
    const labels = heartCallouts(view, chosen);
    if (narrow) numbered(view, labels, h - 112);
    else for (const label of labels) callout(view, label);
    const part = PARTS[chosen - 1];
    c.restore();
    caption(view, part ? `${part.name[0].toUpperCase()}${part.name.slice(1)}: ${part.about}` : `Пульс ${p.bpm}: нажми на часть сердца`);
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

/** Заметен ли жук на коре: на тёмной видно светлых, на светлой — тёмных, на пятнистой — обоих одинаково. */
export const noticeable = (bg: number, dark: boolean) => (bg === 1 ? !dark : bg === 2 ? dark : true);

/**
 * Охота помнит, где птица и кого уже съела: иначе она перескакивала бы с места на место.
 * target = null — ловить некого, птица сидит.
 */
const hunting = {
  seen: -1e9,
  start: 0,
  round: 0,
  generation: '',
  target: null as number | null,
  side: 1,
  from: null as P | null,
  at: null as P | null,
  eaten: new Map<number, number>(),
};

/** Двигает охоту ко времени clock и возвращает долю текущего захода 0…1. */
function hunt(clock: number, bg: number, dark: number, isDark: (i: number) => boolean, count: number): number {
  // тему открыли заново
  if (clock < hunting.seen || clock - hunting.seen > 1) {
    hunting.target = hunting.from = hunting.at = null;
    hunting.generation = '';
  }
  hunting.seen = clock;
  // новое поколение: жуки снова на местах
  const generation = `${bg}:${dark}`;
  if (generation !== hunting.generation) {
    hunting.generation = generation;
    hunting.eaten.clear();
  }
  let stage = (clock - hunting.start) / HUNT;
  const busy = hunting.target !== null && stage < 1;
  // цель стала незаметной, пока птица летела, — она передумывает
  if (busy && (stage > 0.55 || noticeable(bg, isDark(hunting.target!)))) return stage;
  if (hunting.target !== null && stage >= 1) hunting.eaten.set(hunting.target, hunting.round);
  // на пятнистой коре заметны все, поэтому там на месте съеденных со временем появляются новые
  if (bg === 3) for (const [i, round] of hunting.eaten) if (hunting.round - round > 6) hunting.eaten.delete(i);
  const prey = Array.from({ length: count }, (_, i) => i).filter((i) => !hunting.eaten.has(i) && noticeable(bg, isDark(i)));
  if (!prey.length) {
    hunting.target = null;
    return 0;
  }
  hunting.round++;
  hunting.from = hunting.at;
  hunting.start = clock;
  hunting.target = prey[Math.floor(noise(hunting.round * 7 + 5) * prey.length)] ?? prey[0];
  const column = hunting.target % 8;
  const was = hunting.from?.[0] ?? 0.5;
  // у края птица садится с внутренней стороны
  hunting.side = column === 0 ? -1 : column === 7 ? 1 : (column + 0.5) / 8 >= was ? 1 : -1;
  return 0;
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
  subtitle: 'Птица ловит жуков, которых видно на коре. Незаметные выживают и оставляют потомство того же цвета.',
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
    // охота только на заметных: когда остаются одни замаскированные, птица сидит без добычи
    const stage = hunt(clock, p.bg, dark, isDark, count);
    const target = hunting.target;
    for (let i = 0; i < count; i++) {
      if (hunting.eaten.has(i) || (i === target && stage > 0.55)) continue;
      beetle(view, place(i), 9, isDark(i) ? '#3a2a22' : '#d8c9a8', (noise(i + 13) - 0.5) * 2.4 + Math.sin(clock + i) * 0.15);
    }
    if (target === null) {
      const [fx, fy] = hunting.at ?? [0.12, 0.16];
      hunting.at = [fx, fy];
      bird(view, [fx * w, fy * h], hunting.side, -0.4, 0, null);
    } else {
      const to = place(target);
      // клюв дотягивается до жука, а птица не уходит за край
      const side = hunting.side;
      const perch: P = [to[0] - side * 46, to[1] - 6];
      const from: P = hunting.from ? [hunting.from[0] * w, hunting.from[1] * h] : perch;
      const fly = Math.min(1, stage / 0.5);
      const ease = fly * fly * (3 - 2 * fly);
      const lift = Math.sin(Math.PI * fly);
      const peck = stage > 0.5 && stage < 0.68 ? Math.sin(((stage - 0.5) / 0.18) * Math.PI) : 0;
      const bx = from[0] + (perch[0] - from[0]) * ease;
      const by = from[1] + (perch[1] - from[1]) * ease - lift * 34;
      hunting.at = [bx / w, by / h];
      const holding = stage >= 0.55 && stage < 0.88;
      bird(view, [bx, by], side, fly < 1 ? Math.sin(clock * 22) * lift - 0.4 * (1 - lift) : -0.4, peck, holding ? isDark(target) : null);
      if (holding) {
        // крошки летят, когда птица жуёт
        for (let i = 0; i < 6; i++) {
          const k = (stage - 0.55) / 0.33;
          dot(view, [to[0] + (noise(i + hunting.round) - 0.5) * 34 * k, to[1] + k * k * 22 - noise(i + 2) * 10 * k], 1.8, isDark(target) ? '#2a1e18' : '#f0e4c8', 1 - k);
        }
        text(view, 'хрум!', bx + side * 26, by - 26, '#ffffff');
      }
    }
    panel(view, 16, h - 66, w - 32, 22, '#000000', 0.5);
    c.fillStyle = '#3a2a22';
    c.fillRect(20, h - 62, (w - 40) * share, 14);
    c.fillStyle = '#d8c9a8';
    c.fillRect(20 + (w - 40) * share, h - 62, (w - 40) * (1 - share), 14);
    panel(view, 16, h - 36, w - 32, 28, '#000000', 0.55);
    const rest = target !== null ? '' : hunting.eaten.size ? 'Заметных съели: выжившие дадут потомство' : 'Все жуки под цвет коры — птице некого ловить';
    if (rest) text(view, rest, w / 2, 22, p.bg === 2 ? '#2a1e14' : '#ffffff');
    caption(view, `Поколение ${shown}: тёмных ${ru(share * 100, 0)}%`);
  },

  judge(p, task) {
    return p.gen === task.target
      ? { ok: true, message: `Верно: в поколении ${task.target}.` }
      : { ok: false, message: `В поколении ${p.gen} тёмных ${ru(darkShare(1, p.gen) * 100, 0)}%.` };
  },
};
