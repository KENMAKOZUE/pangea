// Наземные машины Леонардо: мост, катапульта, шестерни, тележка, одометр.
import { line, text } from '../draw.ts';
import { G } from '../physics.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, dot, green, rad, red, vector, yellow, type P } from '../scenes/common.ts';
import { caption, step } from '../scenes/euclid.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import type { View } from '../draw.ts';
import { INK, INK_DIM, IRON, OAK, STONE, WOOD, beam, circlePoints, endGrain, gear, hatch, ink, person, rope, shadow, sheet, solid, wheel } from './sketch.ts';

/** Мост как дуга из n хорд длиной L/2 с поворотом θ в каждом стыке. */
export function bridgeSize(L: number, segments: number, theta: number) {
  const chord = L / 2;
  const R = chord / (2 * Math.sin(rad(theta) / 2));
  const half = (segments * rad(theta)) / 2;
  return { chord, R, half, span: 2 * R * Math.sin(half), rise: R * (1 - Math.cos(half)) };
}

const PINE = 500; // плотность сосны, кг/м³
const STRENGTH = 40e6; // прочность сосны на изгиб, Па

/** Узлы арки в метрах: x от левой опоры, y вверх. */
function bridgeNodes(L: number, segments: number, theta: number): P[] {
  const { R, half } = bridgeSize(L, segments, theta);
  return Array.from({ length: segments + 1 }, (_, k): P => {
    const a = -half + k * rad(theta);
    return [R * (Math.sin(a) + Math.sin(half)), R * (Math.cos(a) - Math.cos(half))];
  });
}

/** Силы в мосте как в трёхшарнирной арке: опоры и замок посередине. at — где стоит груз (0…1 пролёта). */
export function bridgeForces(L: number, segments: number, theta: number, d: number, load: number, at = 0.5) {
  const { span, rise, chord } = bridgeSize(L, segments, theta);
  const dia = d / 100;
  // два ряда продольных брёвен и поперечины шириной 1,5 м
  const timber = (2 * (segments - 1) * L + (segments + 1) * 1.5) * ((Math.PI * dia * dia) / 4) * PINE;
  const W = timber * G;
  const P0 = load * G;
  const a = at * span;
  const left = W / 2 + (P0 * (span - a)) / span;
  const right = W / 2 + (P0 * a) / span;
  // момент всех сил слева от середины
  let moment = (left * span) / 2 - (a < span / 2 ? P0 * (span / 2 - a) : 0);
  const nodes = bridgeNodes(L, segments, theta);
  for (let k = 0; k < segments; k++) {
    for (let i = 0; i < 20; i++) {
      const x = nodes[k][0] + (nodes[k + 1][0] - nodes[k][0]) * ((i + 0.5) / 20);
      if (x < span / 2) moment -= (W / segments / 20) * (span / 2 - x);
    }
  }
  const H = moment / rise;
  // изгиб бревна под ногами: половина веса груза на один ряд, посередине пролёта chord
  const bend = (32 * ((P0 / 2) * chord)) / 4 / (Math.PI * dia ** 3);
  return { W, timber, H, left, right, friction: H / Math.min(left, right), safety: bend ? STRENGTH / bend : Infinity };
}

/** Почему мост рушится: берега разъезжаются, бревно ломается или ничего (null). */
export function bridgeFails(p: Record<string, number>, load: number) {
  const f = bridgeForces(p.L, p.n, p.theta, p.d, load);
  return f.friction > p.mu ? 'slide' : f.safety < 1 ? 'break' : null;
}

