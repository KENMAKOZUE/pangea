// Логические вентили на печатной плате.
import { line, text, type View } from '../draw.ts';
import { pick } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { yellow, type P } from './common.ts';
import { ball, glow, tint } from './chem-art.ts';
import { caption } from './euclid.ts';
import { noise } from './sky.ts';
import { backdrop, near, panel } from './themes.ts';

export const GATES: [string, (a: number, b: number) => number][] = [
  ['И', (a, b) => a & b], ['ИЛИ', (a, b) => a | b], ['искл. ИЛИ', (a, b) => a ^ b], ['И-НЕ', (a, b) => 1 - (a & b)],
];
const gate = (kind: number, a: number, b: number) => GATES[kind - 1][1](a, b);
export const output = (p: Values) => gate(p.g2, gate(p.g1, p.a, p.b), p.c);
/** Вся таблица истинности схемы одним числом из восьми битов. */
export const table = (g1: number, g2: number) => Array.from({ length: 8 }, (_, i) => output({ g1, g2, a: i >> 2, b: (i >> 1) & 1, c: i & 1 }) << i).reduce((x, y) => x | y);

function board(view: View) {
  const { w, h } = view;
  const y = h * 0.36;
  const gap = Math.min(70, h * 0.16);
  return {
    switches: [[w * 0.1, y - gap], [w * 0.1, y], [w * 0.1, y + gap * 1.4]] as P[],
    gates: [[w * 0.38, y - gap / 2], [w * 0.64, y + gap * 0.25]] as P[],
    lamp: [w * 0.88, y + gap * 0.25] as P,
  };
}

