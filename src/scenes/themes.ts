// Фоны и общие мелочи тематических сцен.
import type { View } from '../draw.ts';
import { glow, tint } from './chem-art.ts';
import type { P } from './common.ts';
import { noise } from './sky.ts';

/** Мягкая заливка со скруглёнными углами и два цветных свечения. */
export function backdrop(view: View, top: string, bottom: string, accent: string) {
  const { w, h } = view;
  const c = view.ctx;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(0, 0, w, h, 18);
  c.fill();
  glow(view, [w * 0.2, h * 0.2], Math.max(w, h) * 0.4, accent, 0.09);
  glow(view, [w * 0.85, h * 0.75], Math.max(w, h) * 0.35, accent, 0.07);
}

/** Пылинки, медленно плывущие вверх. */
export function motes(view: View, clock: number, color: string, count = 26) {
  for (let i = 0; i < count; i++) {
    const x = noise(i + 900) * view.w + Math.sin(clock * 0.4 + i) * 8;
    const y = (1 - ((noise(i + 950) + clock * (0.008 + noise(i) * 0.012)) % 1)) * view.h;
    glow(view, [x, y], 2 + noise(i + 3) * 4, color, 0.35);
  }
}

export function panel(view: View, x: number, y: number, width: number, height: number, color: string, alpha = 0.14) {
  const c = view.ctx;
  c.fillStyle = tint(color, alpha);
  c.beginPath();
  c.roundRect(x, y, width, height, 12);
  c.fill();
  c.strokeStyle = tint(color, 0.5);
  c.lineWidth = 1.5;
  c.stroke();
}

export const near = ([ax, ay]: P, x: number, y: number, r: number) => Math.hypot(ax - x, ay - y) <= r;
