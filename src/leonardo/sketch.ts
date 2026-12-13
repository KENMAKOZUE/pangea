// Материалы мастерской: дерево, полотно, верёвка, железо, человек и зеркальные подписи.
import type { View } from '../draw.ts';
import type { P } from '../scenes/common.ts';

export const INK = '#d8c29a';
export const INK_DIM = '#7d6f55';
const EDGE = '#2a1a0c';

type Tone = [light: string, dark: string];
export const WOOD: Tone = ['#c4935a', '#6b4526'];
export const OAK: Tone = ['#a9784a', '#4f321c'];
export const LINEN: Tone = ['#f0e3c4', '#9d8a63'];
export const IRON: Tone = ['#b4bac0', '#454a51'];
export const STONE: Tone = ['#8d857a', '#3d3832'];

/** Лёгкое дрожание руки: зависит только от точки, поэтому линии не мерцают. */
const wobble = (x: number, y: number) => Math.sin(x * 12.9898 + y * 78.233) * 0.9;

export function ink(view: View, points: P[], color = INK, width = 1.6, closed = false) {
  const c = view.ctx;
  c.save();
  c.strokeStyle = color;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // два прохода: основная линия и бледный повтор рядом, как в наброске
  for (const [shift, alpha, w] of [[0, 1, width], [1, 0.3, width * 0.6]]) {
    c.globalAlpha = alpha;
    c.lineWidth = w;
    c.beginPath();
    points.forEach(([x, y], i) => {
      const d = shift * wobble(x, y);
      if (i) c.lineTo(x + d, y - d);
      else c.moveTo(x + d, y - d);
    });
    if (closed) c.closePath();
    c.stroke();
  }
  c.restore();
}

export const circlePoints = ([x, y]: P, r: number, from = 0, to = Math.PI * 2, steps = 48, squash = 1): P[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [x + r * Math.cos(a), y + r * squash * Math.sin(a)];
  });

function path(view: View, points: P[]) {
  const c = view.ctx;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

/** Заливка с объёмом: светлее со стороны `from`, темнее к `to`. */
export function solid(view: View, points: P[], [light, dark]: Tone, from: P, to: P, edge = EDGE, width = 1.2, alpha = 1) {
  const c = view.ctx;
  const g = c.createLinearGradient(from[0], from[1], to[0], to[1]);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = g;
  path(view, points);
  c.fill();
  c.restore();
  if (width) ink(view, points, edge, width, true);
}

/** Брус или бревно от a до b: объём, волокна и торцы. */
export function beam(view: View, a: P, b: P, thick: number, tone: Tone = WOOD, edge = EDGE) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let nx = -(b[1] - a[1]) / len;
  let ny = (b[0] - a[0]) / len;
  if (ny > 0 || (ny === 0 && nx > 0)) [nx, ny] = [-nx, -ny]; // свет всегда сверху
  const off = (p: P, k: number): P => [p[0] + nx * thick * k, p[1] + ny * thick * k];
  solid(view, [off(a, 0.5), off(b, 0.5), off(b, -0.5), off(a, -0.5)], tone, off(a, 0.5), off(a, -0.5), edge, 1);
  for (const k of [0.18, -0.16]) {
    ink(view, Array.from({ length: 9 }, (_, i): P => {
      const f = 0.06 + (i / 8) * 0.88;
      const p: P = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      return off(p, k + Math.sin(i * 2.1 + a[0]) * 0.05);
    }), 'rgba(40,22,8,0.55)', 0.6);
  }
}

/** Торец бревна с годичными кольцами. */
export function endGrain(view: View, at: P, r: number, edge = EDGE) {
  solid(view, circlePoints(at, r, 0, Math.PI * 2, 24), ['#e0bb85', '#8a5f36'], [at[0] - r, at[1] - r], [at[0] + r, at[1] + r], edge, 1.4);
  ink(view, circlePoints(at, r * 0.55, 0, Math.PI * 2, 18), 'rgba(60,35,12,0.7)', 0.7);
  ink(view, circlePoints(at, r * 0.18, 0, Math.PI * 2, 10), 'rgba(60,35,12,0.8)', 0.7);
}