export const bridge: Scene = {
  section: 'Леонардо',
  nav: 'Мост без гвоздей',
  title: 'Самонесущий мост',
  subtitle: 'Брёвна держат друг друга: ни гвоздей, ни верёвок. Чем сильнее давят сверху, тем крепче замок.',
  params: [
    { key: 'L', label: 'Длина бревна', unit: 'м', color: RED, min: 1, max: 6, step: 0.5, value: 3 },
    { key: 'n', label: 'Число звеньев', unit: '', color: BLUE, min: 4, max: 12, step: 1, value: 8 },
    { key: 'theta', label: 'Изгиб в стыке θ', unit: '°', color: GREEN, min: 6, max: 14, step: 1, value: 11 },
    { key: 'd', label: 'Толщина бревна', unit: 'см', color: PURPLE, min: 8, max: 25, step: 1, value: 15 },
    { key: 'load', label: 'Груз на мосту', unit: 'кг', color: BLUE, min: 0, max: 2000, step: 20, value: 80 },
    { key: 'mu', label: 'Сцепление с берегом μ (упоры — выше)', unit: '', color: YELLOW, min: 0.1, max: 3, step: 0.05, value: 1.5 },
  ],
  legend: [[BLUE, 'вес груза'], [GREEN, 'сила берега на мост'], [YELLOW, 'распор H и пролёт']],

  makeTask() {
    const [L, theta] = pick([[3, 10], [4, 9], [5, 8], [2, 12]]);
    const answer = pick([6, 7, 8, 9, 10]);
    const river = Math.floor((bridgeSize(L, answer, theta).span - 0.15) * 10) / 10;
    return {
      text: `Река шириной ${ru(river)} м. Какое наименьшее число звеньев перекроет её?`,
      fixed: { L, theta, d: 15, load: 80, mu: 10 },
      hidden: ['d', 'load', 'mu'],
      target: answer,
      hint: `S=2R\\sin\\dfrac{${blue('n')}\\,${green('\\theta')}}{2},\\quad R=\\dfrac{${red('L')}/2}{2\\sin(${green('\\theta')}/2)}`,
    };
  },

  formulas(p, task) {
    const { span, rise } = bridgeSize(p.L, p.n, p.theta);
    const law = `S=2R\\sin\\dfrac{${blue('n')}\\,${green('\\theta')}}{2}`;
    if (task) return [law, `R=\\dfrac{${red('L')}/2}{2\\sin(${green('\\theta')}/2)}`];
    const f = bridgeForces(p.L, p.n, p.theta, p.d, p.load);
    return [
      `S=${yellow(n(span, 2))}\\,\\text{м},\\quad f=${n(rise, 2)}\\,\\text{м}`,
      `\\text{распор } ${yellow('H')}=\\dfrac{M_{\\text{середины}}}{f}=${yellow(n(f.H / 1000, 2))}\\,\\text{кН}`,
      `\\text{нужное трение }\\dfrac{H}{V}=${n(f.friction, 2)}\\;${f.friction > p.mu ? '>' : '\\le'}\\;\\mu=${n(p.mu, 2)}`,
      f.safety === Infinity ? `\\text{брёвна весят }${n(f.timber, 0)}\\,\\text{кг}` : `\\text{запас на излом}\\approx${n(Math.min(f.safety, 999), f.safety < 10 ? 1 : 0)}\\times`,
    ];
  },

  duration: () => 7,

  draw(view, p, t, task) {
    const { w, h } = view;
    sheet(view, 'ponte');
    const { span, rise } = bridgeSize(p.L, p.n, p.theta);
    const river = task ? Math.floor((bridgeSize(p.L, task.target, p.theta).span - 0.15) * 10) / 10 : 0;
    const unit = Math.min((w - 150) / Math.max(span, river, 1), (h * 0.42) / Math.max(rise, 0.5));
    const base = h * 0.64;
    const still = bridgeNodes(p.L, p.n, p.theta).map(([x, y]): P => [w / 2 + (x - span / 2) * unit, base - y * unit]);
    // когда и почему всё рухнет
    const emptyFail = bridgeFails(p, 0);
    const fail = emptyFail ?? bridgeFails(p, p.load);
    const failAt = emptyFail ? 3.7 : fail ? 6 : Infinity;
    const q = Math.max(0, t - failAt);
    const water = h - 60;
    const nodes = still.map(([x, y], k): P => {
      if (!q) return [x, y];
      const middle = 1 - Math.abs(k / p.n - 0.5) * 2; // 0 у берегов, 1 в середине
      const out = fail === 'slide' ? Math.sign(k - p.n / 2) * 26 * Math.min(1, q * 1.6) * (1 - middle) : 0;
      const weight = fail === 'slide' ? 0.35 + middle : middle * middle * 1.4;
      return [x + out, Math.min(water + (k % 3) * 6, y + 170 * q * q * weight)];
    });
    const gapHalf = ((river || span) / 2) * unit;

    // вода
    solid(view, [[w / 2 - gapHalf, base + 22], [w / 2 + gapHalf, base + 22], [w / 2 + gapHalf - 14, h - 40], [w / 2 - gapHalf + 14, h - 40]],
      ['#2c5a78', '#0a1822'], [0, base + 22], [0, h - 40], '#16384c', 0);
    for (let k = 0; k < 5; k++) {
      const y = base + 28 + k * 11;
      ink(view, Array.from({ length: 33 }, (_, i): P => [w / 2 - gapHalf * 0.86 + (i / 32) * gapHalf * 1.72, y + Math.sin(i * 1.1 + t * 3 + k * 2) * 1.8]), 'rgba(150,200,235,0.45)', 1);
    }
    // каменные берега
    for (const side of [-1, 1]) {
      const x = w / 2 + side * gapHalf;
      const bank: P[] = [[x, base + 4], [x + side * w, base + 4], [x + side * w, h - 40], [x - side * 16, h - 40]];
      solid(view, bank, STONE, [x, base], [x + side * 60, h - 40], '#1d1a16');
      hatch(view, bank, 9, '#000', 0.25);
      for (let row = 0; row < 3; row++) {
        const y = base + 18 + row * 18;
        ink(view, [[x - side * row * 4, y], [x + side * 90, y]], '#2a251f', 1);
        for (let k = 0; k < 4; k++) ink(view, [[x + side * (k * 26 + (row % 2) * 13 + 8), y], [x + side * (k * 26 + (row % 2) * 13 + 8), y + 18]], '#2a251f', 1);
      }
    }

    const thick = Math.max(5, Math.min(16, (p.d / 100) * unit * 1.6));
    const beams = p.n - 1; // каждое бревно лежит на двух соседних звеньях
    const built = t === 0 ? beams : Math.min(beams, Math.floor((t / 3.5) * beams + 1e-9));
    for (let k = 0; k < beams; k++) {
      const a = nodes[k];
      const b = nodes[k + 2];
      const lift = (k % 2 ? -1 : 1) * thick * 0.5;
      // на изломе средние брёвна разламываются пополам
      const snaps = q > 0 && fail === 'break' && Math.abs(k + 1 - p.n / 2) <= 1;
      if (snaps) {
        const mid: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 40 * Math.min(1, q)];
        beam(view, [a[0], a[1] + lift], [mid[0] - 7, mid[1]], thick, WOOD);
        beam(view, [mid[0] + 7, mid[1] + 6], [b[0], b[1] + lift], thick, OAK);
      } else if (k < built) beam(view, [a[0], a[1] + lift], [b[0], b[1] + lift], thick, k % 2 ? OAK : WOOD);
      else ink(view, [[a[0], a[1] + lift], [b[0], b[1] + lift]], INK_DIM, 0.8);
    }
    for (let k = 0; k <= p.n; k++) if (t === 0 || k <= built + 1) endGrain(view, nodes[k], thick * 0.55);

    // груз идёт от левого берега к середине — там ему труднее всего
    const walk = t === 0 ? 1 : step(t, 4, 3);
    const at = walk / 2;
    const x = still[0][0] + at * span * unit;
    const i = Math.max(0, nodes.findIndex((q, k) => k > 0 && q[0] >= x) - 1);
    const y = nodes[i][1] + ((nodes[i + 1][1] - nodes[i][1]) * (x - nodes[i][0])) / (nodes[i + 1][0] - nodes[i][0]) - thick;
    const loaded = p.load > 0 && (t === 0 || t > 4) && !emptyFail;
    if (loaded) {
      const tall = Math.min(70, Math.max(34, 1.7 * unit));
      person(view, x, Math.min(water + 14, y + 190 * q * q), tall, t * 9);
      if (!q) {
        vector(view, [x + tall * 0.36, y - tall * 0.5], [x + tall * 0.36, y - tall * 0.5 + 30], BLUE, '');
        text(view, `${p.load} кг`, x, y - tall - 8, BLUE);
      }
    }
    // силы берегов
    const f = bridgeForces(p.L, p.n, p.theta, p.d, loaded ? p.load : 0, at);
    if (!q && (t === 0 || t >= 3.5)) {
      for (const [foot, V, side] of [[nodes[0], f.left, -1], [nodes[p.n], f.right, 1]] as const) {
        const scale = 46 / Math.max(f.left, f.right, Math.abs(f.H));
        const from: P = [foot[0] + side * f.H * scale, foot[1] + V * scale];
        vector(view, from, foot, GREEN);
        line(view, from[0], from[1], foot[0], from[1], YELLOW, 2, [4, 3]);
        const label = `${ru(Math.hypot(V, f.H) / 1000, 2)} кН`;
        text(view, label, Math.min(w - 40, Math.max(40, from[0])), from[1] + 15, GREEN);
      }
    }
    // брызги там, где брёвна достигли воды
    if (q > 0.45) {
      for (let k = 0; k < 14; k++) {
        const sx = w / 2 + (k - 6.5) * gapHalf * 0.12;
        const jump = Math.max(0, Math.sin((q - 0.45) * 4 + k)) * 16;
        ink(view, [[sx, water + 8], [sx + (k % 2 ? 4 : -4), water - jump]], 'rgba(190,225,250,0.8)', 1.6);
      }
    }
    // пролёт
    const ly = h - 48;
    line(view, nodes[0][0], ly, nodes[p.n][0], ly, YELLOW, 1.5);
    for (const q of [nodes[0], nodes[p.n]]) line(view, q[0], ly - 5, q[0], ly + 5, YELLOW, 1.5);
    text(view, `пролёт ${ru(span, 2)} м`, w / 2, ly - 7, YELLOW);
    const reaches = !task || span >= river;
    caption(view, t > 0 && t < 3.5 ? `Уложено брёвен: ${built} из ${beams}` : q ? (fail === 'slide' ? 'Рухнул: концы разъехались, сцепления не хватило' : 'Рухнул: брёвна сломались под грузом') : !reaches ? 'До другого берега не достаёт' : fail ? (fail === 'slide' ? 'С таким берегом не устоит: запусти' : 'Груз слишком тяжёлый: запусти') : 'Мост держит');
  },

  judge(p, task) {
    return p.n === task.target
      ? { ok: true, message: `Верно: ${task.target} звеньев — самый экономный мост.` }
      : { ok: false, message: p.n < task.target ? 'Мост не достаёт до берега.' : 'Достаёт, но можно обойтись меньшим числом.' };
  },
};

