// Нарисованная химия: свечения, объёмные атомы, молекулы «шарики и палочки», стекло и жидкость.
import type { View } from '../draw.ts';
import type { P } from './common.ts';

const TAU = Math.PI * 2;

/** #rrggbb с прозрачностью. */
/** Короткая запись цвета #rgb превращается в #rrggbb. */
const longHex = (color: string) => (/^#[0-9a-f]{3}$/i.test(color) ? `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}` : color);

export function tint(color: string, alpha: number) {
  const c = longHex(color);
  const part = (i: number) => parseInt(c.slice(i, i + 2), 16);
  return `rgba(${part(1)},${part(3)},${part(5)},${alpha})`;
}

export function shade(color: string, k: number) {
  const c = longHex(color);
  const part = (i: number) => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k));
  return `rgb(${part(1)},${part(3)},${part(5)})`;
}

/** Смесь двух цветов, k от 0 до 1; результат тоже #rrggbb. */
export function blend(a: string, b: string, k: number) {
  const part = (c: string, i: number) => parseInt(longHex(c).slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * k).toString(16).padStart(2, '0')).join('')}`;
}

export function glow(view: View, [x, y]: P, r: number, color: string, alpha = 0.5) {
  const c = view.ctx;
  const g = c.createRadialGradient(x, y, 0, x, y, Math.max(0.1, r));
  g.addColorStop(0, tint(color, alpha));
  g.addColorStop(1, tint(color, 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, Math.max(0.1, r), 0, TAU);
  c.fill();
}

/** Атом-шарик с бликом. color — в виде #rrggbb. */
export function ball(view: View, [x, y]: P, r: number, color: string) {
  const c = view.ctx;
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, Math.max(0, r));
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.28, color);
  g.addColorStop(1, shade(color, 0.4));
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.fill();
}

/** Электрон: яркая точка в облачке. */
export function electron(view: View, at: P, r: number, color: string) {
  glow(view, at, r * 3.2, color, 0.45);
  ball(view, at, r, color);
}

/** Палочки связи: order — сколько их. */
export function stick(view: View, [x0, y0]: P, [x1, y1]: P, order: number, width: number) {
  const c = view.ctx;
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  c.lineCap = 'round';
  c.strokeStyle = '#8b8f9c';
  c.lineWidth = width;
  for (let k = 0; k < order; k++) {
    const off = (k - (order - 1) / 2) * width * 1.9;
    c.beginPath();
    c.moveTo(x0 + nx * off, y0 + ny * off);
    c.lineTo(x1 + nx * off, y1 + ny * off);
    c.stroke();
  }
  c.lineCap = 'butt';
}

const ELEMENT: Record<string, [color: string, radius: number]> = {
  H: ['#dfe6f2', 6.5], O: ['#ff6b5e', 9.5], N: ['#5f9dff', 9.5], C: ['#6d717d', 10], Fe: ['#c58cff', 11],
};

type Shape = { atoms: [string, number, number][]; bonds: [number, number, number][] };
/** Плоские проекции молекул, единицы — пиксели при масштабе 1. */
export const SHAPES: Record<string, Shape> = {
  'H₂': { atoms: [['H', -7, 0], ['H', 7, 0]], bonds: [[0, 1, 1]] },
  'O₂': { atoms: [['O', -10, 0], ['O', 10, 0]], bonds: [[0, 1, 2]] },
  'N₂': { atoms: [['N', -10, 0], ['N', 10, 0]], bonds: [[0, 1, 3]] },
  'H₂O': { atoms: [['O', 0, -4], ['H', -13, 8], ['H', 13, 8]], bonds: [[0, 1, 1], [0, 2, 1]] },
  'CO₂': { atoms: [['C', 0, 0], ['O', -19, 0], ['O', 19, 0]], bonds: [[0, 1, 2], [0, 2, 2]] },
  'NH₃': { atoms: [['N', 0, -3], ['H', -15, 6], ['H', 15, 6], ['H', 0, 14]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
  'CH₄': { atoms: [['C', 0, 0], ['H', 0, -17], ['H', 17, 5], ['H', -17, 5], ['H', 3, 15]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
  'C₃H₈': {
    atoms: [['C', -18, 5], ['C', 0, -5], ['C', 18, 5], ['H', -32, 1], ['H', -20, 20], ['H', -20, -9], ['H', -7, -18], ['H', 7, -18], ['H', 32, 1], ['H', 20, 20], ['H', 20, -9]],
    bonds: [[0, 1, 1], [1, 2, 1], [0, 3, 1], [0, 4, 1], [0, 5, 1], [1, 6, 1], [1, 7, 1], [2, 8, 1], [2, 9, 1], [2, 10, 1]],
  },
  Fe: { atoms: [['Fe', 0, 0]], bonds: [] },
  'Fe₂O₃': { atoms: [['Fe', -11, -4], ['Fe', 11, -4], ['O', 0, 6], ['O', -24, 5], ['O', 24, 5]], bonds: [[0, 2, 1], [1, 2, 1], [0, 3, 2], [1, 4, 2]] },
};

export function molecule(view: View, name: string, [x, y]: P, k: number, angle = 0) {
  const { atoms, bonds } = SHAPES[name];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const at = atoms.map(([, ax, ay]) => [x + (ax * cos - ay * sin) * k, y + (ax * sin + ay * cos) * k] as P);
  for (const [a, b, order] of bonds) stick(view, at[a], at[b], order, Math.max(1, 2.2 * k));
  atoms.forEach(([element], i) => ball(view, at[i], ELEMENT[element][1] * k, ELEMENT[element][0]));
}

/** Волна на поверхности жидкости; amp — высота в пикселях. */
export function wave(x: number, clock: number, amp: number) {
  return amp * (Math.sin(x * 0.055 + clock * 2.6) * 0.65 + Math.sin(x * 0.13 - clock * 3.7) * 0.35);
}

function liquidPath(c: CanvasRenderingContext2D, left: (y: number) => number, right: (y: number) => number, top: number, bottom: number, clock: number, amp: number) {
  c.beginPath();
  for (let i = 0; i <= 30; i++) {
    const x = left(top) + ((right(top) - left(top)) * i) / 30;
    c.lineTo(x, top + wave(x, clock, amp));
  }
  c.lineTo(right(bottom), bottom - 10);
  c.quadraticCurveTo(right(bottom), bottom, right(bottom) - 10, bottom);
  c.lineTo(left(bottom) + 10, bottom);
  c.quadraticCurveTo(left(bottom), bottom, left(bottom), bottom - 10);
  c.closePath();
}

/** Сосуд с жидкостью. neck < 1 — коническая колба с узким горлом. */
export function vessel(view: View, x: number, y: number, width: number, height: number, color: string, level: number, clock: number, neck = 1, amp = 2) {
  const c = view.ctx;
  const bottom = y + height;
  // сужение начинается выше середины
  const inset = (at: number) => (neck === 1 ? 0 : ((1 - neck) * width / 2) * Math.min(1, (bottom - at) / (height * 0.7)));
  const left = (at: number) => x + inset(at);
  const right = (at: number) => x + width - inset(at);
  const top = bottom - height * level;
  const g = c.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, tint(color, 0.55));
  g.addColorStop(1, tint(color, 0.85));
  c.fillStyle = g;
  liquidPath(c, left, right, top, bottom - 2, clock, amp);
  c.fill();
  // светлая кромка поверхности
  c.strokeStyle = tint(blend(color, '#ffffff', 0.5), 0.9);
  c.lineWidth = 1.5;
  c.beginPath();
  for (let i = 0; i <= 30; i++) {
    const at = left(top) + ((right(top) - left(top)) * i) / 30;
    c.lineTo(at, top + wave(at, clock, amp));
  }
  c.stroke();
  // стекло
  c.strokeStyle = 'rgba(215,232,255,0.7)';
  c.lineWidth = 2.5;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(left(y) - 7, y - 4);
  c.lineTo(left(y), y);
  if (neck !== 1) c.lineTo(left(bottom - height * 0.7), bottom - height * 0.7);
  c.lineTo(left(bottom), bottom - 14);
  c.quadraticCurveTo(left(bottom), bottom, left(bottom) + 14, bottom);
  c.lineTo(right(bottom) - 14, bottom);
  c.quadraticCurveTo(right(bottom), bottom, right(bottom), bottom - 14);
  if (neck !== 1) c.lineTo(right(bottom - height * 0.7), bottom - height * 0.7);
  c.lineTo(right(y), y);
  c.lineTo(right(y) + 7, y - 4);
  c.stroke();
  c.lineJoin = 'miter';
  // блик
  c.strokeStyle = 'rgba(255,255,255,0.14)';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(left(bottom - 24) + 10, bottom - 24);
  c.lineTo(left(bottom - height * 0.55) + 10, bottom - height * 0.55);
  c.stroke();
  c.lineCap = 'butt';
}

/** Пламя горелки; power от 0 до 1. */
export function flame(view: View, x: number, y: number, power: number, clock: number) {
  const c = view.ctx;
  glow(view, [x, y - 14], 26 + 30 * power, '#ff8a3d', 0.22 + 0.2 * power);
  for (const [color, k] of [['rgba(255,110,40,0.75)', 1], ['rgba(255,215,110,0.92)', 0.6], ['rgba(150,200,255,0.9)', 0.3]] as const) {
    const tall = (12 + 34 * power) * k * (1 + 0.1 * Math.sin(clock * 13 + x) + 0.07 * Math.sin(clock * 23 + x * 2));
    const wide = (6 + 7 * power) * k;
    const lean = Math.sin(clock * 9 + x * 3) * 2.5 * k;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x - wide, y - 3);
    c.bezierCurveTo(x - wide, y - tall * 0.5, x + lean - 2, y - tall * 0.65, x + lean, y - tall);
    c.bezierCurveTo(x + lean + 2, y - tall * 0.65, x + wide, y - tall * 0.5, x + wide, y - 3);
    c.quadraticCurveTo(x, y + 4, x - wide, y - 3);
    c.fill();
  }
}

const paths = new Map<string, { path: number; at: number }>();

/** Пройденный «путь» при меняющейся скорости: без скачков, когда скорость меняется. Только для красоты. */
export function drift(key: string, clock: number, speed: number) {
  const s = paths.get(key) ?? { path: clock * speed, at: clock };
  s.path += Math.max(0, Math.min(0.1, clock - s.at)) * speed;
  s.at = clock;
  paths.set(key, s);
  return s.path;
}