export function rope(view: View, points: P[], width = 2) {
  const c = view.ctx;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [color, w, dash] of [['#6d5630', width + 0.8, []], ['#d9bd85', width * 0.65, [3, 2]]] as const) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.setLineDash([...dash]);
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  c.restore();
}

/** Мягкая тень на земле. */
export function shadow(view: View, [x, y]: P, rx: number) {
  solid(view, circlePoints([x, y], rx, 0, Math.PI * 2, 24, 0.12), ['#4a3d28', '#1a140c'], [x, y - rx * 0.1], [x, y + rx * 0.12], EDGE, 0, 0.7);
}

/** Косая штриховка внутри многоугольника. */
export function hatch(view: View, points: P[], gap = 7, color = INK, alpha = 0.22) {
  const c = view.ctx;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const top = Math.min(...ys);
  const tall = Math.max(...ys) - top;
  c.save();
  path(view, points);
  c.clip();
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = left - tall; x < right; x += gap) {
    c.moveTo(x, top + tall);
    c.lineTo(x + tall, top);
  }
  c.stroke();
  c.restore();
}

/** Конечность из двух звеньев: сустав находится так, чтобы дотянуться до конца. */
function limb(view: View, from: P, to: P, upper: number, lower: number, bend: number, width: number, color: string) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const d = Math.min(upper + lower - 0.01, Math.max(1, Math.hypot(dx, dy)));
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  const side = Math.sqrt(Math.max(0, upper * upper - along * along)) * bend;
  const ux = dx / (Math.hypot(dx, dy) || 1);
  const uy = dy / (Math.hypot(dx, dy) || 1);
  const joint: P = [from[0] + ux * along - uy * side, from[1] + uy * along + ux * side];
  const c = view.ctx;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [stroke, w] of [[EDGE, width + 1.6], [color, width]] as const) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(...from);
    c.lineTo(...joint);
    c.lineTo(from[0] + ux * d, from[1] + uy * d);
    c.stroke();
  }
  c.restore();
}

/** Мастер в рубахе и берете: ноги на (x, feet), рост h. hands — куда тянуть руки. */
export function person(view: View, x: number, feet: number, h: number, step = 0, hands?: P) {
  const hip: P = [x, feet - h * 0.46];
  const neck: P = [x + (hands ? Math.sign(hands[0] - x) * h * 0.08 : 0), feet - h * 0.79];
  const swing = Math.sin(step);
  for (const side of [-1, 1]) {
    const lift = Math.max(0, Math.cos(step) * side) * h * 0.05;
    limb(view, hip, [x + side * swing * h * 0.17 + side * h * 0.05, feet - lift], h * 0.24, h * 0.24, -1, h * 0.085, side < 0 ? '#4a3a52' : '#5d4a66');
  }
  const tunic: P[] = [[neck[0] - h * 0.11, neck[1]], [neck[0] + h * 0.11, neck[1]], [x + h * 0.12, hip[1] + h * 0.05], [x - h * 0.12, hip[1] + h * 0.05]];
  solid(view, tunic, ['#b5543c', '#5e2a1f'], tunic[0], tunic[2]);
  ink(view, [[x - h * 0.115, hip[1] - h * 0.04], [x + h * 0.115, hip[1] - h * 0.04]], '#2a1a0c', Math.max(1, h * 0.03));
  for (const side of [-1, 1]) {
    const to: P = hands ? [hands[0], hands[1] + side * h * 0.02] : [neck[0] + side * (h * 0.15 - swing * h * 0.08), hip[1] + h * 0.02];
    limb(view, [neck[0] + side * h * 0.08, neck[1] + h * 0.05], to, h * 0.18, h * 0.18, hands ? 1 : -side, h * 0.055, '#c99a78');
  }
  const head: P = [neck[0], neck[1] - h * 0.11];
  solid(view, circlePoints(head, h * 0.095, 0, Math.PI * 2, 20), ['#e8bd98', '#a06f50'], [head[0] - h * 0.1, head[1]], [head[0] + h * 0.1, head[1]]);
  solid(view, circlePoints([head[0], head[1] - h * 0.04], h * 0.115, Math.PI, Math.PI * 2, 14, 0.8), ['#7d3b2b', '#45201a'], [head[0], head[1] - h * 0.14], [head[0], head[1]]);
}