const K = 600; // жёсткость скрученного жгута, Н·м/рад
const EFF = 0.5; // доля энергии, доходящая до камня

export function shot(alpha: number, m: number, angle: number) {
  const energy = 0.5 * K * rad(alpha) ** 2;
  const v = Math.sqrt((2 * EFF * energy) / m);
  return { energy, v, range: (v * v * Math.sin(2 * rad(angle))) / G, flight: (2 * v * Math.sin(rad(angle))) / G };
}

const ARM = 62;
const PIVOT = 58;

/** Где на экране чаша рычага и камень. Камень покидает чашу ровно в точке выстрела. */
/** Напряжение в рычаге толщиной d см от момента скрученного жгута, Па. */
export const armStress = (alpha: number, d: number) => (32 * K * rad(alpha)) / (Math.PI * (d / 100) ** 3);
export const armBreaks = (alpha: number, d = 10) => armStress(alpha, d) > STRENGTH;

export function catapultStage(view: View, p: { alpha: number; m: number; angle: number; d?: number }, t: number, target = 0) {
  const { w, h } = view;
  const s = shot(p.alpha, p.m, p.angle);
  // угол рычага: при выстреле он смотрит на 90°+φ, поэтому камень уходит под углом φ
  const release = rad(90 + p.angle);
  const sweep = rad((p.alpha / 120) * (210 - 90 - p.angle));
  const press = Math.min(1, t / 0.6) ** 2; // разгон: быстрее всего в момент выстрела
  const angle = release + sweep * (1 - press);
  const pivotX = 120;
  const floor = h - 46;
  const pivot: P = [pivotX, floor - PIVOT];
  const tipAt = (a: number): P => [pivot[0] + ARM * Math.cos(a), pivot[1] - ARM * Math.sin(a)];
  const muzzle = tipAt(release);
  const field = muzzle[1]; // поле на уровне точки выстрела: катапульта стоит в углублении
  const top = (s.v * Math.sin(rad(p.angle))) ** 2 / (2 * G);
  const unit = Math.min((w - muzzle[0] - 30) / Math.max(target, s.range, 40), (field - 62) / Math.max(top, 1));
  const u = Math.min(Math.max(0, t - 0.6), s.flight);
  const flightAt = (time: number): P => [muzzle[0] + s.v * Math.cos(rad(p.angle)) * time * unit, field - (s.v * Math.sin(rad(p.angle)) * time - (G * time * time) / 2) * unit];
  const tip = tipAt(angle);
  return { s, angle, pivot, tip, muzzle, field, floor, unit, u, flightAt, stone: t < 0.6 ? tip : flightAt(u) };
}

