// Нарисованная природа: многоугольники, градиенты, объёмные облака, ёлки.
import type { View } from '../draw.ts';
import { tint } from './chem-art.ts';
import type { P } from './common.ts';
import { noise } from './sky.ts';

const TAU = Math.PI * 2;

export function gradient(view: View, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = view.ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

export function trace(view: View, points: P[], close = true) {
  const c = view.ctx;
  c.beginPath();
  for (const q of points) c.lineTo(...q);
  if (close) c.closePath();
}

export function fill(view: View, points: P[], paint: string | CanvasGradient) {
  view.ctx.fillStyle = paint;
  trace(view, points);
  view.ctx.fill();
}

export function stroke(view: View, points: P[], color: string, width: number, dash: number[] = [], offset = 0) {
  const c = view.ctx;
  c.save();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.setLineDash(dash);
  c.lineDashOffset = offset;
  trace(view, points, false);
  c.stroke();
  c.restore();
}

/** Всё дальнейшее рисуется внутри скруглённой рамки; после — view.ctx.restore(). */
export function frame(view: View) {
  const c = view.ctx;
  c.save();
  c.beginPath();
  c.roundRect(0, 0, view.w, view.h, 18);
  c.clip();
}

/** Ломаная с неровностями: делит каждый отрезок и сдвигает середины. */
export function jagged(points: P[], rough: number, seed = 0, pieces = 6): P[] {
  const out: P[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    for (let k = 0; k < pieces; k++) {
      const s = k / pieces;
      const shift = k ? (noise(seed + i * 17 + k) - 0.5) * rough : 0;
      out.push([ax + (bx - ax) * s, ay + (by - ay) * s + shift]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Гладкая кривая через точки (сплайн Катмулла — Рома). */
export function smooth(points: P[], pieces = 10): P[] {
  const out: P[] = [];
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let i = 0; i + 1 < points.length; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < pieces; k++) {
      const s = k / pieces;
      const mix = (j: 0 | 1) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * s + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * s * s + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * s * s * s);
      out.push([mix(0), mix(1)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Клуб облака или пепла: светлый сверху, тёмный снизу. */
export function puff(view: View, [x, y]: P, r: number, light: string, dark: string, alpha = 1) {
  const c = view.ctx;
  const radius = Math.max(0.5, r);
  const g = c.createRadialGradient(x - radius * 0.3, y - radius * 0.45, radius * 0.1, x, y, radius);
  g.addColorStop(0, tint(light, alpha));
  g.addColorStop(0.65, tint(dark, alpha * 0.95));
  g.addColorStop(1, tint(dark, 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.fill();
}

/** Кучевое облако с плоским дном. */
export function cloud(view: View, x: number, y: number, size: number, light: string, dark: string) {
  const c = view.ctx;
  c.save();
  c.beginPath();
  c.rect(x - size * 4, y - size * 4, size * 8, size * 4.75);
  c.clip();
  for (const [dx, dy, r] of [[-1.55, 0.35, 0.8], [-0.95, -0.15, 1.05], [0, -0.55, 1.35], [1, -0.2, 1.1], [1.65, 0.35, 0.75], [-0.35, 0.3, 1.15], [0.65, 0.35, 1.05]]) {
    puff(view, [x + dx * size, y + dy * size], r * size * 1.12, light, dark);
  }
  c.restore();
}

export function conifer(view: View, x: number, y: number, size: number, color = '#2f6b3c') {
  view.ctx.fillStyle = '#4a3322';
  view.ctx.fillRect(x - size * 0.08, y - size * 0.2, size * 0.16, size * 0.28);
  for (let i = 0; i < 3; i++) {
    const base = y - size * (0.15 + i * 0.27);
    const half = size * (0.42 - i * 0.09);
    fill(view, [[x - half, base], [x, base - size * 0.42], [x + half, base]], color);
  }
}