/** Деревянное зубчатое колесо на железной оси. */
export function gear(view: View, c: P, r: number, teeth: number, angle: number, color = INK, tone: Tone = WOOD) {
  // высота зуба зависит только от модуля, поэтому у пары колёс она одинаковая
  const tooth = (Math.PI * r) / teeth;
  const pts: P[] = [];
  const at = (a: number, rr: number): P => [c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)];
  const pitch = (Math.PI * 2) / teeth;
  for (let k = 0; k < teeth; k++) {
    const a = angle + k * pitch;
    pts.push(at(a - pitch * 0.32, r - tooth * 0.6), at(a - pitch * 0.16, r + tooth * 0.6),
      at(a + pitch * 0.16, r + tooth * 0.6), at(a + pitch * 0.32, r - tooth * 0.6));
  }
  solid(view, pts, tone, [c[0] - r, c[1] - r], [c[0] + r, c[1] + r], color, 1.3);
  // вырезы между спицами
  for (let k = 0; k < 4; k++) {
    const from = angle + (k * Math.PI) / 2 + 0.22;
    const to = from + Math.PI / 2 - 0.44;
    const hole = [...circlePoints(c, r - tooth * 1.7, from, to, 10), ...circlePoints(c, r * 0.3, to, from, 6)];
    solid(view, hole, ['#000', '#0b0704'], c, at(from, r), '#3a2614', 1);
  }
  ink(view, circlePoints(c, r - tooth * 1.1), 'rgba(40,22,8,0.6)', 0.8);
  solid(view, circlePoints(c, r * 0.15, 0, Math.PI * 2, 20), IRON, [c[0] - r * 0.15, c[1] - r * 0.15], [c[0] + r * 0.15, c[1] + r * 0.15]);
  for (let k = 0; k < 4; k++) {
    const p = at(angle + Math.PI / 4 + (k * Math.PI) / 2, r * 0.1);
    ink(view, circlePoints(p, Math.max(0.8, r * 0.015), 0, Math.PI * 2, 8), EDGE, 1);
  }
}

/** Тележное колесо: деревянный обод, железная шина, спицы и ступица. */
export function wheel(view: View, c: P, r: number, angle: number, edge = EDGE) {
  for (let k = 0; k < 8; k++) {
    const a = angle + (k * Math.PI) / 4;
    beam(view, [c[0] + r * 0.1 * Math.cos(a), c[1] + r * 0.1 * Math.sin(a)], [c[0] + r * 0.82 * Math.cos(a), c[1] + r * 0.82 * Math.sin(a)], Math.max(2, r * 0.09), WOOD, edge);
  }
  const rim = [...circlePoints(c, r, 0, Math.PI * 2, 48), ...circlePoints(c, r * 0.8, Math.PI * 2, 0, 48)];
  solid(view, rim, OAK, [c[0] - r, c[1] - r], [c[0] + r, c[1] + r], edge, 0);
  ink(view, circlePoints(c, r * 0.8), edge, 1);
  ink(view, circlePoints(c, r), '#8b9299', Math.max(1.4, r * 0.05));
  solid(view, circlePoints(c, r * 0.17, 0, Math.PI * 2, 24), WOOD, [c[0] - r * 0.17, c[1] - r * 0.17], [c[0] + r * 0.17, c[1] + r * 0.17], edge);
  solid(view, circlePoints(c, r * 0.07, 0, Math.PI * 2, 16), IRON, [c[0] - r * 0.07, c[1]], [c[0] + r * 0.07, c[1]]);
}

/** Лист из тетради: рамка и название, написанное зеркально, как писал Леонардо. */
export function sheet(view: View, italian: string) {
  const { ctx: c, w, h } = view;
  ink(view, [[10, 10], [w - 10, 10], [w - 10, h - 34], [10, h - 34]], INK_DIM, 0.8, true);
  c.save();
  c.translate(w - 22, 34);
  c.scale(-1, 1);
  c.fillStyle = INK_DIM;
  c.font = 'italic 15px Georgia, serif';
  c.textAlign = 'left';
  c.fillText(italian, 0, 0);
  c.restore();
}