export const catapult: Scene = {
  section: 'Леонардо',
  nav: 'Катапульта',
  title: 'Катапульта',
  subtitle: 'Скрученный жгут копит энергию и отдаёт её камню: дальше — бросок под углом.',
  params: [
    { key: 'alpha', label: 'Взвод рычага α', unit: '°', color: RED, min: 30, max: 120, step: 1, value: 90 },
    { key: 'm', label: 'Масса камня', unit: 'кг', color: BLUE, min: 1, max: 10, step: 0.5, value: 2 },
    { key: 'angle', label: 'Угол вылета', unit: '°', color: GREEN, min: 15, max: 75, step: 1, value: 45 },
    { key: 'd', label: 'Толщина рычага', unit: 'см', color: PURPLE, min: 5, max: 16, step: 1, value: 10 },
  ],
  legend: [[RED, 'взвод'], [BLUE, 'камень'], [GREEN, 'угол'], [YELLOW, 'скорость']],

  makeTask() {
    const m = pick([1.5, 2, 3, 4]);
    const target = Math.round(shot(pick([60, 70, 80, 90, 100, 110]), m, 45).range);
    return {
      text: `Мишень в ${target} м. Камень ${ru(m)} кг, угол 45°. Насколько взвести рычаг?`,
      fixed: { m, angle: 45, d: 10 },
      hidden: ['d'],
      target,
      hint: `L=\\dfrac{\\eta\\,k\\,${red('\\alpha')}^2\\sin 2${green('\\varphi')}}{${blue('m')}g},\\quad \\alpha\\text{ в радианах}`,
    };
  },

  formulas(p, task) {
    const energy = `E=\\tfrac12 k\\,${red('\\alpha')}^2`;
    const speed = `\\tfrac12 ${blue('m')}${yellow('v')}^2=\\eta E`;
    const range = `L=\\dfrac{${yellow('v')}^2\\sin 2${green('\\varphi')}}{g}`;
    if (task) return [energy, speed, range];
    const s = shot(p.alpha, p.m, p.angle);
    if (armBreaks(p.alpha, p.d)) return [`${energy}=${n(s.energy, 0)}\\,\\text{Дж}`, `\\sigma=${n(armStress(p.alpha, p.d) / 1e6, 0)}\\,\\text{МПа}>40:\\ \\text{рычаг ломается}`];
    return [`${energy}=${n(s.energy, 0)}\\,\\text{Дж}`, `${yellow('v')}=${n(s.v)}\\,\\text{м/с}`, `${range}=${n(s.range)}\\,\\text{м}`];
  },

  duration: (p) => (armBreaks(p.alpha, p.d) ? 2 : 0.6 + shot(p.alpha, p.m, p.angle).flight),

  draw(view, p, t, task) {
    const { w } = view;
    sheet(view, 'catapulta');
    const broken = armBreaks(p.alpha, p.d) && t >= 0.3;
    const { s, angle, pivot, tip, muzzle, field, floor, unit, u, flightAt, stone } = catapultStage(view, p as { alpha: number; m: number; angle: number }, t, task?.target);
    const edge = pivot[0] + 96; // где кончается углубление
    const ground: P[] = [[edge, field], [w - 14, field], [w - 14, floor + 8], [edge - 30, floor + 8]];
    solid(view, ground, ['#4d3b25', '#140f09'], [edge, field], [edge, floor + 8], '#241a0e', 0);
    hatch(view, ground, 9, INK, 0.12);
    ink(view, [[edge - 30, floor], [edge, field], [w - 14, field]], INK_DIM, 1.6);
    ink(view, [[14, floor], [edge - 30, floor]], INK_DIM, 1.6);
    line(view, muzzle[0], field, edge, field, INK_DIM, 1, [3, 4]);
    for (let m = 0; muzzle[0] + m * unit <= w - 16; m += 10) {
      const x = muzzle[0] + m * unit;
      line(view, x, field, x, field + 6, INK);
      if (m % 20 === 0) text(view, `${m} м`, x, field + 20);
    }
    if (task) {
      const tx = muzzle[0] + task.target * unit;
      beam(view, [tx, field], [tx, field - 30], 5);
      for (const [r, color] of [[15, '#efe3c6'], [10, '#b5402c'], [5, '#efe3c6']] as const) {
        solid(view, circlePoints([tx, field - 36], r), [color, color], [tx, field - 50], [tx, field - 20]);
      }
    }
    shadow(view, [pivot[0], floor], 78);
    // дальняя стойка и подкосы
    beam(view, [pivot[0] + 14, floor - 14], [pivot[0] + 30, pivot[1] - 44], 8, OAK);
    beam(view, [pivot[0] + 62, floor - 14], [pivot[0] + 30, pivot[1] - 30], 6, OAK);
    // станина
    beam(view, [pivot[0] - 66, floor - 20], [pivot[0] + 66, floor - 20], 13);
    beam(view, [pivot[0] - 14, floor - 20], pivot, 10);
    beam(view, [pivot[0] + 26, floor - 20], pivot, 9, OAK);
    // дуга взвода с зубьями, как на листе из Атлантического кодекса
    const arc = circlePoints(pivot, 36, Math.PI * 0.62, Math.PI * 1.12, 20);
    ink(view, arc, '#a9784a', 5);
    for (let i = 1; i < arc.length; i += 2) ink(view, [arc[i], [arc[i][0] + (arc[i][0] - pivot[0]) * 0.13, arc[i][1] + (arc[i][1] - pivot[1]) * 0.13]], '#c4935a', 2);
    // ворот и канат к рычагу
    const winch: P = [pivot[0] - 56, floor - 34];
    const hold: P = [pivot[0] + (tip[0] - pivot[0]) * 0.72, pivot[1] + (tip[1] - pivot[1]) * 0.72];
    if (t < 0.02) rope(view, [winch, hold], 2);
    else rope(view, [winch, [winch[0] + 20, floor - 26], [winch[0] + 34, floor - 27]], 2);
    gear(view, winch, 11, 10, t < 0.6 ? t * 9 : 5.4, '#2a1a0c', OAK);
    // упор, в который ударяет рычаг
    const dir: P = [Math.cos(rad(90 + p.angle)), -Math.sin(rad(90 + p.angle))];
    const stop: P = [pivot[0] + dir[0] * 36 - dir[1] * 9, pivot[1] + dir[1] * 36 + dir[0] * 9];
    beam(view, [pivot[0] + 30, pivot[1] - 40], stop, 6, OAK);
    solid(view, circlePoints(stop, 6), ['#8a5a3a', '#3f2414'], [stop[0] - 6, stop[1] - 6], [stop[0] + 6, stop[1] + 6]);
    // рычаг с чашей
    const thick = 2 + p.d * 0.7;
    if (broken) {
      // перелом: половина с чашей отваливается и падает в яму
      const q = Math.min(1, (t - 0.3) / 0.6);
      const half: P = [pivot[0] + Math.cos(angle) * ARM * 0.45, pivot[1] - Math.sin(angle) * ARM * 0.45];
      beam(view, pivot, half, thick);
      const fallen: P = [half[0] - 20 - 14 * q, half[1] + (floor - 6 - half[1]) * q * q];
      beam(view, fallen, [fallen[0] - 30 * Math.cos(q * 2), fallen[1] - 22 * (1 - q)], thick);
      for (let k = 0; k < 6; k++) ink(view, [half, [half[0] + Math.cos(k * 1.1) * 16 * q, half[1] - Math.sin(k * 1.1 + 0.4) * 16 * q]], '#c4935a', 1.6);
    } else beam(view, pivot, tip, thick);
    const back = -angle - Math.PI / 2;
    if (!broken) {
    const cup: P = [tip[0] + Math.cos(back) * 4, tip[1] + Math.sin(back) * 4];
    solid(view, circlePoints(cup, 11, back + Math.PI * 0.55, back + Math.PI * 1.45, 16), OAK, [cup[0] - 11, cup[1] - 11], [cup[0] + 11, cup[1] + 11]);
    }
    // жгут на оси
    for (let k = -3; k <= 3; k++) rope(view, [[pivot[0] + k * 3 - 3, pivot[1] + 11], [pivot[0] + k * 3 + 3, pivot[1] - 11]], 2);
    solid(view, circlePoints(pivot, 4), IRON, [pivot[0] - 4, pivot[1]], [pivot[0] + 4, pivot[1]]);
    wheel(view, [pivot[0] - 48, floor - 14], 14, 0.3);
    wheel(view, [pivot[0] + 48, floor - 14], 14, 0.3);
    person(view, pivot[0] - 88, floor, 56, 0, t < 0.02 ? [winch[0] - 6, winch[1]] : undefined);

    const size = 5 + p.m * 0.5;
    if (broken) {
      const q = Math.min(1, (t - 0.3) / 0.6);
      dot(view, [muzzle[0] - 14, pivot[1] + (floor - size - pivot[1]) * q * q], size, BLUE);
      caption(view, 'Рычаг сломался: взвод слишком сильный для такой толщины');
      return;
    }
    if (t >= 0.6) for (let k = 1; k < 30; k++) dot(view, flightAt((u * k) / 30), 1.5, INK);
    solid(view, circlePoints(stone, size, 0, Math.PI * 2, 14), ['#b9d6f5', '#35577a'], [stone[0] - size, stone[1] - size], [stone[0] + size, stone[1] + size], '#14263a');
    if (t >= 0.6 && u < s.flight) vector(view, stone, [stone[0] + s.v * Math.cos(rad(p.angle)) * 2, stone[1] - (s.v * Math.sin(rad(p.angle)) - G * u) * 2], YELLOW);
    caption(view, t >= 0.6 + s.flight ? s.range < 6 ? `Камень упал у самой катапульты: ${ru(s.range)} м` : `Дальность ${ru(s.range)} м на уровне выстрела` : `Энергия жгута: ${ru(s.energy, 0)} Дж`);
  },

  judge(p, task) {
    const miss = shot(p.alpha, p.m, p.angle).range - task.target;
    return Math.abs(miss) <= 1
      ? { ok: true, message: 'Попадание!' }
      : { ok: false, message: `${miss > 0 ? 'Перелёт' : 'Недолёт'} на ${ru(Math.abs(miss))} м.` };
  },
};

