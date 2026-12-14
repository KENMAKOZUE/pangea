// Геометрия, которую можно крутить и тянуть: конус, многогранники, спирограф, круг и треугольник.
import { line, text, type View } from '../draw.ts';
import { lang } from '../i18n.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, purple, rad, red, ring, yellow, type P } from './common.ts';
import { glow, tint } from './chem-art.ts';
import { caption } from './euclid.ts';
import { fill, frame, stroke, trace } from './land-art.ts';
import { backdrop, panel } from './themes.ts';

const TAU = Math.PI * 2;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const hintLine = (view: View, s: string) => text(view, s, view.w / 2, 20, 'rgba(255,255,255,0.55)');

// ——— Конические сечения ———

const HALF = rad(30); // угол между осью конуса и образующей
const TALL = 1.5; // высота каждой половины
/** Расстояние ножа от вершины: для крутых эллипсов меньше, иначе они выходят за край конуса. */
const cutAt = (b: number) => {
  const closed = TALL * 0.92 * (Math.cos(b) - Math.tan(HALF) * Math.sin(b));
  return closed > 1e-6 ? Math.min(0.55, closed) : 0.55;
};
export const CONICS = ['круг', 'эллипс', 'парабола', 'гипербола'];

/** Какое сечение даёт наклон ножа в градусах. */
export const conicKind = (tilt: number) => (tilt === 0 ? 0 : tilt < 60 ? 1 : tilt === 60 ? 2 : 3);

type V3 = [x: number, y: number, z: number];

/** Дуги пересечения конуса с плоскостью z·cos β = x·sin β + расстояние до вершины. */
export function conicArcs(tilt: number): V3[][] {
  const b = rad(tilt);
  const k = Math.tan(HALF);
  const cut = cutAt(b);
  const arcs: V3[][] = [];
  for (const nappe of [1, -1]) {
    let arc: V3[] = [];
    for (let i = 0; i <= 720; i++) {
      const a = (i / 720) * TAU - Math.PI;
      const down = (nappe * Math.cos(b)) / k - Math.cos(a) * Math.sin(b);
      const r = cut / down;
      if (down > 1e-6 && r / k <= TALL) arc.push([r * Math.cos(a), r * Math.sin(a), (nappe * r) / k]);
      else if (arc.length) {
        arcs.push(arc);
        arc = [];
      }
    }
    if (arc.length) arcs.push(arc);
  }
  return arcs;
}

/** На узком экране конус сверху, сечение снизу; на широком — рядом. */
function split({ w, h }: View) {
  const tall = w < 560;
  return tall
    ? { cone: { x: 0, y: 26, w, h: (h - 60) * 0.55 }, flat: { x: 12, y: 30 + (h - 60) * 0.55, w: w - 24, h: (h - 60) * 0.45 - 6 } }
    : { cone: { x: 0, y: 26, w: w * 0.55, h: h - 62 }, flat: { x: w * 0.56, y: 34, w: w * 0.44 - 14, h: h - 80 } };
}