export const logic: Scene = {
  alive: true,
  section: 'Логика',
  nav: 'Вентили',
  title: 'Как из переключателей получается компьютер',
  subtitle: 'Нажимай на выключатели A, B, C и на микросхемы. Ток идёт по дорожкам, и лампа отвечает «да» или «нет».',
  params: [
    { key: 'a', label: 'Вход A', unit: '', color: '#8ce99a', min: 0, max: 1, step: 1, value: 1 },
    { key: 'b', label: 'Вход B', unit: '', color: '#8ce99a', min: 0, max: 1, step: 1, value: 1 },
    { key: 'c', label: 'Вход C', unit: '', color: '#8ce99a', min: 0, max: 1, step: 1, value: 0 },
    { key: 'g1', label: 'Первая микросхема: И, ИЛИ, искл. ИЛИ, И-НЕ', unit: '', color: '#ffd97a', min: 1, max: 4, step: 1, value: 1 },
    { key: 'g2', label: 'Вторая микросхема', unit: '', color: '#ffd97a', min: 1, max: 4, step: 1, value: 2 },
  ],
  legend: [['#8ce99a', 'ток есть (1)'], ['#2c5a44', 'тока нет (0)'], ['#ffd97a', 'микросхемы']],

  makeTask() {
    const [g1, g2, words] = pick<[number, number, string]>([
      [1, 1, 'включены все три входа'], [2, 2, 'включён хотя бы один вход'], [1, 2, 'включены и A, и B вместе — или включён C'],
      [2, 1, 'включён C и хотя бы один из A, B'], [3, 1, 'включён C и ровно один из A, B'], [1, 3, 'верно что-то одно: «A и B вместе» или «C»'],
    ]);
    return { text: `Выбери микросхемы так, чтобы лампа горела только когда ${words}.`, fixed: {}, target: table(g1, g2), hint: `\\text{проверь все сочетания входов по очереди}` };
  },

  formulas(p, task) {
    const law = `\\text{вход и выход — только }0\\text{ или }1`;
    if (task) return [law];
    const first = gate(p.g1, p.a, p.b);
    return [law, `(A\\;\\text{${GATES[p.g1 - 1][0]}}\\;B)=${yellow(first)}`, `(${first}\\;\\text{${GATES[p.g2 - 1][0]}}\\;C)=${yellow(output(p))}`];
  },

  duration: () => 8,

  tap(view, p, x, y) {
    const { switches, gates } = board(view);
    const s = switches.findIndex((at) => near(at, x, y, 28));
    if (s >= 0) {
      const key = 'abc'[s];
      return { [key]: 1 - p[key] };
    }
    const g = gates.findIndex((at) => near(at, x, y, 42));
    if (g < 0) return null;
    const key = `g${g + 1}`;
    return { [key]: (p[key] % 4) + 1 };
  },

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#06221a', '#03110d', '#3ddc97');
    // разводка платы на фоне
    for (let i = 0; i < 26; i++) {
      const x = noise(i + 20) * w;
      const y = noise(i + 40) * h;
      const len = 30 + noise(i + 60) * 70;
      line(view, x, y, x + len, y, 'rgba(90,200,150,0.1)', 2);
      line(view, x + len, y, x + len + 16, y + 16, 'rgba(90,200,150,0.1)', 2);
      ball(view, [x, y], 2.5, '#1f5c44');
    }
    // при запуске входы перебираются по всем восьми сочетаниям
    const row = t > 0 && t < 8 ? Math.floor(t) : -1;
    const v = row < 0 ? p : { ...p, a: row >> 2, b: (row >> 1) & 1, c: row & 1 };
    const { switches, gates, lamp } = board(view);
    const first = gate(v.g1, v.a, v.b);
    const out = output(v);
    const wire = (from: P, to: P, on: number) => {
      const bend = from[0] + (to[0] - from[0]) * 0.55;
      const points: P[] = [from, [bend, from[1]], [bend, to[1]], to];
      for (let i = 0; i < 3; i++) {
        line(view, ...points[i], ...points[i + 1], on ? tint('#8ce99a', 0.25) : '#0d3326', 10);
        line(view, ...points[i], ...points[i + 1], on ? '#8ce99a' : '#2c5a44', 3);
      }
      if (!on) return;
      const length = [0, 1, 2].map((i) => Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]));
      const total = length[0] + length[1] + length[2];
      for (let k = 0; k < 4; k++) {
        let d = (clock * 70 + (k * total) / 4) % total;
        let i = 0;
        while (i < 2 && d > length[i]) d -= length[i++];
        const s = length[i] ? d / length[i] : 0;
        glow(view, [points[i][0] + (points[i + 1][0] - points[i][0]) * s, points[i][1] + (points[i + 1][1] - points[i][1]) * s], 9, '#d8ffe0', 0.95);
      }
    };
    wire(switches[0], [gates[0][0] - 30, gates[0][1] - 12], v.a);
    wire(switches[1], [gates[0][0] - 30, gates[0][1] + 12], v.b);
    wire([gates[0][0] + 30, gates[0][1]], [gates[1][0] - 30, gates[1][1] - 12], first);
    wire(switches[2], [gates[1][0] - 30, gates[1][1] + 12], v.c);
    wire([gates[1][0] + 30, gates[1][1]], lamp, out);
    switches.forEach(([x, y], i) => {
      const on = [v.a, v.b, v.c][i];
      panel(view, x - 22, y - 13, 44, 26, on ? '#8ce99a' : '#668877', on ? 0.4 : 0.15);
      ball(view, [x + (on ? 10 : -10), y], 10, on ? '#d8ffe0' : '#6a8a7c');
      text(view, `${'ABC'[i]} = ${on}`, x, y - 20, on ? '#8ce99a' : '#7a9a8c');
    });
    gates.forEach(([x, y], i) => {
      view.ctx.fillStyle = '#0d0f12';
      for (let leg = -2; leg <= 2; leg++) view.ctx.fillRect(x + leg * 12 - 2, y - 33, 4, 66);
      view.ctx.fillStyle = '#191d22';
      view.ctx.beginPath();
      view.ctx.roundRect(x - 34, y - 25, 68, 50, 7);
      view.ctx.fill();
      glow(view, [x, y], 46, '#ffd97a', 0.1 + 0.04 * Math.sin(clock * 3 + i));
      text(view, GATES[[v.g1, v.g2][i] - 1][0], x, y + 4, '#ffd97a');
    });
    // лампа
    if (out) glow(view, lamp, 70 + 4 * Math.sin(clock * 9), '#ffe27a', 0.75);
    ball(view, lamp, 19, out ? '#ffe27a' : '#3a4a44');
    view.ctx.fillStyle = '#8a929c';
    view.ctx.fillRect(lamp[0] - 9, lamp[1] + 17, 18, 11);
    // таблица всех сочетаний
    const step = Math.min(44, (w - 24) / 8);
    const top = h - 118;
    for (let i = 0; i < 8; i++) {
      const x = w / 2 + (i - 3.5) * step;
      const on = output({ ...v, a: i >> 2, b: (i >> 1) & 1, c: i & 1 });
      const now = i === v.a * 4 + v.b * 2 + v.c;
      panel(view, x - step / 2 + 2, top, step - 4, 52, now ? '#ffd97a' : '#8ce99a', now ? 0.25 : 0.05);
      text(view, `${i >> 2}${(i >> 1) & 1}${i & 1}`, x, top + 18, '#9ab8a8');
      const hidden = task && row < 0 && t < 8;
      ball(view, [x, top + 36], 6, hidden ? '#3a4a44' : on ? '#ffe27a' : '#3a4a44');
    }
    caption(view, row >= 0 ? `Проверяю сочетание ${row + 1} из 8` : out ? 'Лампа горит' : 'Лампа не горит');
  },

  judge(p, task) {
    return table(p.g1, p.g2) === task.target
      ? { ok: true, message: 'Схема работает при всех восьми сочетаниях.' }
      : { ok: false, message: 'Есть сочетания, где лампа ошибается.' };
  },
};
