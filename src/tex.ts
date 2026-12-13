import { C } from './colors.ts';

const paint = (color: string) => (s: string | number) => `\\textcolor{${color}}{${s}}`;
export const F = paint(C.force);
export const M = paint(C.mass);
export const A = paint(C.accel);
export const V = paint(C.velocity);
export const MU = paint(C.friction);
export const n = (x: number, d = 1) => (+x.toFixed(d)).toString().replace('.', '{,}');
export const ru = (x: number, d = 1) => (+x.toFixed(d)).toString().replace('.', ',');
export const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
