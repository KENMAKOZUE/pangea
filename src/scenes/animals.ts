// Нарисованные животные для биологии: кролик, лиса, орёл, трава. Все рисуются в 2D кривыми.
import type { View } from '../draw.ts';
import type { P } from './common.ts';
import { TAU } from './kit.ts';
import { fill, gradient, smooth, stroke } from './land-art.ts';

function blob(view: View, x: number, y: number, rx: number, ry: number, rot: number, paint: string | CanvasGradient) {
  const c = view.ctx;
  c.fillStyle = paint;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, TAU);
  c.fill();
}

function eye(view: View, x: number, y: number, r: number) {
  blob(view, x, y, r, r, 0, '#171210');
  blob(view, x + r * 0.3, y - r * 0.35, r * 0.35, r * 0.35, 0, '#ffffff');
}

/** Кролик. s — длина тела, dir — куда смотрит (1 вправо, −1 влево), hop — фаза прыжка в радианах. */
export function rabbit(view: View, x: number, y: number, s: number, dir = 1, hop = 0) {
  const lift = Math.abs(Math.sin(hop)) * s * 0.22;
  const by = y - lift;
  const X = (u: number) => x + dir * u * s;
  const Y = (v: number) => by - v * s;
  // тень на земле
  blob(view, x, y + s * 0.02, s * 0.45 * (1 - lift / (s * 0.5)), s * 0.07, 0, 'rgba(0,0,0,0.25)');
  const fur = gradient(view, 0, Y(0.6), 0, Y(0), [[0, '#cdb9a0'], [1, '#8d7761']]);
  // дальние уши и лапы темнее
  const earTilt = 0.15 + Math.sin(hop) * 0.12;
  for (const k of [0, 1]) {
    const ex = X(0.36 - k * 0.06);
    const ey = Y(0.62);
    const rot = dir * (-0.35 + k * 0.28 - earTilt);
    blob(view, ex + dir * Math.sin(-rot) * s * 0.1, ey - Math.cos(rot) * s * 0.14, s * 0.065, s * 0.2, rot, k ? '#a89480' : fur);
    blob(view, ex + dir * Math.sin(-rot) * s * 0.1, ey - Math.cos(rot) * s * 0.14, s * 0.032, s * 0.15, rot, '#f2b8b8');
  }
  // тело и круп
  blob(view, X(-0.02), Y(0.3), s * 0.4, s * 0.25, -dir * 0.15, fur);
  blob(view, X(-0.14), Y(0.26), s * 0.22, s * 0.2, 0, '#a89178');
  blob(view, X(0.05), Y(0.2), s * 0.28, s * 0.12, 0, 'rgba(245,235,220,0.6)');
  // хвост
  blob(view, X(-0.41), Y(0.33), s * 0.085, s * 0.085, 0, '#fbf6ee');
  // задняя и передняя лапы
  blob(view, X(-0.1), Y(0.04), s * 0.2, s * 0.06, -dir * 0.05, '#9c8670');
  blob(view, X(0.26), Y(0.05), s * 0.12, s * 0.045, 0, '#9c8670');
  // голова
  blob(view, X(0.36), Y(0.46), s * 0.2, s * 0.17, dir * 0.2, fur);
  blob(view, X(0.5), Y(0.42), s * 0.1, s * 0.075, dir * 0.2, '#e7d9c5');
  blob(view, X(0.58), Y(0.44), s * 0.026, s * 0.02, 0, '#e58a8a');
  eye(view, X(0.4), Y(0.5), s * 0.03);
}

