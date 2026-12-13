// Космос нарисованный: звёздное небо, светящееся Солнце, объёмные планеты.
import type { View } from '../draw.ts';
import type { P } from './common.ts';

/** Повторяемая «случайность»: одни и те же звёзды при каждом кадре. */
export const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

function disc(view: View, [x, y]: P, r: number, fill: string | CanvasGradient) {
  const c = view.ctx;
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  c.fill();
}

function radial(view: View, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, stops: [number, string][]) {
  const g = view.ctx.createRadialGradient(x0, y0, Math.max(0, r0), x1, y1, Math.max(0, r1));
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

/** Фон: туманность и мерцающие звёзды. */
export function starfield(view: View, t = 0) {
  const { w, h } = view;
  const c = view.ctx;
  for (const [fx, fy, color] of [[0.18, 0.25, '58,70,150'], [0.82, 0.7, '120,55,130']] as const) {
    const at: P = [w * fx, h * fy];
    const r = Math.max(w, h) * 0.45;
    disc(view, at, r, radial(view, ...at, 0, ...at, r, [[0, `rgba(${color},0.16)`], [1, `rgba(${color},0)`]]));
  }
  const count = Math.round((w * h) / 2600);
  for (let i = 0; i < count; i++) {
    const big = noise(i + 0.5) > 0.96;
    c.globalAlpha = 0.25 + 0.55 * noise(i + 0.25) + 0.2 * Math.sin(t * 2 + i);
    c.globalAlpha = Math.min(1, Math.max(0.1, c.globalAlpha));
    disc(view, [noise(i) * w, noise(i + 1000) * h], big ? 1.6 : 0.8, big ? '#cfe0ff' : '#ffffff');
  }
  c.globalAlpha = 1;
}

export function sun(view: View, at: P, r: number) {
  disc(view, at, r * 3.6, radial(view, ...at, r * 0.6, ...at, r * 3.6, [[0, 'rgba(255,196,84,0.55)'], [0.35, 'rgba(255,150,50,0.18)'], [1, 'rgba(255,120,30,0)']]));
  disc(view, at, r, radial(view, at[0] - r * 0.25, at[1] - r * 0.25, 0, ...at, r, [[0, '#fffbe6'], [0.55, '#ffd86b'], [1, '#ff9a2e']]));
}

/** Шар, освещённый с одной стороны; light — куда смотреть, чтобы увидеть Солнце. */
export function planet(view: View, at: P, r: number, [day, night]: [string, string], light: P, glow = '') {
  const [x, y] = at;
  const len = Math.hypot(light[0] - x, light[1] - y) || 1;
  const lx = x + ((light[0] - x) / len) * r * 0.55;
  const ly = y + ((light[1] - y) / len) * r * 0.55;
  if (glow) disc(view, at, r * 1.45, radial(view, x, y, r * 0.95, x, y, r * 1.45, [[0, glow], [1, 'rgba(0,0,0,0)']]));
  disc(view, at, r, radial(view, lx, ly, r * 0.1, x, y, r * 1.15, [[0, day], [1, night]]));
}

export const EARTH: [string, string] = ['#8fd3ff', '#0b2350'];
export const MOON: [string, string] = ['#e8e8ee', '#3a3a46'];

/** Земля с материками и ореолом атмосферы. */
export function earth(view: View, at: P, r: number, light: P, turn = 0) {
  planet(view, at, r, EARTH, light, 'rgba(110,190,255,0.45)');
  if (r < 14) return;
  const c = view.ctx;
  c.save();
  c.beginPath();
  c.arc(at[0], at[1], r, 0, Math.PI * 2);
  c.clip();
  // материк — неровное пятно из нескольких слипшихся кусков
  c.globalAlpha = 0.6;
  c.fillStyle = '#3f9e62';
  for (let i = 0; i < 6; i++) {
    const x = at[0] + (((noise(i) + turn) % 1) * 2.8 - 1.4) * r;
    const y = at[1] + (noise(i + 40) * 1.4 - 0.7) * r;
    const size = r * (0.2 + noise(i + 80) * 0.2);
    c.beginPath();
    for (let k = 0; k <= 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const d = size * (0.45 + noise(i * 31 + (k % 16)) * 0.9);
      c.lineTo(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.85);
    }
    c.fill();
  }
  c.restore();
}

/** Луна с кратерами. */
export function moon(view: View, at: P, r: number, light: P) {
  planet(view, at, r, MOON, light);
  const c = view.ctx;
  c.globalAlpha = 0.25;
  for (let i = 0; i < (r < 10 ? 0 : 12); i++) {
    const a = noise(i + 7) * Math.PI * 2;
    const d = Math.sqrt(noise(i + 21)) * r * 0.82;
    disc(view, [at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d], r * (0.04 + noise(i + 33) * 0.11), '#4c4c58');
  }
  c.globalAlpha = 1;
}
