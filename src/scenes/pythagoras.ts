// Пифагорейцы: музыка чисел (монохорд) и фигурные числа.
import { C } from '../colors.ts';
import { line, text } from '../draw.ts';
import { n, pick } from '../tex.ts';
import type { Scene } from '../types.ts';
import { caption, step } from './euclid.ts';

const paint = (color: string) => (s: string | number) => `\\textcolor{${color}}{${s}}`;
const red = paint(C.force);
const blue = paint(C.mass);
const green = paint(C.accel);
const BASE = 220; // Гц: вся струна

const INTERVALS: Record<number, [string, string]> = {
  6: ['октава', '2:1'], 8: ['квинта', '3:2'], 9: ['кварта', '4:3'], 12: ['унисон', '1:1'],
};

let audio: AudioContext | undefined;
function tone(freq: number, at: number, length: number) {
  audio ??= new AudioContext();
  void audio.resume();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const start = audio.currentTime + at;
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + length);
}

export const monochord: Scene = {
  section: 'Пифагор',
  nav: 'Монохорд',
  title: 'Музыка чисел',
  subtitle: 'Пифагорейцы заметили: созвучные интервалы получаются, когда длины струн относятся как небольшие целые числа. Включи звук.',
  params: [{ key: 'k', label: 'Длина второй струны, из 12 частей', unit: '/ 12', color: C.mass, min: 6, max: 12, step: 1, value: 8 }],
  legend: [[C.force, 'вся струна'], [C.mass, 'укороченная струна']],

  makeTask() {
    const k = pick([6, 8, 9]);
    return {
      text: `Настрой вторую струну так, чтобы вместе с первой звучала ${INTERVALS[k][0]} (${INTERVALS[k][1]}).`,
      fixed: {},
      target: k,
      hint: `\\dfrac{f_2}{f_1}=\\dfrac{12}{${blue('k')}}`,
    };
  },

  formulas(p, task) {
    const law = `\\dfrac{${blue('f_2')}}{${red('f_1')}}=\\dfrac{${red(12)}}{${blue('k')}}`;
    if (task) return [law];
    return [law, `${red(BASE)}\\,\\text{Гц},\\quad ${blue(n((BASE * 12) / p.k))}\\,\\text{Гц},\\quad \\dfrac{12}{${blue(p.k)}}=${green(n(12 / p.k, 3))}`];
  },

  sound(p) {
    tone(BASE, 0, 1.2);
    tone((BASE * 12) / p.k, 1.2, 1.2);
    tone(BASE, 2.6, 1.8);
    tone((BASE * 12) / p.k, 2.6, 1.8);
  },

  duration: () => 4.5,

  draw(view, p, t) {
    const { w, h } = view;
    const left = 30;
    const full = w - 60;
    const string = (y: number, parts: number, color: string, on: boolean) => {
      const length = (full * parts) / 12;
      // колебание замедлено, но отношение частот настоящее
      const swing = on ? 26 * Math.sin(t * 9 * (12 / parts)) : 0;
      const c = view.ctx;
      c.strokeStyle = color;
      c.lineWidth = 2.5;
      for (const [amp, alpha] of [[swing, 1], [-swing, on ? 0.25 : 0]]) {
        c.globalAlpha = alpha;
        c.beginPath();
        for (let i = 0; i <= 60; i++) c.lineTo(left + (length * i) / 60, y + amp * Math.sin((Math.PI * i) / 60));
        c.stroke();
      }
      c.globalAlpha = 1;
      line(view, left, y - 14, left, y + 14, C.white, 3);
      line(view, left + length, y - 14, left + length, y + 14, C.white, 3);
      for (let i = 0; i <= 12; i++) line(view, left + (full * i) / 12, y + 34, left + (full * i) / 12, y + 40, C.dim);
      text(view, `${parts}/12`, left + length / 2, y + 58, color);
    };
    const playing = t > 0 && t < 4.5;
    string(h * 0.3, 12, C.force, playing && (t < 1.2 || t > 2.6));
    string(h * 0.62, p.k, C.mass, playing && t > 1.2);
    const name = INTERVALS[p.k];
    caption(view, name ? `${name[0]} ${name[1]}` : `отношение 12:${p.k} — более напряжённое созвучие`);
  },

  judge(p, task) {
    return p.k === task.target
      ? { ok: true, message: `Это ${INTERVALS[p.k][0]}!` }
      : { ok: false, message: `Пока не то: ${INTERVALS[p.k]?.[0] ?? `12:${p.k}`}.` };
  },
};

export const gnomons: Scene = {
  section: 'Пифагор',
  nav: 'Фигурные числа',
  title: 'Квадраты из нечётных чисел',
  subtitle: 'Пифагорейцы выкладывали числа камешками: каждый новый «уголок» добавляет следующее нечётное число и даёт новый квадрат.',
  params: [{ key: 'N', label: 'Сколько нечётных чисел', unit: '', color: C.velocity, min: 1, max: 10, step: 1, value: 5 }],
  legend: [[C.force, 'уголки: 1, 5, 9…'], [C.mass, 'уголки: 3, 7, 11…']],

  makeTask() {
    const k = pick([4, 6, 7, 8, 9]);
    return {
      text: `Сколько первых нечётных чисел нужно сложить, чтобы получить ${k * k}?`,
      fixed: {},
      target: k,
      hint: `1+3+\\dots+(2N-1)=N^2`,
    };
  },

  formulas(p, task) {
    const law = `1+3+5+\\dots+(2N-1)=N^2`;
    if (task) return [law, `N^2=${task.target ** 2}`];
    const terms = Array.from({ length: p.N }, (_, i) => (i % 2 ? blue : red)(2 * i + 1)).join('+');
    return [law, `${terms}=${p.N * p.N}`];
  },

  duration: (p) => p.N * 0.6,

  draw(view, p, t) {
    const { w, h } = view;
    const gap = Math.min(w - 60, h - 90) / 10;
    const x0 = w / 2 - (gap * (p.N - 1)) / 2;
    const y0 = h / 2 - 15 + (gap * (p.N - 1)) / 2;
    const c = view.ctx;
    let sum = 0;
    for (let i = 0; i < p.N; i++) {
      const k = t === 0 && i === 0 ? 1 : step(t, i * 0.6, 0.5);
      if (k === 0) break;
      sum += 2 * i + 1;
      c.fillStyle = i % 2 ? C.mass : C.force;
      for (let j = 0; j <= i; j++) {
        for (const [col, row] of j === i ? [[i, i]] : [[i, j], [j, i]]) {
          c.beginPath();
          c.arc(x0 + col * gap, y0 - row * gap, gap * 0.28 * k, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
    caption(view, `сумма: ${sum}`);
  },

  judge(p, task) {
    return p.N === task.target
      ? { ok: true, message: `Верно: ${p.N}² = ${p.N * p.N}.` }
      : { ok: false, message: `Получилось ${p.N * p.N}, а нужно ${task.target ** 2}.` };
  },
};