export const conic: Scene = {
  drag: true,
  tap(_view, p, _x, y, first): Values | null {
    if (first !== false) return { gy: y, gt: p.tilt };
    return { tilt: clamp(p.gt + Math.round((p.gy - y) / 12) * 5, 0, 90) };
  },
  section: 'Фигуры',
  nav: 'Конические сечения',
  title: 'Четыре кривые из одного конуса',
  subtitle: 'Разрежь двойной конус плоскостью. Наклон ножа решает, что получится: круг, эллипс, парабола или гипербола. Тяни мышью вверх и вниз.',
  params: [{ key: 'tilt', label: 'Наклон ножа', unit: '°', color: YELLOW, min: 0, max: 90, step: 5, value: 30 }],
  legend: [[BLUE, 'конус'], [YELLOW, 'плоскость разреза'], [RED, 'линия разреза']],

  makeTask() {
    const target = pick([0, 1, 2, 3]);
    return {
      text: `Наклони нож так, чтобы получилась нужная кривая: ${CONICS[target]}.`,
      fixed: {},
      target,
      hint: `\\text{образующая конуса наклонена на } 60^\\circ`,
    };
  },

  formulas(p, task) {
    const law = `e=\\dfrac{\\sin ${yellow('\\beta')}}{\\sin 60^\\circ}`;
    if (task) return [law];
    return [law, `e=${red(n(Math.sin(rad(p.tilt)) / Math.sin(rad(60)), 2))}`, `e=0\\ \\text{круг},\\ e<1\\ \\text{эллипс},\\ e=1\\ \\text{парабола},\\ e>1\\ \\text{гипербола}`];
  },

  duration: () => 6,

  draw(view, p) {
    const c = view.ctx;
    backdrop(view, '#0c1326', '#05070f', '#7cc4ff');
    frame(view);
    const { cone, flat } = split(view);
    const unit = Math.min(cone.w / 3.6, cone.h / 3.5);
    const mid: P = [cone.x + cone.w / 2, cone.y + cone.h / 2];
    // косоугольный вид: ось y уходит в глубину
    const to = ([x, y, z]: V3): P => [mid[0] + (x + y * 0.18) * unit, mid[1] - (z - y * 0.32) * unit];
    const R = TALL * Math.tan(HALF);
    const circle = (z: number, from: number, till: number) => Array.from({ length: 49 }, (_, i): P => {
      const a = from + ((till - from) * i) / 48;
      return to([R * Math.cos(a), R * Math.sin(a), z]);
    });
    for (const z of [TALL, -TALL]) {
      // боковая поверхность и ободок
      fill(view, [to([0, 0, 0]), ...circle(z, 0, TAU)], 'rgba(124,196,255,0.10)');
      stroke(view, circle(z, 0, TAU), 'rgba(124,196,255,0.7)', 1.4);
      for (const a of [Math.PI * 0.02, Math.PI * 0.98]) stroke(view, [to([0, 0, 0]), to([R * Math.cos(a), R * Math.sin(a), z])], 'rgba(124,196,255,0.8)', 1.6);
    }
    // плоскость: прямоугольник вдоль наклона, проходящий через точку на высоте разреза
    const b = rad(p.tilt);
    const centre: V3 = [-cutAt(b) * Math.sin(b), 0, cutAt(b) * Math.cos(b)];
    const reach = 1.35;
    const corner = (u: number, v: number): P => to([centre[0] + u * Math.cos(b), v, centre[2] + u * Math.sin(b)]);
    const sheet = [corner(-reach, -1), corner(reach, -1), corner(reach, 1), corner(-reach, 1)];
    fill(view, sheet, 'rgba(255,217,122,0.16)');
    stroke(view, [...sheet, sheet[0]], 'rgba(255,217,122,0.75)', 1.2);
    const arcs = conicArcs(p.tilt);
    for (const arc of arcs) {
      stroke(view, arc.map(to), 'rgba(255,138,122,0.3)', 8);
      stroke(view, arc.map(to), RED, 2.6);
    }
    // то же сечение, если смотреть на нож прямо
    panel(view, flat.x, flat.y, flat.w, flat.h, '#ff8a7a', 0.07);
    const shapes = arcs.map((arc) => arc.map(([x, y, z]): P => [y, (x - centre[0]) * Math.cos(b) + (z - centre[2]) * Math.sin(b)]));
    const all = shapes.flat();
    if (all.length) {
      const xs = all.map((q) => q[0]);
      const ys = all.map((q) => q[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const k = Math.min((flat.w - 30) / Math.max(1.6, x1 - x0), (flat.h - 50) / Math.max(1.6, y1 - y0));
      for (const shape of shapes) curve(view, shape.map(([x, y]): P => [flat.x + flat.w / 2 + (x - (x0 + x1) / 2) * k, flat.y + flat.h / 2 + 8 - (y - (y0 + y1) / 2) * k]), RED, 2.6);
    }
    text(view, 'вид прямо на разрез', flat.x + flat.w / 2, flat.y + 18, '#c9a5a0');
    hintLine(view, 'Тяни вверх и вниз: нож наклоняется');
    c.restore();
    caption(view, `Наклон ${p.tilt}°: ${CONICS[conicKind(p.tilt)]}`);
  },

  judge(p, task) {
    const got = conicKind(p.tilt);
    return got === task.target
      ? { ok: true, message: `Верно: ${CONICS[got]}.` }
      : { ok: false, message: `Получилось другое: ${CONICS[got]}.` };
  },
};

// ——— Платоновы тела ———

const PHI = (1 + Math.sqrt(5)) / 2;
const signs = [-1, 1];
/** Перестановки по кругу: (a, b, c) → (b, c, a) → (c, a, b). */
const cycle = ([a, b, c]: V3): V3[] => [[a, b, c], [b, c, a], [c, a, b]];
const corners: V3[] = signs.flatMap((x) => signs.flatMap((y) => signs.map((z): V3 => [x, y, z])));

export const SOLIDS = ['тетраэдр', 'куб', 'октаэдр', 'додекаэдр', 'икосаэдр'];
const POINTS: V3[][] = [
  [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
  corners,
  [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
  [...corners, ...signs.flatMap((a) => signs.flatMap((b) => cycle([0, a / PHI, b * PHI])))],
  signs.flatMap((a) => signs.flatMap((b) => cycle([0, a, b * PHI]))),
];

/** Грани выпуклого многогранника: плоскости, по одну сторону от которых лежат все вершины. */
function facesOf(points: V3[]): number[][] {
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const found = new Map<string, number[]>();
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      for (let k = j + 1; k < points.length; k++) {
        let normal = cross(sub(points[j], points[i]), sub(points[k], points[i]));
        if (dot3(normal, points[i]) < 0) normal = [-normal[0], -normal[1], -normal[2]];
        const level = dot3(normal, points[i]);
        if (points.some((q) => dot3(normal, q) > level + 1e-6)) continue;
        const on = points.map((_, m) => m).filter((m) => dot3(normal, points[m]) > level - 1e-6);
        const key = on.join();
        if (found.has(key)) continue;
        // обход по кругу вокруг центра грани
        const mid = on.reduce<V3>((s, m) => [s[0] + points[m][0] / on.length, s[1] + points[m][1] / on.length, s[2] + points[m][2] / on.length], [0, 0, 0]);
        const u = sub(points[on[0]], mid);
        const v = cross(normal, u);
        const size = Math.hypot(...normal);
        const angle = (m: number) => Math.atan2(dot3(sub(points[m], mid), v) / size, dot3(sub(points[m], mid), u));
        found.set(key, on.sort((a, b) => angle(a) - angle(b)));
      }
    }
  }
  return [...found.values()];
}

export const FACES = POINTS.map(facesOf);
export const counts = (kind: number) => {
  const v = POINTS[kind - 1].length;
  const f = FACES[kind - 1].length;
  return { v, f, e: FACES[kind - 1].reduce((s, face) => s + face.length, 0) / 2 };
};

/** «Г» в словаре занята гуанином из ДНК, поэтому грани подписываются здесь. */
const FACE = lang === 'en' ? 'F' : 'Г';

export const platonic: Scene = {
  drag: true,
  alive: true,
  tap(_view, p, x, y, first): Values | null {
    if (first !== false) return { gx: x, gy: y, ga: p.yaw ?? 0.6, gb: p.pitch ?? 0.45 };
    return { yaw: p.ga + (x - p.gx) / 90, pitch: clamp(p.gb + (y - p.gy) / 90, -1.4, 1.4) };
  },
  section: 'Фигуры',
  nav: 'Платоновы тела',
  title: 'Пять правильных многогранников',
  subtitle: 'Все грани — одинаковые правильные многоугольники, и в каждой вершине их поровну. Таких тел ровно пять. Покрути мышью.',
  params: [
    { key: 'kind', label: 'Тело: 1 тетраэдр, 2 куб, 3 октаэдр, 4 додекаэдр, 5 икосаэдр', unit: '', color: PURPLE, min: 1, max: 5, step: 1, value: 4 },
    { key: 'ans', label: 'Твой ответ: рёбер', unit: '', color: GREEN, min: 4, max: 32, step: 1, value: 4, taskOnly: true },
  ],
  legend: [[PURPLE, 'грани (Г)'], [YELLOW, 'рёбра (Р)'], [RED, 'вершины (В)']],

  makeTask() {
    const kind = pick([1, 2, 3, 4, 5]);
    const { v, f, e } = counts(kind);
    return {
      text: `У многогранника ${v} вершин и ${f} граней. Сколько у него рёбер?`,
      fixed: { kind },
      target: e,
      hint: `${red('\\text{В}')}-${yellow('\\text{Р}')}+\\text{${FACE}}=2`,
    };
  },

  formulas(p, task) {
    const law = `${red('\\text{В}')}-${yellow('\\text{Р}')}+\\text{${FACE}}=2`;
    if (task) return [law];
    const { v, f, e } = counts(p.kind);
    return [law, `${red(v)}-${yellow(e)}+${f}=2`];
  },

  duration: () => 6,

  draw(view, p, _t, task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    backdrop(view, '#150f28', '#07060f', '#c9a7ff');
    frame(view);
    const points = POINTS[p.kind - 1];
    const size = Math.hypot(...points[0]);
    const unit = (Math.min(w, h - 90) * 0.42) / size;
    const yaw = (p.yaw ?? 0.6) + clock * 0.25;
    const pitch = p.pitch ?? 0.45;
    const turned = points.map(([x, y, z]): V3 => {
      const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
      const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
      return [x1, y * Math.cos(pitch) - z1 * Math.sin(pitch), y * Math.sin(pitch) + z1 * Math.cos(pitch)];
    });
    const flat = turned.map(([x, y, z]): P => {
      const zoom = 1 + (z / size) * 0.12;
      return [w / 2 + x * unit * zoom, (h - 20) / 2 - y * unit * zoom];
    });
    glow(view, [w / 2, (h - 20) / 2], unit * size * 1.5, '#c9a7ff', 0.18);
    const faces = FACES[p.kind - 1]
      .map((face) => ({ face, depth: face.reduce((s, m) => s + turned[m][2], 0) / face.length }))
      .sort((a, b) => a.depth - b.depth);
    for (const { face, depth } of faces) {
      const near = depth > 0;
      const shape = face.map((m) => flat[m]);
      fill(view, shape, tint('#c9a7ff', 0.1 + Math.max(0, depth / size) * 0.32));
      c.strokeStyle = near ? YELLOW : 'rgba(255,217,122,0.28)';
      c.lineWidth = near ? 2 : 1;
      trace(view, shape);
      c.stroke();
    }
    flat.forEach((q, i) => dot(view, q, turned[i][2] > 0 ? 4.5 : 3, RED, turned[i][2] > 0 ? 1 : 0.4));
    hintLine(view, 'Покрути мышью');
    c.restore();
    const { v, f, e } = counts(p.kind);
    caption(view, task ? `${SOLIDS[p.kind - 1]}: В = ${v}, Г = ${f}` : `${SOLIDS[p.kind - 1]}: ${v} − ${e} + ${f} = 2`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: рёбер ${task.target}.` }
      : { ok: false, message: `Не сходится: В − Р + Г должно равняться 2.` };
  },
};

// ——— Спирограф ———

const RING = 60;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** Сколько лепестков получится, если круг из r зубьев катить внутри кольца из 60. */
export const petals = (r: number) => RING / gcd(RING, r);
/** Точка пера, когда центр катящегося круга прошёл угол a. Кольцо радиуса 1. */
export function penAt(r: number, pen: number, a: number): P {
  const small = r / RING;
  const arm = small * pen;
  const spin = ((1 - small) / small) * a;
  return [(1 - small) * Math.cos(a) + arm * Math.cos(spin), (1 - small) * Math.sin(a) - arm * Math.sin(spin)];
}

export const spirograph: Scene = {
  drag: true,
  tap(_view, p, x, y, first): Values | null {
    if (first !== false) return { gx: x, gy: y, gr: p.r, gp: p.pen };
    return {
      r: clamp(p.gr + Math.round((x - p.gx) / 10), 5, 45),
      pen: clamp(Math.round((p.gp + (p.gy - y) / 150) * 10) / 10, 0.2, 1),
    };
  },
  section: 'Фигуры',
  nav: 'Спирограф',
  title: 'Узоры катящегося круга',
  subtitle: 'Маленький круг катится внутри большого, а перо на нём рисует. Тяни мышью вбок — размер круга, вверх и вниз — место пера. Запусти.',
  params: [
    { key: 'r', label: 'Катящийся круг', unit: 'зубьев', color: BLUE, min: 5, max: 45, step: 1, value: 21 },
    { key: 'pen', label: 'Перо: от центра к краю', unit: '', color: RED, min: 0.2, max: 1, step: 0.1, value: 0.8 },
  ],
  legend: [[PURPLE, 'кольцо из 60 зубьев'], [BLUE, 'катящийся круг'], [RED, 'перо']],

  makeTask() {
    const target = pick([3, 4, 5, 6, 10, 12, 15]);
    return {
      text: `Подбери катящийся круг, чтобы у узора было лепестков: ${target}.`,
      fixed: {},
      target,
      hint: `\\text{лепестков}=\\dfrac{60}{\\text{НОД}(60,${blue('r')})}`,
    };
  },

  formulas(p, task) {
    const law = `\\text{лепестков}=\\dfrac{60}{\\text{НОД}(60,${blue('r')})}`;
    if (task) return [law];
    return [law, `\\dfrac{60}{${gcd(RING, p.r)}}=${red(petals(p.r))}`];
  },

  duration: () => 9,

  draw(view, p, t) {
    const { w, h } = view;
    const c = view.ctx;
    backdrop(view, '#111033', '#06060f', '#ff8a7a');
    frame(view);
    const R = Math.min(w, h - 90) * 0.44;
    const mid: P = [w / 2, (h - 16) / 2];
    const to = ([x, y]: P): P => [mid[0] + x * R, mid[1] - y * R];
    const turns = p.r / gcd(RING, p.r);
    const total = turns * TAU;
    const steps = turns * 120;
    const path = (share: number) => Array.from({ length: Math.round(steps * share) + 1 }, (_, i) => to(penAt(p.r, p.pen, (i / steps) * total)));
    const done = Math.min(1, t / 9);
    ring(view, mid, R, PURPLE, 2);
    for (let i = 0; i < RING; i++) {
      const a = (i / RING) * TAU;
      line(view, mid[0] + Math.cos(a) * R, mid[1] + Math.sin(a) * R, mid[0] + Math.cos(a) * (R - 5), mid[1] + Math.sin(a) * (R - 5), 'rgba(201,167,255,0.6)', 1.5);
    }
    // весь будущий узор бледно, нарисованное — ярко
    stroke(view, path(1), 'rgba(255,138,122,0.22)', 1.2);
    if (done > 0) {
      stroke(view, path(done), 'rgba(255,138,122,0.25)', 6);
      stroke(view, path(done), '#ffb3a6', 1.8);
    }
    const a = done * total;
    const small = p.r / RING;
    const centre = to([(1 - small) * Math.cos(a), (1 - small) * Math.sin(a)]);
    const nib = to(penAt(p.r, p.pen, a));
    c.fillStyle = 'rgba(124,196,255,0.14)';
    c.beginPath();
    c.arc(...centre, small * R, 0, TAU);
    c.fill();
    ring(view, centre, small * R, BLUE, 2);
    line(view, ...centre, ...nib, 'rgba(255,255,255,0.6)', 1.5);
    dot(view, centre, 3, BLUE);
    glow(view, nib, 12, '#ff8a7a', 0.9);
    dot(view, nib, 4, '#ffffff');
    hintLine(view, 'Тяни: вбок — круг, вверх и вниз — перо');
    c.restore();
    caption(view, done >= 1 ? `Узор замкнулся: лепестков ${petals(p.r)}` : `Кругов по кольцу до замыкания: ${turns}`);
  },

  judge(p, task) {
    return petals(p.r) === task.target
      ? { ok: true, message: `Верно: лепестков ${task.target}.` }
      : { ok: false, message: `Получилось лепестков: ${petals(p.r)}.` };
  },
};

// ——— Площадь круга ———

export const circleArea: Scene = {
  section: 'Фигуры',
  nav: 'Площадь круга',
  title: 'Круг превращается в прямоугольник',
  subtitle: 'Разрежь круг на дольки и уложи их навстречу друг другу. Чем тоньше дольки, тем ближе фигура к прямоугольнику πr на r.',
  params: [
    { key: 'slices', label: 'Долек', unit: '', color: YELLOW, min: 6, max: 60, step: 2, value: 16 },
    { key: 'r', label: 'Радиус', unit: 'см', color: GREEN, min: 2, max: 5, step: 1, value: 4 },
    { key: 'ans', label: 'Твой ответ: площадь', unit: 'см²', color: PURPLE, min: 1, max: 90, step: 1, value: 1, taskOnly: true },
  ],
  legend: [[RED, 'половина окружности'], [BLUE, 'другая половина'], [GREEN, 'радиус']],

  makeTask() {
    const r = pick([2, 3, 4, 5]);
    return {
      text: `Радиус круга ${r} см. Чему равна его площадь? Округли до целого.`,
      fixed: { r },
      target: Math.round(Math.PI * r * r),
      hint: `S=\\pi ${green('r')}^2,\\quad \\pi\\approx 3{,}14`,
    };
  },

  formulas(p, task) {
    const law = `S=\\pi ${green('r')}\\cdot ${green('r')}=\\pi ${green('r')}^2`;
    if (task) return [law];
    return [law, `S\\approx ${purple(n(Math.PI * p.r * p.r, 1))}\\,\\text{см}^2`];
  },

  duration: () => 3,

  draw(view, p, t, task) {
    const { w, h } = view;
    const c = view.ctx;
    backdrop(view, '#0d1a24', '#05080d', '#8ce99a');
    frame(view);
    // чем больше радиус, тем крупнее круг; прямоугольник πr должен помещаться в ширину
    const R = Math.min((w - 70) / (Math.PI + 0.4), (h - 90) / 2.3) * (0.55 + p.r * 0.09);
    const half = Math.PI / p.slices;
    const share = clamp(t / 3, 0, 1);
    const s = share * share * (3 - 2 * share);
    const mid: P = [w / 2, (h - 16) / 2];
    const left = mid[0] - (p.slices * R * Math.sin(half)) / 2;
    for (let i = 0; i < p.slices; i++) {
      const even = i % 2 === 0;
      // в круге дольки идут по порядку, в строке смотрят по очереди вверх и вниз
      const from = -Math.PI / 2 + (i + 0.5) * 2 * half;
      const goal = even ? -Math.PI / 2 : Math.PI / 2;
      const turn = ((((goal - from) % TAU) + TAU + Math.PI) % TAU) - Math.PI;
      const angle = from + turn * s;
      const x = mid[0] + (left + (i + 0.5) * R * Math.sin(half) - mid[0]) * s;
      const y = mid[1] + (even ? R / 2 : -R / 2) * Math.cos(half) * s;
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y, R, angle - half, angle + half);
      c.closePath();
      c.fillStyle = tint(even ? '#ff8a7a' : '#7cc4ff', 0.55);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.75)';
      c.lineWidth = 1;
      c.stroke();
    }
    if (share >= 1) {
      const right = left + p.slices * R * Math.sin(half);
      line(view, left, mid[1] + R / 2 + 16, right, mid[1] + R / 2 + 16, YELLOW, 2);
      for (const x of [left, right]) line(view, x, mid[1] + R / 2 + 10, x, mid[1] + R / 2 + 22, YELLOW, 2);
      text(view, `≈ πr = ${ru(Math.PI * p.r, 1)} см`, mid[0], mid[1] + R / 2 + 34, YELLOW);
      line(view, left - 14, mid[1] - R / 2, left - 14, mid[1] + R / 2, GREEN, 2);
      text(view, 'r', left - 24, mid[1] + 4, GREEN);
    } else if (share === 0) {
      line(view, mid[0], mid[1], mid[0] + R, mid[1], GREEN, 2.5);
      text(view, `r = ${p.r} см`, mid[0] + R / 2, mid[1] - 8, '#ffffff');
    }
    hintLine(view, 'Нажми «Запустить»: дольки разъедутся');
    c.restore();
    caption(view, task ? `Долек: ${p.slices}, радиус ${p.r} см` : share >= 1 ? `Площадь ≈ πr · r = ${ru(Math.PI * p.r * p.r, 1)} см²` : `Долек: ${p.slices}`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: ${task.target} см².` }
      : { ok: false, message: `Не ${p.ans}. Умножь число π на радиус дважды.` };
  },
};

// ——— Вписанный угол ———

/** Где стоит точка P: угол на окружности (градусы) по её доле на верхней дуге. */
export const pointAt = (arc: number, pos: number) => -90 + arc / 2 + (360 - arc) * (0.04 + (pos / 100) * 0.92);

function circleLayout({ w, h }: View) {
  const R = Math.min(w * 0.38, (h - 100) / 2);
  const mid: P = [w / 2, (h - 16) / 2];
  const on = (deg: number): P => [mid[0] + R * Math.cos(rad(deg)), mid[1] - R * Math.sin(rad(deg))];
  return { R, mid, on };
}

export const inscribed: Scene = {
  drag: true,
  tap(view, p, x, y): Values | null {
    const { mid } = circleLayout(view);
    const deg = (Math.atan2(mid[1] - y, x - mid[0]) * 180) / Math.PI;
    const turned = (((deg - (-90 + p.arc / 2)) % 360) + 360) % 360;
    const share = turned / (360 - p.arc);
    // ниже хорды точка остаётся на ближнем конце дуги
    if (share > 1) return { pos: turned - (360 - p.arc) < p.arc / 2 ? 100 : 0 };
    return { pos: clamp(Math.round(((share - 0.04) / 0.92) * 100), 0, 100) };
  },
  section: 'Фигуры',
  nav: 'Вписанный угол',
  title: 'Угол, который не меняется',
  subtitle: 'Веди точку P по окружности: угол, под которым она видит хорду AB, остаётся прежним и равен половине центрального.',
  params: [
    { key: 'arc', label: 'Дуга AB', unit: '°', color: YELLOW, min: 40, max: 260, step: 10, value: 100 },
    { key: 'pos', label: 'Положение точки P', unit: '%', color: RED, min: 0, max: 100, step: 1, value: 50 },
    { key: 'ans', label: 'Твой ответ: угол APB', unit: '°', color: GREEN, min: 5, max: 180, step: 5, value: 5, taskOnly: true },
  ],
  legend: [[YELLOW, 'центральный угол'], [RED, 'вписанный угол'], [BLUE, 'окружность']],

  makeTask() {
    const arc = pick([60, 80, 100, 120, 140, 160, 200, 240]);
    return {
      text: `Центральный угол AOB равен ${arc}°. Чему равен вписанный угол APB, опирающийся на ту же дугу?`,
      fixed: { arc },
      hidden: ['pos'],
      target: arc / 2,
      hint: `\\angle ${red('APB')}=\\tfrac12\\angle ${yellow('AOB')}`,
    };
  },

  formulas(p, task) {
    const law = `\\angle ${red('APB')}=\\tfrac12\\angle ${yellow('AOB')}`;
    if (task) return [law];
    return [law, `${red(`${p.arc / 2}^\\circ`)}=\\tfrac12\\cdot ${yellow(`${p.arc}^\\circ`)}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    const c = view.ctx;
    backdrop(view, '#101a2e', '#060810', '#ffd97a');
    frame(view);
    const { R, mid, on } = circleLayout(view);
    const A = on(-90 - p.arc / 2);
    const B = on(-90 + p.arc / 2);
    // при запуске точка сама проходит всю дугу
    const pos = t > 0 && t < 6 ? 50 - 50 * Math.cos((t / 6) * TAU) : p.pos;
    const Pp = on(pointAt(p.arc, pos));
    ring(view, mid, R, BLUE, 2);
    c.strokeStyle = tint('#ffd97a', 0.9);
    c.lineWidth = 6;
    c.beginPath();
    c.arc(...mid, R, rad(90 - p.arc / 2), rad(90 + p.arc / 2));
    c.stroke();
    const sector = (at: P, from: P, to: P, r: number, color: string) => {
      const a = Math.atan2(from[1] - at[1], from[0] - at[0]);
      let turn = Math.atan2(to[1] - at[1], to[0] - at[0]) - a;
      turn = ((turn % TAU) + TAU) % TAU;
      c.fillStyle = tint(color, 0.35);
      c.beginPath();
      c.moveTo(...at);
      c.arc(...at, r, a, a + turn);
      c.closePath();
      c.fill();
      return a + turn / 2;
    };
    // центральный угол смотрит на дугу AB: у больших дуг он больше развёрнутого
    const centreMid = sector(mid, B, A, Math.min(28, R * 0.3), '#ffd97a');
    const tip = p.arc / 2;
    const [from, to] = ((Math.atan2(B[1] - Pp[1], B[0] - Pp[0]) - Math.atan2(A[1] - Pp[1], A[0] - Pp[0]) + TAU) % TAU) < Math.PI ? [A, B] : [B, A];
    const pointMid = sector(Pp, from, to, Math.min(34, R * 0.34), '#ff8a7a');
    stroke(view, [A, mid, B], YELLOW, 2);
    stroke(view, [A, Pp, B], RED, 2);
    stroke(view, [A, B], 'rgba(255,255,255,0.35)', 1.2, [5, 5]);
    for (const q of [A, B, mid]) dot(view, q, 4, '#ffffff');
    glow(view, Pp, 16, '#ff8a7a', 0.8);
    dot(view, Pp, 6, '#ffffff');
    const out = (q: P, k: number): P => [q[0] + ((q[0] - mid[0]) / R) * k, q[1] + ((q[1] - mid[1]) / R) * k + 4];
    text(view, 'A', ...out(A, 16), '#fff');
    text(view, 'B', ...out(B, 16), '#fff');
    text(view, 'P', ...out(Pp, 18), '#fff');
    text(view, 'O', mid[0] - 12, mid[1] - 6, '#fff');
    text(view, `${p.arc}°`, mid[0] + Math.cos(centreMid) * R * 0.45, mid[1] + Math.sin(centreMid) * R * 0.45 + 4, YELLOW);
    text(view, task ? '?' : `${tip}°`, Pp[0] + Math.cos(pointMid) * 50, Pp[1] + Math.sin(pointMid) * 50 + 4, RED);
    hintLine(view, 'Веди точку P по окружности');
    c.restore();
    caption(view, task ? `Дуга AB: ${p.arc}°` : `Угол APB = ${tip}°, где бы ни стояла точка P`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: ${task.target}°.` }
      : { ok: false, message: `Не ${p.ans}°. Вписанный угол вдвое меньше центрального.` };
  },
};

// ——— Прямая Эйлера ———

/** Замечательные точки треугольника: центроид M, центр описанной окружности O, ортоцентр H. */
export function centres([ax, ay]: P, [bx, by]: P, [cx, cy]: P) {
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  const sq = (x: number, y: number) => x * x + y * y;
  const O: P = [
    (sq(ax, ay) * (by - cy) + sq(bx, by) * (cy - ay) + sq(cx, cy) * (ay - by)) / d,
    (sq(ax, ay) * (cx - bx) + sq(bx, by) * (ax - cx) + sq(cx, cy) * (bx - ax)) / d,
  ];
  const M: P = [(ax + bx + cx) / 3, (ay + by + cy) / 3];
  const H: P = [3 * M[0] - 2 * O[0], 3 * M[1] - 2 * O[1]];
  return { M, O, H };
}

const corner = (p: Values): [P, P, P] => [[p.ax ?? 5, 3], [p.bx ?? 15, 3], [p.x, p.y]];
const flatArea = ([ax, ay]: P, [bx, by]: P, [cx, cy]: P) => Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
/** Косинус наибольшего угла: 0 — прямой, меньше нуля — тупой. */
export function sharpest(q: [P, P, P]) {
  return Math.min(...q.map((a, i) => {
    const [b, c] = [q[(i + 1) % 3], q[(i + 2) % 3]];
    const u: P = [b[0] - a[0], b[1] - a[1]];
    const v: P = [c[0] - a[0], c[1] - a[1]];
    return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
  }));
}

function boardLayout({ w, h }: View) {
  // снизу оставлено место под H тупоугольного треугольника
  const unit = Math.min((w - 30) / 20, (h - 80) / 17.5);
  const left = (w - 20 * unit) / 2;
  const bottom = h - 48 - 2.5 * unit;
  return { unit, to: ([x, y]: P): P => [left + x * unit, bottom - y * unit], from: (x: number, y: number): P => [(x - left) / unit, (bottom - y) / unit] };
}

const KINDS = ['прямоугольный', 'тупоугольный', 'остроугольный'];
const kindOf = (q: [P, P, P]) => (Math.abs(sharpest(q)) < 1e-9 ? 0 : sharpest(q) < 0 ? 1 : 2);

export const euler: Scene = {
  drag: true,
  tap(view, p, x, y, first): Values | null {
    const { to, from } = boardLayout(view);
    if (first !== false) {
      const hit = corner(p).map((q, i) => [Math.hypot(to(q)[0] - x, to(q)[1] - y), i]).sort((a, b) => a[0] - b[0])[0];
      // мимо вершин — ничего не держим
      return { grab: hit[0] < 30 ? hit[1] + 1 : 0 };
    }
    if (!p.grab) return null;
    const [gx, gy] = from(x, y);
    const next = { x: clamp(Math.round(gx), 4, 16), y: clamp(Math.round(gy), 7, 14) };
    if (p.grab === 3) return next;
    // основание тянется вдоль своей прямой
    return p.grab === 1 ? { ax: clamp(Math.round(gx), 3, 6) } : { bx: clamp(Math.round(gx), 14, 17) };
  },
  section: 'Фигуры',
  nav: 'Прямая Эйлера',
  title: 'Три точки всегда на одной прямой',
  subtitle: 'Пересечение медиан, центр описанной окружности и пересечение высот лежат на одной прямой в любом треугольнике. Тяни вершины.',
  params: [
    { key: 'x', label: 'Вершина C: по горизонтали', unit: '', color: YELLOW, min: 4, max: 16, step: 1, value: 8 },
    { key: 'y', label: 'Вершина C: по высоте', unit: '', color: YELLOW, min: 7, max: 14, step: 1, value: 12 },
  ],
  legend: [[GREEN, 'M — медианы'], [BLUE, 'O — центр описанной окружности'], [RED, 'H — высоты'], [YELLOW, 'прямая Эйлера']],

  makeTask() {
    const target = pick([0, 1, 2]);
    return {
      text: `Передвинь вершину C так, чтобы треугольник стал нужного вида: ${KINDS[target]}. Следи за точкой H.`,
      fixed: {},
      target,
      hint: `\\text{у прямоугольного } ${red('H')} \\text{ в вершине, у тупоугольного — снаружи}`,
    };
  },

  formulas(p, task) {
    const law = `${red('H')}${green('M')}=2\\cdot ${green('M')}${blue('O')}`;
    if (task) return [law];
    const { M, O, H } = centres(...corner(p));
    return [law, `${n(Math.hypot(H[0] - M[0], H[1] - M[1]), 2)}=2\\cdot ${n(Math.hypot(M[0] - O[0], M[1] - O[1]), 2)}`];
  },

  duration: () => 6,

  draw(view, p, _t, task) {
    const { w, h } = view;
    const c = view.ctx;
    backdrop(view, '#0f1b1a', '#05090a', '#8ce99a');
    frame(view);
    const { unit, to } = boardLayout(view);
    const q = corner(p);
    const [A, B, C] = q.map(to);
    for (let x = 0; x <= 20; x += 2) for (let y = 0; y <= 14; y += 2) dot(view, to([x, y]), 1, '#8ce99a', 0.25);
    fill(view, [A, B, C], 'rgba(255,255,255,0.06)');
    stroke(view, [A, B, C, A], '#f5f5f5', 2);
    if (flatArea(...q) > 0.5) {
      const found = centres(...q);
      const [M, O, H] = [to(found.M), to(found.O), to(found.H)];
      c.save();
      c.setLineDash([4, 6]);
      ring(view, O, Math.hypot(A[0] - O[0], A[1] - O[1]), 'rgba(124,196,255,0.5)', 1.2);
      c.restore();
      const sides: [P, P, P][] = [[A, B, C], [B, C, A], [C, A, B]];
      for (const [from, u, v] of sides) {
        // медиана, высота и серединный перпендикуляр к противоположной стороне
        const middle: P = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
        line(view, ...from, ...middle, 'rgba(140,233,154,0.45)', 1);
        const k = ((from[0] - u[0]) * (v[0] - u[0]) + (from[1] - u[1]) * (v[1] - u[1])) / ((v[0] - u[0]) ** 2 + (v[1] - u[1]) ** 2);
        const foot: P = [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k];
        line(view, ...from, ...H, 'rgba(255,138,122,0.45)', 1, [6, 4]);
        line(view, ...H, ...foot, 'rgba(255,138,122,0.45)', 1, [6, 4]);
        line(view, ...O, ...middle, 'rgba(124,196,255,0.5)', 1, [2, 4]);
      }
      const length = Math.hypot(H[0] - O[0], H[1] - O[1]);
      if (length > 6) {
        const [dx, dy] = [(H[0] - O[0]) / length, (H[1] - O[1]) / length];
        stroke(view, [[O[0] - dx * unit * 2.5, O[1] - dy * unit * 2.5], [H[0] + dx * unit * 2.5, H[1] + dy * unit * 2.5]], 'rgba(255,217,122,0.3)', 7);
        stroke(view, [[O[0] - dx * unit * 2.5, O[1] - dy * unit * 2.5], [H[0] + dx * unit * 2.5, H[1] + dy * unit * 2.5]], YELLOW, 2);
      }
      for (const [at, name, color, dx, dy] of [[M, 'M', GREEN, 0, -11], [O, 'O', BLUE, -12, 19], [H, 'H', RED, 12, 19]] as const) {
        dot(view, at, 6, color);
        ring(view, at, 6, '#08110f', 1.5);
        // когда точки слились, буквы всё равно читаются порознь
        text(view, name, clamp(at[0] + dx * (name !== 'M' && (at[0] - M[0]) * dx < 0 ? -1 : 1), 10, w - 10), clamp(at[1] + dy, 34, h - 34), color);
      }
    }
    for (const [at, name, dx, dy] of [[A, 'A', -13, 14], [B, 'B', 13, 14], [C, 'C', 0, -13]] as const) {
      dot(view, at, 7, '#ffffff');
      text(view, name, at[0] + dx, at[1] + dy, '#fff');
    }
    hintLine(view, 'Тяни вершины');
    c.restore();
    const kind = flatArea(...q) > 0.5 ? KINDS[kindOf(q)] : 'вершины на одной прямой';
    caption(view, task ? `C (${p.x}; ${p.y})` : `Треугольник ${kind}`);
  },

  judge(p, task) {
    const q = corner(p);
    const ok = flatArea(...q) > 0.5 && kindOf(q) === task.target;
    return ok
      ? { ok, message: `Верно: треугольник ${KINDS[task.target]}.` }
      : { ok, message: `Пока треугольник другого вида.` };
  },
};
