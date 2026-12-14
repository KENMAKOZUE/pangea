// Построения из «Начал» Евклида. t — это прогресс построения в секундах.
import { tr } from '../i18n.ts';
import { C } from '../colors.ts';
import { line, text, textFont, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';

type P = [number, number];

const A = C.force;
const B = C.mass;
const G = C.accel;
const paint = (color: string) => (s: string | number) => `\\textcolor{${color}}{${s}}`;
const ta = paint(A);
const tb = paint(B);
const tc = paint(G);

/** Доля шага, начавшегося в from и длящегося len секунд: от 0 до 1, с плавным разгоном. */
export const step = (t: number, from: number, len: number) => {
  const k = Math.min(1, Math.max(0, (t - from) / len));
  return k * k * (3 - 2 * k);
};
const mix = (p: P, q: P, k: number): P => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
const add = (p: P, q: P): P => [p[0] + q[0], p[1] + q[1]];
const turn = (p: P, around: P, angle: number): P => {
  const dx = p[0] - around[0];
  const dy = p[1] - around[1];
  return [around[0] + dx * Math.cos(angle) - dy * Math.sin(angle), around[1] + dx * Math.sin(angle) + dy * Math.cos(angle)];
};

/** Вписывает прямоугольник мировых координат (ось y вверх) в холст. */
export function camera(view: View, x0: number, x1: number, y0: number, y1: number) {
  const k = Math.min((view.w - 40) / (x1 - x0), (view.h - 90) / (y1 - y0));
  const to = ([x, y]: P): P => [view.w / 2 + (x - (x0 + x1) / 2) * k, view.h / 2 - 15 - (y - (y0 + y1) / 2) * k];
  return { to, k };
}

export function shape(view: View, points: P[], color: string, fill = 0, width = 2) {
  const c = view.ctx;
  c.save();
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = color;
  c.globalAlpha = fill;
  c.fill();
  c.globalAlpha = 1;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
  c.restore();
}

/** Дуга в мировых углах (против часовой стрелки), нарисованная на долю k. */
function arc(view: View, [x, y]: P, r: number, from: number, to: number, color: string, k = 1, sector = false) {
  if (k <= 0) return;
  const c = view.ctx;
  const end = from + (to - from) * k;
  c.save();
  c.beginPath();
  if (sector) c.moveTo(x, y);
  c.arc(x, y, r, -from, -end, true);
  if (sector) {
    c.closePath();
    c.globalAlpha = 0.45;
    c.fillStyle = color;
    c.fill();
    c.globalAlpha = 1;
  }
  c.strokeStyle = color;
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
}

function segment(view: View, p: P, q: P, color: string, k = 1, width = 2) {
  if (k <= 0) return;
  const end = mix(p, q, k);
  line(view, p[0], p[1], end[0], end[1], color, width);
}

/** Подпись под чертежом; на узком экране переносится на вторую строку. */
export const caption = (view: View, s: string) => {
  // переводим до переноса: по частям фразу в словаре не найти
  const words = tr(s).split(' ');
  view.ctx.font = textFont();
  const fits = (line: string) => view.ctx.measureText(line).width <= view.w - 16;
  const rows: string[] = [];
  for (let from = 0; from < words.length;) {
    let till = words.length;
    while (till > from + 1 && !fits(words.slice(from, till).join(' '))) till--;
    rows.push(words.slice(from, till).join(' '));
    from = till;
  }
  rows.forEach((row, i) => text(view, row, view.w / 2, view.h - (rows.length === 1 ? 14 : 6 + (rows.length - 1 - i) * 16), C.white));
};

export const equilateral: Scene = {
  section: 'Евклид',
  nav: 'I.1 · Треугольник',
  title: 'Начала I.1: равносторонний треугольник',
  subtitle: 'На данном отрезке построить равносторонний треугольник, имея только циркуль и линейку.',
  params: [{ key: 'a', label: 'Отрезок a', unit: '', color: A, min: 2, max: 8, step: 0.5, value: 5 }],
  legend: [[A, 'отрезок a'], [B, 'окружности радиуса a'], [G, 'новые стороны']],

  makeTask() {
    const perimeter = pick([9, 12, 15, 18, 21]);
    return {
      text: `Построй равносторонний треугольник с периметром ${perimeter}. Подбери отрезок.`,
      fixed: {},
      target: perimeter,
      hint: `P=3\\,${ta('a')}`,
    };
  },

  formulas(p, task) {
    if (task) return [`P=${ta('a')}+${tb('b')}+${tc('c')}=${task.target}`, `${ta('a')}=${tb('b')}=${tc('c')}`];
    return [
      `AC=AB=${ta(n(p.a))},\\quad BC=BA=${ta(n(p.a))}`,
      `S=\\dfrac{\\sqrt3}{4}\\,${ta('a')}^2=${n((Math.sqrt(3) / 4) * p.a * p.a, 2)}`,
    ];
  },

  duration: () => 7,

  draw(view, p, t) {
    const { to, k } = camera(view, -8, 16, -8.4, 8.4);
    const shift = 4 - p.a / 2;
    const pa: P = [shift, 0];
    const pb: P = [shift + p.a, 0];
    const top: P = [shift + p.a / 2, (p.a * Math.sqrt(3)) / 2];
    const [sa, sb, sc] = [to(pa), to(pb), to(top)];

    arc(view, sa, p.a * k, 0, Math.PI * 2, B, step(t, 0.3, 2));
    arc(view, sb, p.a * k, Math.PI, Math.PI * 3, B, step(t, 2.3, 2));
    if (t > 6) shape(view, [sa, sb, sc], G, 0.15);
    segment(view, sa, sc, G, step(t, 4.8, 0.8));
    segment(view, sb, sc, G, step(t, 5.4, 0.8));
    segment(view, sa, sb, A, 1, 3);
    text(view, 'A', sa[0] - 10, sa[1] + 16, C.white);
    text(view, 'B', sb[0] + 10, sb[1] + 16, C.white);
    if (t > 4.5) {
      view.ctx.fillStyle = C.white;
      view.ctx.beginPath();
      view.ctx.arc(sc[0], sc[1], 4, 0, Math.PI * 2);
      view.ctx.fill();
      text(view, 'C', sc[0], sc[1] - 12, C.white);
    }
    caption(view, t < 0.3 ? 'Дан отрезок AB' : t < 2.3 ? 'Окружность с центром A и радиусом AB'
      : t < 4.5 ? 'Окружность с центром B и радиусом BA' : t < 6 ? 'Точка пересечения C' : 'Все три стороны равны радиусу');
  },

  judge(p, task) {
    const got = 3 * p.a;
    return got === task.target
      ? { ok: true, message: `Верно: периметр ${ru(got)}.` }
      : { ok: false, message: `Периметр получился ${ru(got)}, а нужен ${task.target}.` };
  },
};

export const angleSum: Scene = {
  section: 'Евклид',
  nav: 'I.32 · Сумма углов',
  title: 'Начала I.32: сумма углов треугольника',
  subtitle: 'Три угла любого треугольника вместе равны двум прямым. Углы у основания переезжают к вершине и складываются в прямую.',
  params: [
    { key: 'alpha', label: 'Угол α', unit: '°', color: A, min: 20, max: 80, step: 1, value: 50 },
    { key: 'beta', label: 'Угол β', unit: '°', color: B, min: 20, max: 80, step: 1, value: 65 },
  ],
  legend: [[A, 'угол α'], [B, 'угол β'], [G, 'угол γ']],

  makeTask() {
    const alpha = pick([55, 60, 65, 70]);
    const gamma = pick([45, 55, 60, 70]);
    return {
      text: `Угол α равен ${alpha}°. Подбери β так, чтобы угол при вершине γ стал ${gamma}°.`,
      fixed: { alpha },
      target: gamma,
      hint: `${tb('\\beta')}=180^\\circ-${ta('\\alpha')}-${tc('\\gamma')}`,
    };
  },

  formulas(p, task) {
    const sum = `${ta('\\alpha')}+${tb('\\beta')}+${tc('\\gamma')}=180^\\circ`;
    if (task) return [sum, `${ta(p.alpha)}+${tb('?')}+${tc(task.target)}=180`];
    return [sum, `${ta(p.alpha)}+${tb(p.beta)}+${tc(180 - p.alpha - p.beta)}=180`];
  },

  duration: () => 6,

  draw(view, p, t) {
    const al = (p.alpha * Math.PI) / 180;
    const be = (p.beta * Math.PI) / 180;
    const cx = (10 * Math.tan(be)) / (Math.tan(al) + Math.tan(be));
    const pa: P = [0, 0];
    const pb: P = [10, 0];
    const pc: P = [cx, cx * Math.tan(al)];
    const { to } = camera(view, -2, 12, -1, Math.max(7, pc[1] + 1.5));
    const [sa, sb, sc] = [to(pa), to(pb), to(pc)];
    const r = 34;

    shape(view, [sa, sb, sc], C.white);
    // прямая через C параллельно основанию
    const parallel = step(t, 0.3, 1.2);
    segment(view, sc, to([cx - 6, pc[1]]), C.dim, parallel);
    segment(view, sc, to([cx + 6, pc[1]]), C.dim, parallel);

    arc(view, sa, r, 0, al, A, 1, true);
    arc(view, sb, r, Math.PI - be, Math.PI, B, 1, true);
    arc(view, sc, r, Math.PI + al, Math.PI * 2 - be, G, 1, true);

    // копия угла поворачивается на 180° вокруг середины боковой стороны и оказывается у вершины
    const ka = step(t, 1.8, 1.8);
    const kb = step(t, 3.8, 1.8);
    if (ka > 0) arc(view, to(turn(pa, mix(pa, pc, 0.5), Math.PI * ka)), r, Math.PI * ka, al + Math.PI * ka, A, 1, true);
    if (kb > 0) {
      const at = to(turn(pb, mix(pb, pc, 0.5), -Math.PI * kb));
      arc(view, at, r, Math.PI - be - Math.PI * kb, Math.PI - Math.PI * kb, B, 1, true);
    }

    text(view, `α = ${p.alpha}°`, sa[0], sa[1] + 18, A);
    text(view, `β = ${p.beta}°`, sb[0], sb[1] + 18, B);
    text(view, `γ`, sc[0], sc[1] + r + 16, G);
    caption(view, t < 0.3 ? 'Треугольник с углами α, β, γ' : t < 1.8 ? 'Через вершину проводим параллель основанию'
      : t < 3.8 ? 'Накрест лежащий угол равен α' : t < 5.6 ? 'И такой же переезд для β' : 'α + γ + β = развёрнутый угол, 180°');
  },

  judge(p, task) {
    const gamma = 180 - p.alpha - p.beta;
    return gamma === task.target
      ? { ok: true, message: `Верно: γ = ${gamma}°.` }
      : { ok: false, message: `Получилось γ = ${gamma}°, а нужно ${task.target}°.` };
  },
};

/** Квадрат на катете → параллелограмм → поворот на 90° → прямоугольник под гипотенузой. */
export function flowSquare(a: number, b: number, leg: 'a' | 'b', t: number): P[] {
  const c = Math.hypot(a, b);
  const pa: P = [0, 0];
  const pb: P = [c, 0];
  const pc: P = [(b * b) / c, (a * b) / c];
  const [corner, other, out, spin, from]: [P, P, P, number, number] = leg === 'b'
    ? [pa, pb, outward(a, b).b, -Math.PI / 2, 0.3]
    : [pb, pa, outward(a, b).a, Math.PI / 2, 4.6];
  const shear = step(t, from, 1.3);
  const rotate = step(t, from + 1.5, 1.3);
  const land = step(t, from + 3, 1.3);
  const slid = mix(pc, other, shear);
  const points: P[] = [corner, slid, add(slid, out), add(corner, out)];
  if (rotate === 0) return points;
  const turned = points.map((q) => turn(q, corner, spin * rotate));
  if (land === 0) return turned;
  // после поворота сторона катета съезжает вдоль высоты из C
  const edge = mix(pc, [pc[0], 0], land);
  return [corner, add(corner, [0, -c]), [edge[0], edge[1] - c], edge];
}

/** Стороны квадратов, направленные наружу от катетов (длина равна катету). */
export function outward(a: number, b: number): { a: P; b: P } {
  const c = Math.hypot(a, b);
  return { a: [(a * b) / c, (a * a) / c], b: [(-a * b) / c, (b * b) / c] };
}

export const pythagoras: Scene = {
  section: 'Евклид',
  nav: 'I.47 · Пифагор',
  title: 'Начала I.47: теорема Пифагора',
  subtitle: 'Квадраты на катетах перетекают в квадрат на гипотенузе. Сдвиг и поворот не меняют площадь.',
  params: [
    { key: 'a', label: 'Катет a', unit: '', color: A, min: 2, max: 8, step: 0.5, value: 4 },
    { key: 'b', label: 'Катет b', unit: '', color: B, min: 2, max: 8, step: 0.5, value: 5 },
  ],
  legend: [[A, 'катет a и его квадрат'], [B, 'катет b и его квадрат'], [G, 'гипотенуза c']],

  makeTask() {
    const [a, b, c] = pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10]]);
    return {
      text: `Катет a = ${a}. Подбери катет b так, чтобы гипотенуза стала ровно ${c}.`,
      fixed: { a },
      target: c,
      hint: `${tb('b')}=\\sqrt{${tc('c')}^2-${ta('a')}^2}`,
    };
  },

  formulas(p, task) {
    const law = `${ta('a')}^2+${tb('b')}^2=${tc('c')}^2`;
    if (task) return [law, `${ta(n(p.a))}^2+${tb('?')}^2=${tc(task.target)}^2`];
    return [
      law,
      `${ta(n(p.a * p.a, 2))}+${tb(n(p.b * p.b, 2))}=${tc(n(p.a * p.a + p.b * p.b, 2))}`,
      `${tc('c')}=${tc(n(Math.hypot(p.a, p.b), 2))}`,
    ];
  },

  duration: () => 9,

  draw(view, p, t) {
    const { a, b } = p;
    const c = Math.hypot(a, b);
    const pa: P = [0, 0];
    const pb: P = [c, 0];
    const pc: P = [(b * b) / c, (a * b) / c];
    const down: P = [0, -c];
    const { a: na, b: nb } = outward(a, b);
    const squareB: P[] = [pa, pc, add(pc, nb), nb];
    const squareA: P[] = [pb, pc, add(pc, na), add(pb, na)];

    const xs = [...squareA, ...squareB].map((q) => q[0]);
    const ys = [...squareA, ...squareB].map((q) => q[1]);
    const { to } = camera(view, Math.min(0, ...xs), Math.max(c, ...xs), -c, Math.max(...ys));
    const draw = (points: P[], color: string, fill: number) => shape(view, points.map(to), color, fill);

    draw([pa, pb, add(pb, down), down], G, 0);
    draw(squareB, B, 0);
    draw(squareA, A, 0);
    draw(flowSquare(a, b, 'b', t), B, 0.3);
    draw(flowSquare(a, b, 'a', t), A, 0.3);
    draw([pa, pb, pc], C.white, 0);
    segment(view, to(pc), to([pc[0], -c]), C.dim, step(t, 0, 0.3), 1);

    const label = (q: P, s: string, color: string) => text(view, s, ...to(q), color);
    label(mix(pa, add(pc, nb), 0.5), 'b²', B);
    label(mix(pb, add(pc, na), 0.5), 'a²', A);
    label([c / 2, -c - c * 0.08], `c = ${ru(c, 2)}`, G);
    caption(view, t < 0.3 ? 'Квадраты на катетах' : t < 1.8 ? 'Сдвиг: основание и высота те же' : t < 3.3 ? 'Поворот на 90°'
      : t < 4.6 ? 'Ещё сдвиг: b² лёг в квадрат на c' : t < 8.9 ? 'То же самое с a²' : 'a² + b² = c²');
  },

  judge(p, task) {
    const c = Math.hypot(p.a, p.b);
    return Math.abs(c - task.target) < 1e-6
      ? { ok: true, message: `Верно: c = ${ru(c)}.` }
      : { ok: false, message: `Гипотенуза вышла ${ru(c, 2)}, а нужна ${task.target}.` };
  },
};
