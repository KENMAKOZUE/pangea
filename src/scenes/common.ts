// Общие помощники для сцен.
import { C } from '../colors.ts';
import { line, text, type View } from '../draw.ts';

export type P = [number, number];

export const RED = C.force;
export const BLUE = C.mass;
export const GREEN = C.accel;
export const YELLOW = C.velocity;
export const PURPLE = C.friction;

const paint = (color: string) => (s: string | number) => `\\textcolor{${color}}{${s}}`;
export const red = paint(RED);
export const blue = paint(BLUE);
export const green = paint(GREEN);
export const yellow = paint(YELLOW);
export const purple = paint(PURPLE);

export const rad = (deg: number) => (deg * Math.PI) / 180;

export function dot(view: View, [x, y]: P, r: number, color: string, alpha = 1) {
  const c = view.ctx;
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  c.fill();
  c.restore();
}

export function ring(view: View, [x, y]: P, r: number, color: string, width = 1.5) {
  const c = view.ctx;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  c.stroke();
}

export function curve(view: View, points: P[], color: string, width = 2) {
  const c = view.ctx;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

/** Стрелка в любом направлении (координаты холста). */
export function vector(view: View, from: P, to: P, color: string, label = '') {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (len < 4) return;
  line(view, from[0], from[1], to[0], to[1], color, 2.5);
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const c = view.ctx;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(to[0], to[1]);
  c.lineTo(to[0] - 9 * Math.cos(a - 0.45), to[1] - 9 * Math.sin(a - 0.45));
  c.lineTo(to[0] - 9 * Math.cos(a + 0.45), to[1] - 9 * Math.sin(a + 0.45));
  c.fill();
  if (label) text(view, label, to[0], to[1] - 9, color);
}