const teeth = (z: number) => `${z} ${z % 10 >= 2 && z % 10 <= 4 && (z % 100 < 12 || z % 100 > 14) ? 'зуба' : 'зубьев'}`;

const DRUM = 0.1; // радиус барабана на ведомой оси, м
const MODULE = 0.02; // модуль зуба, м
const TOOTH = 1500; // усилие, ломающее деревянный зуб, Н

export function train(z1: number, z2: number, M: number, load: number) {
  const need = load * G * DRUM; // момент, чтобы поднять груз
  const stall = (M * z2) / z1 < need;
  // мастер прикладывает не больше, чем нужно
  const tooth = Math.min(M, (need * z1) / z2) / ((MODULE * z1) / 2);
  return { need, stall, tooth, broken: tooth > TOOTH };
}

export const gears: Scene = {
  section: 'Леонардо',
  nav: 'Шестерни',
  title: 'Зубчатая передача',
  subtitle: 'Выигрываешь в силе — проигрываешь в скорости. Всё решает отношение чисел зубьев.',
  params: [
    { key: 'z1', label: 'Зубьев у ведущей', unit: '', color: RED, min: 8, max: 48, step: 4, value: 12 },
    { key: 'z2', label: 'Зубьев у ведомой', unit: '', color: BLUE, min: 8, max: 48, step: 4, value: 36 },
    { key: 'rpm', label: 'Обороты ведущей', unit: 'об/мин', color: GREEN, min: 6, max: 30, step: 3, value: 12 },
    { key: 'M', label: 'Крутящий момент на ведущей шестерне', unit: 'Н·м', color: YELLOW, min: 5, max: 200, step: 5, value: 20 },
    { key: 'load', label: 'Груз на верёвке', unit: 'кг', color: PURPLE, min: 0, max: 200, step: 5, value: 30 },
  ],
  legend: [[RED, 'ведущая'], [BLUE, 'ведомая'], [PURPLE, 'груз']],

  makeTask() {
    const [z1, rpm, z2] = pick([[12, 30, 36], [16, 24, 48], [24, 12, 8], [40, 6, 16], [8, 30, 40]]);
    const out = (rpm * z1) / z2;
    return {
      text: `Ведущая шестерня: ${teeth(z1)}, ${rpm} об/мин. Нужно, чтобы ведомая делала ${ru(out)} об/мин. Сколько у неё зубьев?`,
      fixed: { z1, rpm, M: 20, load: 0 },
      hidden: ['load'],
      target: z2,
      hint: `${red('z_1')}\\,${green('n_1')}=${blue('z_2')}\\,n_2`,
    };
  },

  formulas(p, task) {
    const law = `\\dfrac{n_2}{${green('n_1')}}=\\dfrac{${red('z_1')}}{${blue('z_2')}}`;
    const force = `\\dfrac{M_2}{${yellow('M_1')}}=\\dfrac{${blue('z_2')}}{${red('z_1')}}`;
    if (task) return [law, force];
    return [`n_2=${green(p.rpm)}\\cdot\\dfrac{${red(p.z1)}}{${blue(p.z2)}}=${n((p.rpm * p.z1) / p.z2, 2)}\\,\\text{об/мин}`,
      `M_2=${yellow(p.M)}\\cdot\\dfrac{${blue(p.z2)}}{${red(p.z1)}}=${n((p.M * p.z2) / p.z1, 2)}\\,\\text{Н·м}`,
      `\\text{грузу нужно }${n(train(p.z1, p.z2, p.M, p.load).need, 1)}\\,\\text{Н·м},\\ \\text{на зубе }${n(train(p.z1, p.z2, p.M, p.load).tooth, 0)}\\,\\text{Н}`];
  },

  duration: () => 10,

  draw(view, p, t) {
    const { w, h } = view;
    sheet(view, 'rote dentate');
    // модуль зуба: общий для обеих, чтобы зацепление было настоящим
    const m = Math.min((w - 60) / (p.z1 + p.z2 + 3), (h - 120) / (Math.max(p.z1, p.z2) + 3));
    const r1 = (m * p.z1) / 2;
    const r2 = (m * p.z2) / 2;
    const left = (w - 2 * (r1 + r2)) / 2;
    const cy = (h - 34) / 2;
    const c1: P = [left + r1, cy];
    const c2: P = [left + 2 * r1 + r2, cy];
    const g = train(p.z1, p.z2, p.M, p.load);
    const snapped = g.broken && t > 1;
    // под непосильным грузом колёса только дрожат; после поломки ведущая крутится вхолостую
    const moving = g.stall ? 0 : g.broken ? Math.min(t, 1) : t;
    const a1 = ((p.rpm * Math.PI) / 30) * (snapped ? 1 + (t - 1) * 3 : g.stall ? Math.sin(t * 14) * 0.02 : moving);
    const a2 = -((p.rpm * Math.PI) / 30) * moving * (p.z1 / p.z2) + Math.PI + Math.PI / p.z2;
    // доска с осями
    beam(view, [c1[0], cy], [c2[0], cy], Math.max(14, Math.min(r1, r2) * 0.45), OAK);
    for (const c of [c1, c2]) beam(view, c, [c[0], h - 36], 12, OAK);
    gear(view, c1, r1, p.z1, a1, RED);
    gear(view, c2, r2, p.z2, a2, BLUE, OAK);
    for (const [c, r, a, color] of [[c1, r1, a1, RED], [c2, r2, a2 - Math.PI - Math.PI / p.z2, BLUE]] as const) {
      dot(view, [c[0] + r * 0.6 * Math.cos(a), c[1] + r * 0.6 * Math.sin(a)], 4, color);
    }
    if (p.load > 0) {
      // груз на верёвке, намотанной на барабан ведомой оси
      const drum = Math.max(6, r2 * 0.22);
      const raised = ((p.rpm * Math.PI) / 30) * moving * (p.z1 / p.z2) * DRUM; // м
      const drop = snapped ? Math.min(1, (t - 1) * 1.6) ** 2 : 0;
      const low = h - 52;
      const rest = low - 26;
      const y = drop ? rest - raised * 60 + drop * raised * 60 : Math.max(c2[1] + drum + 8, rest - raised * 60);
      const rx = c2[0] + drum;
      solid(view, circlePoints(c2, drum), WOOD, [c2[0] - drum, c2[1] - drum], [c2[0] + drum, c2[1] + drum]);
      rope(view, [[rx, c2[1]], [rx, y]], 2);
      const s = 16 + Math.sqrt(p.load);
      solid(view, [[rx - s / 2, y], [rx + s / 2, y], [rx + s * 0.65, y + s * 0.8], [rx - s * 0.65, y + s * 0.8]], STONE, [rx - s, y], [rx + s, y + s], PURPLE, 1.6);
      text(view, `${p.load} кг`, rx + s + 16, y + s * 0.6, PURPLE);
    }
    if (snapped) {
      const q = t - 1;
      for (let k = 0; k < 3; k++) {
        const px = c1[0] + r1 + 10 + k * 16 + q * 12 * k;
        const py = cy - 30 * q + 120 * q * q + k * 6;
        if (py < h - 44) solid(view, [[px, py], [px + 9, py + 2], [px + 7, py + 11], [px - 1, py + 8]], WOOD, [px, py], [px + 9, py + 11]);
      }
    }
    for (const [z, x, y, color] of [[p.z1, c1[0], cy + r1 + m + 18, RED], [p.z2, c2[0], cy + r2 + m + 18, BLUE]] as const) {
      view.ctx.fillStyle = 'rgba(0,0,0,0.75)';
      view.ctx.fillRect(x - 34, y - 13, 68, 18);
      text(view, teeth(z), x, y, color);
    }
    const turns = (p.rpm * moving) / 60;
    caption(view, g.stall ? `Не тянет: грузу нужно ${ru(g.need, 0)} Н·м` : snapped ? 'Зуб сломался: нагрузка на него слишком велика' : `Оборотов: ведущая ${ru(turns)}, ведомая ${ru((turns * p.z1) / p.z2)}`);
  },

  judge(p, task) {
    return p.z2 === task.target
      ? { ok: true, message: 'Точно: передача подобрана.' }
      : { ok: false, message: p.z2 > task.target ? 'Ведомая крутится слишком медленно.' : 'Ведомая крутится слишком быстро.' };
  },
};