/** Лиса: бежит, ноги ходят по фазе run. */
export function fox(view: View, x: number, y: number, s: number, dir = 1, run = 0) {
  const X = (u: number) => x + dir * u * s;
  const bob = Math.abs(Math.sin(run)) * s * 0.03;
  const Y = (v: number) => y - v * s - bob;
  blob(view, x, y + s * 0.01, s * 0.46, s * 0.06, 0, 'rgba(0,0,0,0.28)');
  const orange = gradient(view, 0, Y(0.5), 0, Y(0.1), [[0, '#f08a3c'], [1, '#c8541c']]);
  // хвост
  const tail: P[] = [[X(-0.34), Y(0.36)], [X(-0.56), Y(0.4 + Math.sin(run) * 0.03)], [X(-0.78), Y(0.3 + Math.sin(run + 1) * 0.04)], [X(-0.66), Y(0.2)], [X(-0.45), Y(0.24)], [X(-0.34), Y(0.3)]];
  fill(view, smooth(tail, 6), orange);
  fill(view, smooth([[X(-0.7), Y(0.32)], [X(-0.78), Y(0.3 + Math.sin(run + 1) * 0.04)], [X(-0.67), Y(0.21)], [X(-0.62), Y(0.27)]], 5), '#fbf4ea');
  // ноги: пары в противофазе
  const leg = (bx: number, phase: number, far: boolean) => {
    const sw = Math.sin(run + phase) * 0.09;
    const lift = Math.max(0, Math.cos(run + phase)) * 0.06;
    stroke(view, [[X(bx), Y(0.2)], [X(bx + sw * 0.6), Y(0.1 + lift * 0.5)], [X(bx + sw), Y(0.01 + lift)]], far ? '#4a2a1a' : '#2a1a14', s * 0.04);
  };
  leg(-0.22, 0, true);
  leg(0.22, Math.PI, true);
  // туловище
  fill(view, smooth([[X(-0.4), Y(0.3)], [X(-0.3), Y(0.4)], [X(0), Y(0.43)], [X(0.28), Y(0.4)], [X(0.34), Y(0.3)], [X(0.25), Y(0.2)], [X(0), Y(0.17)], [X(-0.3), Y(0.19)], [X(-0.4), Y(0.3)]], 6), orange);
  fill(view, smooth([[X(-0.15), Y(0.2)], [X(0.1), Y(0.17)], [X(0.28), Y(0.22)], [X(0.12), Y(0.25)], [X(-0.12), Y(0.25)], [X(-0.15), Y(0.2)]], 5), '#fbf0e0');
  leg(-0.3, Math.PI, false);
  leg(0.3, 0, false);
  // голова: вытянутая, с белыми щеками и чёрным носом
  const head: P[] = [[X(0.3), Y(0.42)], [X(0.4), Y(0.5)], [X(0.5), Y(0.45)], [X(0.7), Y(0.38)], [X(0.7), Y(0.34)], [X(0.5), Y(0.28)], [X(0.36), Y(0.3)], [X(0.3), Y(0.36)]];
  fill(view, smooth(head, 6), orange);
  fill(view, smooth([[X(0.4), Y(0.3)], [X(0.56), Y(0.29)], [X(0.69), Y(0.35)], [X(0.52), Y(0.33)], [X(0.4), Y(0.35)]], 5), '#fbf4ea');
  // уши с чёрными кончиками
  for (const k of [0, 1]) {
    const bx = X(0.36 + k * 0.1);
    const tip: P = [X(0.36 + k * 0.1 - 0.03), Y(0.7 - k * 0.03)];
    fill(view, [[bx - dir * s * 0.05, Y(0.5)], tip, [bx + dir * s * 0.05, Y(0.5)]], k ? '#c8541c' : '#e07a30');
    fill(view, [[tip[0] + dir * s * 0.005, tip[1] + s * 0.07], tip, [tip[0] + dir * s * 0.03, tip[1] + s * 0.07]], '#2a1a14');
  }
  blob(view, X(0.7), Y(0.37), s * 0.025, s * 0.02, 0, '#14100e');
  eye(view, X(0.5), Y(0.41), s * 0.022);
}

/** Орёл с взмахом крыльев flap (радианы). */
export function eagle(view: View, x: number, y: number, s: number, flap = 0) {
  const up = Math.sin(flap) * s * 0.28;
  const brown = gradient(view, 0, y - s * 0.3, 0, y + s * 0.2, [[0, '#7a5230'], [1, '#3e2814']]);
  for (const dir of [-1, 1]) {
    const wing: P[] = [[x, y - s * 0.02], [x + dir * s * 0.25, y - s * 0.12 - up * 0.5], [x + dir * s * 0.55, y - s * 0.1 - up], [x + dir * s * 0.72, y + s * 0.04 - up * 0.9], [x + dir * s * 0.55, y + s * 0.03 - up * 0.5], [x + dir * s * 0.4, y + s * 0.1 - up * 0.2], [x + dir * s * 0.22, y + s * 0.12], [x, y + s * 0.1]];
    fill(view, smooth(wing, 6), brown);
    for (let k = 0; k < 4; k++) stroke(view, [[x + dir * s * (0.3 + k * 0.1), y + s * 0.01 - up * (0.3 + k * 0.15)], [x + dir * s * (0.46 + k * 0.08), y + s * 0.07 - up * (0.5 + k * 0.1)]], 'rgba(20,10,4,0.5)', 1.2);
  }
  blob(view, x, y + s * 0.05, s * 0.1, s * 0.16, 0, '#4a301a');
  blob(view, x, y + s * 0.18, s * 0.06, s * 0.08, 0, '#f4ecdc');
  blob(view, x, y - s * 0.12, s * 0.065, s * 0.07, 0, '#f6f0e2');
  fill(view, [[x - s * 0.02, y - s * 0.1], [x + s * 0.02, y - s * 0.1], [x, y - s * 0.04]], '#f2b53a');
  eye(view, x - s * 0.025, y - s * 0.13, s * 0.014);
  eye(view, x + s * 0.025, y - s * 0.13, s * 0.014);
}

/** Пучок травы с цветком. */
export function grass(view: View, x: number, y: number, s: number, sway = 0) {
  for (let k = 0; k < 7; k++) {
    const u = (k - 3) * 0.1;
    const lean = Math.sin(sway + k) * 0.05 + u * 0.8;
    const hgt = s * (0.7 + 0.25 * Math.abs(Math.cos(k * 1.7)));
    stroke(view, smooth([[x + u * s * 0.5, y], [x + (u * 0.7 + lean * 0.5) * s, y - hgt * 0.55], [x + (u + lean) * s, y - hgt]], 5), k % 2 ? '#3fa24f' : '#66c35e', s * 0.07);
  }
  stroke(view, [[x + s * 0.1, y], [x + s * 0.14 + Math.sin(sway) * 2, y - s * 0.9]], '#4aa352', 2);
  for (let k = 0; k < 5; k++) blob(view, x + s * 0.14 + Math.sin(sway) * 2 + Math.cos((k / 5) * TAU) * s * 0.07, y - s * 0.9 + Math.sin((k / 5) * TAU) * s * 0.07, s * 0.05, s * 0.05, 0, '#fff2f8');
  blob(view, x + s * 0.14 + Math.sin(sway) * 2, y - s * 0.9, s * 0.04, s * 0.04, 0, '#ffcf3a');
}