const SPRING = 1; // жёсткость пружины тележки, Н·м/рад
const ROLL = 0.05; // коэффициент сопротивления качению
const WHEELBASE = 1; // м

export const cartRange = (turns: number, m: number) => (0.5 * SPRING * (2 * Math.PI * turns) ** 2) / (ROLL * m * G);

export const cart: Scene = {
  section: 'Леонардо',
  nav: 'Самоходная тележка',
  title: 'Самодвижущаяся тележка',
  subtitle: 'Заведённые пружины толкают её сами, а кулачок заранее задаёт поворот. Вид сверху.',
  params: [
    { key: 'turns', label: 'Оборотов завода', unit: '', color: RED, min: 2, max: 14, step: 1, value: 8 },
    { key: 'm', label: 'Масса тележки', unit: 'кг', color: BLUE, min: 20, max: 80, step: 5, value: 40 },
    { key: 'steer', label: 'Поворот по кулачку', unit: '°', color: GREEN, min: 0, max: 20, step: 1, value: 0 },
    { key: 'stage', label: 'Длина сцены (прямо)', unit: 'м', color: PURPLE, min: 20, max: 300, step: 5, value: 80 },
  ],
  legend: [[RED, 'запас пружины'], [BLUE, 'тележка'], [YELLOW, 'путь']],

  makeTask() {
    const m = pick([25, 30, 40, 50]);
    const turns = pick([5, 6, 7, 8, 9, 10, 11, 12]);
    const target = Math.round(cartRange(turns, m));
    return {
      text: `Тележка массой ${m} кг должна проехать по сцене около ${target} м и остановиться. Сколько оборотов завода дать?`,
      fixed: { m, steer: 0, stage: Math.ceil((target + 3) / 5) * 5 },
      target: turns,
      hint: `\\tfrac12 k(2\\pi\\,${red('N')})^2=\\mu\\,${blue('m')}g\\,s`,
    };
  },

  formulas(p, task) {
    const law = `\\tfrac12 k\\,(2\\pi ${red('N')})^2=\\mu\\,${blue('m')}\\,g\\,${yellow('s')}`;
    if (task) return [law];
    const s = cartRange(p.turns, p.m);
    const out = [law, `${yellow('s')}=${n(s)}\\,\\text{м}`];
    if (p.steer) out.push(`R=\\dfrac{d}{\\tan ${green(p.steer + '^\\circ')}}=${n(WHEELBASE / Math.tan(rad(p.steer)))}\\,\\text{м}`);
    return out;
  },

  duration: () => 7,

  draw(view, p, t) {
    const { w, h } = view;
    sheet(view, 'carro');
    const s = cartRange(p.turns, p.m);
    const k = Math.tan(rad(p.steer)) / WHEELBASE; // кривизна пути
    const at = (d: number): { x: number; y: number; a: number } => (k
      ? { x: Math.sin(k * d) / k, y: (1 - Math.cos(k * d)) / k, a: k * d }
      : { x: d, y: 0, a: 0 });
    const path = Array.from({ length: 161 }, (_, i) => at((s * i) / 160));
    const falls = !p.steer && s > p.stage;
    const xs = [...path.map((q) => q.x), ...(p.steer ? [] : [p.stage])];
    const ys = path.map((q) => q.y);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    const unit = Math.min((w - 150) / Math.max(x1 - x0, 1), (h - 220) / Math.max(y1 - y0, 1));
    const to = (q: { x: number; y: number }): P => [w / 2 + (q.x - (x0 + x1) / 2) * unit, (h + 40) / 2 + ((y0 + y1) / 2 - q.y) * unit];
    const done = step(t, 0.2, 6);
    const over = falls ? Math.max(0, s * done - p.stage) : 0;
    const gone = Math.min(1, over / Math.max(4, (s - p.stage) * 0.5)); // насколько уже свалилась
    if (!p.steer) {
      const a = to({ x: 0, y: 0 });
      const b = to({ x: p.stage, y: 0 });
      const boards: P[] = [[a[0] - 34, a[1] - 46], [b[0], a[1] - 46], [b[0], a[1] + 46], [a[0] - 34, a[1] + 46]];
      solid(view, boards, ['#3a2a18', '#22180d'], [0, a[1] - 46], [0, a[1] + 46], '#7a5c36', 1.4);
      for (let k = -30; k <= 30; k += 20) line(view, a[0] - 34, a[1] + k, b[0], a[1] + k, '#5a4326');
      text(view, `край сцены ${p.stage} м`, Math.min(w - 70, b[0]), a[1] + 62, PURPLE);
    }
    // за краем сцены пути нет
    const onStage = falls ? path.filter((q) => q.x <= p.stage) : path;
    ink(view, onStage.map(to), INK_DIM, 0.8);
    ink(view, onStage.slice(0, Math.floor(done * 160) + 1).map(to), YELLOW, 2);

    const here = at(Math.min(s * done, falls ? p.stage + over * (1 - gone) : s));
    const [x, flat] = to(here);
    const y = flat + gone * 80; // падает за край
    here.a -= gone * 2.2;
    const size = Math.max(0.75, Math.min(1.25, w / 600)) * (1 - gone * 0.55);
    const spot = (fwd: number, side: number): P => [x + (fwd * Math.cos(here.a) - side * Math.sin(here.a)) * size, y - (fwd * Math.sin(here.a) + side * Math.cos(here.a)) * size];
    // вид сверху: рама, три колеса, две большие шестерни с пружинами и кулачок
    for (const [fwd, side] of [[-20, 36], [-20, -36], [42, 0]]) {
      beam(view, spot(fwd - 13, side), spot(fwd + 13, side), 8 * size, OAK);
      for (let k = -9; k <= 9; k += 6) ink(view, [spot(fwd + ((k + done * 90) % 12), side - 4), spot(fwd + ((k + done * 90) % 12), side + 4)], '#1d1208', 1);
    }
    for (const side of [-27, 27]) beam(view, spot(-32, side), spot(16, side), 7 * size);
    beam(view, spot(16, 27), spot(44, 0), 7 * size);
    beam(view, spot(16, -27), spot(44, 0), 7 * size);
    beam(view, spot(-32, -30), spot(-32, 30), 7 * size);
    beam(view, spot(16, -30), spot(16, 30), 7 * size);
    beam(view, spot(-20, -34), spot(-20, 34), 4 * size, IRON);
    for (const side of [-1, 1]) {
      gear(view, spot(-8, side * 13), 13 * size, 14, side * done * 25, BLUE);
      // листовая пружина распрямляется по мере разрядки
      ink(view, [spot(-30, side * 22), spot(-10, side * (30 + 9 * (1 - done))), spot(14, side * 22)], '#c3c9d0', 2.4);
    }
    gear(view, spot(12, 0), 8 * size, 9, -done * 40, '#2a1a0c', OAK);
    rope(view, [spot(-8, 13), spot(12, 0), spot(-8, -13)], 1.2);
    solid(view, circlePoints(spot(30, 0), 4 * size), IRON, spot(28, 4), spot(32, -4));

    // пружина раскручивается: спираль слева вверху
    const left = p.turns * (1 - done);
    const coil: P = [52, 62];
    ink(view, Array.from({ length: 120 }, (_, i): P => {
      const f = i / 119;
      const a = f * Math.PI * 2 * (1.5 + left / 3);
      return [coil[0] + Math.cos(a) * f * 30, coil[1] + Math.sin(a) * f * 30];
    }), RED, 1.6);
    text(view, `завод ${ru(left)}`, coil[0], coil[1] + 46, RED);
    caption(view, over > 0 ? 'Слетела со сцены: завод слишком большой' : done >= 1 ? `Проехала ${ru(s)} м и остановилась` : `Пройдено ${ru(s * done)} м`);
  },

  judge(p, task) {
    return p.turns === task.target
      ? { ok: true, message: 'Остановилась точно на отметке!' }
      : { ok: false, message: p.turns > task.target ? 'Проехала дальше нужного.' : 'Не доехала.' };
  },
};

export const odometer: Scene = {
  section: 'Леонардо',
  nav: 'Одометр',
  title: 'Одометр: тачка, считающая путь',
  subtitle: 'Колесо с каждым оборотом сдвигает счётное колесо на зуб; после полного круга в ящик падает камешек.',
  params: [
    { key: 'D', label: 'Диаметр колеса D', unit: 'м', color: RED, min: 0.5, max: 1.5, step: 0.1, value: 1 },
    { key: 'z', label: 'Зубьев на счётном колесе', unit: '', color: BLUE, min: 20, max: 100, step: 10, value: 40 },
    { key: 'S', label: 'Длина дороги', unit: 'м', color: GREEN, min: 200, max: 2000, step: 100, value: 1000 },
    { key: 'slip', label: 'Проскальзывание в грязи', unit: '%', color: PURPLE, min: 0, max: 30, step: 5, value: 0 },
    { key: 'ans', label: 'Твой ответ: камешков', unit: '', color: YELLOW, min: 0, max: 30, step: 1, value: 0, taskOnly: true },
  ],
  legend: [[RED, 'колесо'], [BLUE, 'счётное колесо'], [YELLOW, 'камешки']],

  makeTask() {
    const [D, z, S] = pick([[1, 40, 1000], [0.8, 50, 1500], [1.2, 30, 2000], [0.6, 20, 500], [1.5, 20, 1300]]);
    return {
      text: `Колесо ${ru(D)} м, на счётном колесе ${z} зубьев. Дорога ${S} м. Сколько камешков окажется в ящике?`,
      fixed: { D, z, S, slip: 0 },
      hidden: ['slip'],
      target: Math.floor(S / (Math.PI * D * z)),
      hint: `\\text{камешки}=\\left\\lfloor\\dfrac{${green('S')}}{\\pi\\,${red('D')}\\cdot ${blue('z')}}\\right\\rfloor`,
    };
  },

  formulas(p, task) {
    const one = `\\text{оборот}=\\pi\\,${red('D')}`;
    const stone = `\\text{камешек}=\\pi\\,${red('D')}\\cdot ${blue('z')}`;
    if (task) return [one, stone];
    const each = Math.PI * p.D * p.z;
    const real = Math.floor((p.S * (1 - p.slip / 100)) / each);
    return [`${one}=${n(Math.PI * p.D, 2)}\\,\\text{м}`, `${stone}=${n(each)}\\,\\text{м}`, `${yellow('\\text{камешков}')}=\\left\\lfloor\\dfrac{${green(p.S)}\\cdot${n(1 - p.slip / 100, 2)}}{${n(each)}}\\right\\rfloor=${yellow(real)}`,
      `\\text{одометр покажет }${n(real * each, 0)}\\,\\text{м из }${p.S}`];
  },

  duration: () => 8,

  draw(view, p, t, task) {
    const { w, h } = view;
    sheet(view, 'odometro');
    const done = Math.min(1, t / 8);
    const road = p.S * done;
    const turns = (road * (1 - p.slip / 100)) / (Math.PI * p.D);
    const count = Math.floor(turns / p.z);
    const ground = h - 74;
    const r = Math.min(w, h) * 0.13 * (0.5 + p.D / 2);
    const x = w * 0.62;
    const axle: P = [x, ground - r];
    ink(view, [[14, ground], [w - 14, ground]], INK_DIM);
    for (let i = 0; i < 14; i++) {
      const gx = ((((i * w) / 12 - road * 18) % (w - 40)) + (w - 40)) % (w - 40) + 20;
      ink(view, [[gx, ground + 4], [gx - 8, ground + 12]], INK_DIM, 1);
    }
    // на экране колесо крутится медленнее настоящего, иначе спицы сливаются
    const spin = turns * 0.35;
    const push: P = [x - r * 2.1, axle[1] - r * 0.5];
    shadow(view, [x - r * 0.4, ground], r * 1.8);
    if (p.slip) {
      // грязь из-под колеса
      for (let i = 0; i < p.slip; i++) {
        const phase = (t * 2 + i * 0.37) % 1;
        dot(view, [x + phase * r * 1.6 + (i % 5) * 4, ground - Math.sin(phase * Math.PI) * r * (0.3 + (i % 4) * 0.12)], 2 + (i % 3), '#7a5c36');
      }
    }
    wheel(view, [x + r * 0.3, axle[1] - r * 0.18], r * 0.86, spin); // дальнее колесо
    beam(view, [x - r * 1.3, axle[1] - r * 0.55], [x + r * 1.15, axle[1] - r * 0.55], r * 0.14, OAK);
    // горизонтальное счётное колесо с отверстиями для камешков
    const table: P = [x - r * 0.25, axle[1] - r * 0.9];
    for (const dy of [7, 0]) {
      solid(view, circlePoints([table[0], table[1] + dy], r * 0.82, 0, Math.PI * 2, 40, 0.28), dy ? OAK : WOOD, [table[0] - r, table[1]], [table[0] + r, table[1]]);
    }
    for (let k = 0; k < 12; k++) {
      const a = (turns / p.z) * Math.PI * 2 + (k * Math.PI) / 6;
      dot(view, [table[0] + Math.cos(a) * r * 0.62, table[1] + Math.sin(a) * r * 0.17], Math.max(1.5, r * 0.04), '#e9dcc0');
    }
    for (const dx of [-0.8, 0.75]) beam(view, [x + dx * r, axle[1] - r * 0.6], [x + dx * r * 0.45, axle[1] + r * 0.1], r * 0.11);
    wheel(view, axle, r, spin);
    gear(view, axle, r * 0.3, 10, spin, RED, OAK);
    beam(view, axle, [table[0] + r * 0.3, table[1]], r * 0.07, IRON);
    beam(view, [x + r * 0.2, axle[1] + r * 0.05], push, r * 0.15);
    person(view, x - r * 2.5, ground, r * 2.3, road * 0.25, push);

    // счётное колесо крупно
    const gr = Math.min(w * 0.14, h * 0.17);
    const gc: P = [Math.max(gr + 30, w * 0.24), h * 0.29];
    const angle = (turns / p.z) * Math.PI * 2;
    gear(view, gc, gr, p.z / 2, angle, BLUE);
    dot(view, [gc[0] + gr * 0.7 * Math.sin(angle), gc[1] - gr * 0.7 * Math.cos(angle)], 6, YELLOW);
    ink(view, [[gc[0] - 8, gc[1] - gr - 14], [gc[0], gc[1] - gr - 3], [gc[0] + 8, gc[1] - gr - 14]], INK, 1.6);
    text(view, `счётное колесо: ${p.z} зубьев`, gc[0], gc[1] + gr + 20, BLUE);

    // ящик с камешками
    const bx = w * 0.62;
    const by = h * 0.42;
    solid(view, [[bx, by - 62], [bx + 110, by - 62], [bx + 110, by], [bx, by]], ['#4a301a', '#24170c'], [bx, by - 62], [bx, by]);
    for (const [a, b] of [[[bx, by - 62], [bx, by]], [[bx + 110, by - 62], [bx + 110, by]], [[bx - 5, by], [bx + 115, by]]] as [P, P][]) beam(view, a, b, 8);
    for (let i = 0; i < Math.min(count, 40); i++) solid(view, circlePoints([bx + 13 + (i % 7) * 14, by - 11 - Math.floor(i / 7) * 11], 5.5, 0, Math.PI * 2, 12), ['#ffe9ac', '#a57c22'], [bx + 8 + (i % 7) * 14, by - 17 - Math.floor(i / 7) * 11], [bx + 18 + (i % 7) * 14, by - 5 - Math.floor(i / 7) * 11]);
    text(view, task ? 'сколько выпадет?' : `камешков: ${count}`, bx + 55, by + 18, YELLOW);
    const shows = count * Math.PI * p.D * p.z;
    caption(view, p.slip && t >= 8 ? `Одометр обманул: насчитал ${ru(shows, 0)} м из ${p.S}` : p.slip ? `Колесо скользит. Пройдено ${ru(road, 0)} из ${p.S} м` : `Пройдено ${ru(road, 0)} из ${p.S} м`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: ${task.target}.` }
      : { ok: false, message: `В ящике ${task.target}, а не ${p.ans}.` };
  },
};
