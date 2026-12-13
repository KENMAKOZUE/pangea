// Химические связи: электроны переходят или становятся общими.
import { text } from '../draw.ts';
import { pick } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, blue, curve, green, ring, yellow, type P } from './common.ts';
import { ball, electron as spark, glow, tint } from './chem-art.ts';
import { caption, step } from './euclid.ts';

interface Atom { symbol: string; color: string; inner: number[]; outer: number }
const H: Atom = { symbol: 'H', color: '#e8e8e8', inner: [], outer: 1 };
const Na: Atom = { symbol: 'Na', color: '#c9a7ff', inner: [2, 8], outer: 1 };
const Mg: Atom = { symbol: 'Mg', color: '#8ce99a', inner: [2, 8], outer: 2 };
const O: Atom = { symbol: 'O', color: '#ff8a7a', inner: [2], outer: 6 };
const N: Atom = { symbol: 'N', color: '#7cc4ff', inner: [2], outer: 5 };
const Cl: Atom = { symbol: 'Cl', color: '#9fe870', inner: [2, 8], outer: 7 };

/** ionic: moved электронов переходят от a к b; иначе moved общих пар. */
export const BONDS: { name: string; a: Atom; b: Atom; ionic: boolean; moved: number; kind: string }[] = [
  { name: 'NaCl — поваренная соль', a: Na, b: Cl, ionic: true, moved: 1, kind: 'ионная' },
  { name: 'MgO — оксид магния', a: Mg, b: O, ionic: true, moved: 2, kind: 'ионная' },
  { name: 'H₂ — водород', a: H, b: H, ionic: false, moved: 1, kind: 'ковалентная одинарная' },
  { name: 'O₂ — кислород', a: O, b: O, ionic: false, moved: 2, kind: 'ковалентная двойная' },
  { name: 'N₂ — азот', a: N, b: N, ionic: false, moved: 3, kind: 'ковалентная тройная' },
  { name: 'HCl — хлороводород', a: H, b: Cl, ionic: false, moved: 1, kind: 'ковалентная полярная' },
];

/** Сколько электронов оказывается на внешнем слое каждого атома после связи. */
export function outerAfter({ a, b, ionic, moved }: (typeof BONDS)[number]): [number, number] {
  if (!ionic) return [a.outer + moved, b.outer + moved];
  const left = a.outer - moved;
  // у металла внешним становится предыдущий, уже заполненный слой
  return [left || a.inner.at(-1)!, b.outer + moved];
}

const mix = (p: P, q: P, k: number): P => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];

export const bonds: Scene = {
  alive: true,
  section: 'Атомы',
  nav: 'Связи',
  title: 'Как атомы соединяются',
  subtitle: 'Атомам выгодно иметь заполненный внешний слой: металл отдаёт электроны, а неметаллы делят их на двоих.',
  params: [
    { key: 'pair', label: 'Вещество', unit: '', color: YELLOW, min: 1, max: 6, step: 1, value: 1 },
    { key: 'ans', label: 'Твой ответ', unit: '', color: GREEN, min: 1, max: 4, step: 1, value: 4, taskOnly: true },
  ],
  legend: [[BLUE, 'электроны левого атома'], [GREEN, 'электроны правого атома'], [RED, 'заряды ионов']],

  makeTask() {
    const [pair, question] = pick<[number, string]>([
      [1, 'Сколько электронов натрий отдаст хлору?'], [2, 'Сколько электронов магний отдаст кислороду?'],
      [4, 'Сколько общих пар электронов в молекуле кислорода?'], [5, 'Сколько общих пар электронов в молекуле азота?'],
      [3, 'Сколько общих пар электронов в молекуле водорода?']]);
    return {
      text: question,
      fixed: { pair },
      target: BONDS[pair - 1].moved,
      hint: `\\text{до полного внешнего слоя нужно }8\\text{ электронов (водороду — }2)`,
    };
  },

  formulas(p, task) {
    const law = `\\text{правило октета: на внешнем слое }${yellow(8)}\\text{ (у H — }${yellow(2)})`;
    if (task) return [law];
    const bond = BONDS[p.pair - 1];
    return [law, `\\text{внешние электроны: }\\text{${bond.a.symbol}}\\,${blue(bond.a.outer)},\\;\\text{${bond.b.symbol}}\\,${green(bond.b.outer)}`,
      `\\text{связь: ${bond.kind}}`];
  },

  duration: () => 6,


  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const bond = BONDS[p.pair - 1];
    const { a, b, ionic, moved } = bond;
    const R = Math.min(w / 5.2, (h - 90) / 2.5, 130);
    const cy = (h - 20) / 2;
    const join = step(t, 0.5, 1.7); // атомы сближаются
    const give = step(t, 2.2, 2.4); // электроны переходят
    const apart = ionic ? 1.14 : 0.74; // половина расстояния в конце, в радиусах
    const half = R * (1.5 + (apart - 1.5) * join);
    // атомы чуть покачиваются, будто плавают
    const bob = (side: number): P => [Math.sin(clock * 0.9 + side * 2.1) * R * 0.018, Math.cos(clock * 1.2 + side) * R * 0.025];
    const centers = [0, 1].map((side) => [w / 2 + (side ? half : -half) + bob(side)[0], cy + bob(side)[1]] as P);
    const on = (at: P, angle: number, r = R): P => [at[0] + r * Math.cos(angle), at[1] + r * Math.sin(angle)];
    const size = Math.max(3.5, R * 0.055);
    const spin = clock * 0.35;

    // область общих электронов светится
    if (!ionic && give > 0) glow(view, [(centers[0][0] + centers[1][0]) / 2, cy], R * 0.75, '#ffd97a', give * (0.22 + 0.07 * Math.sin(clock * 3)));

    [a, b].forEach((atom, side) => {
      const at = centers[side];
      const fade = ionic && side === 0 ? 1 - 0.85 * give : 1;
      glow(view, at, R * 1.25, atom.color, 0.1);
      atom.inner.forEach((count, k) => {
        const r = R * (atom.inner.length === 1 ? 0.55 : 0.45 + k * 0.28);
        ring(view, at, r, 'rgba(160,170,210,0.14)', 1);
        for (let i = 0; i < count; i++) ball(view, on(at, (i / count) * 6.283 + spin * (2.4 - k), r), size * 0.65, '#6a6e86');
      });
      view.ctx.globalAlpha = fade;
      ring(view, at, R, tint(atom.color, 0.35), 1.5);
      view.ctx.globalAlpha = 1;
      const core = R * 0.23 * (1 + 0.025 * Math.sin(clock * 2.3 + side * 3));
      glow(view, at, core * 2.1, atom.color, 0.45);
      ball(view, at, core, atom.color);
      text(view, atom.symbol, at[0], at[1] + 4, '#000');
    });

    const home = (side: number, i: number, count: number) => on(centers[side], (i / count) * 6.283 - 1.571 + spin * (side ? -1 : 1));
    if (ionic) {
      for (let i = 0; i < b.outer; i++) spark(view, home(1, i, b.outer + moved), size, GREEN);
      for (let i = 0; i < a.outer; i++) {
        const k = i < moved ? give : 0;
        const from = home(0, i, a.outer);
        const to = home(1, b.outer + i, b.outer + moved);
        const along = (s: number): P => {
          const [x, y] = mix(from, to, s);
          return [x, y - Math.sin(Math.PI * s) * R * 0.75];
        };
        // хвост за летящим электроном
        if (k > 0 && k < 1) for (let j = 6; j > 0; j--) glow(view, along(Math.max(0, k - j * 0.035)), size * (2.4 - j * 0.25), BLUE, 0.5 - j * 0.06);
        spark(view, along(k), size, BLUE);
      }
      if (give > 0.95) {
        // разные заряды притягиваются: бегущий пунктир между ионами
        const c = view.ctx;
        c.setLineDash([3, 7]);
        c.lineDashOffset = -clock * 22;
        for (const bend of [-0.22, 0, 0.22]) {
          const mid = (centers[0][0] + centers[1][0]) / 2;
          curve(view, [[centers[0][0] + R * 0.3, cy + bend * R * 0.6], [mid, cy + bend * R * 1.8], [centers[1][0] - R * 0.3, cy + bend * R * 0.6]], 'rgba(255,138,122,0.55)', 1.5);
        }
        c.setLineDash([]);
        c.lineDashOffset = 0;
        text(view, `${a.symbol}${moved > 1 ? '²' : ''}⁺`, centers[0][0], cy - R - 10, RED);
        text(view, `${b.symbol}${moved > 1 ? '²' : ''}⁻`, centers[1][0], cy - R - 10, RED);
      }
    } else {
      [a, b].forEach((atom, side) => {
        const own = atom.outer - moved; // остаются только у своего атома
        const away = side ? 0 : Math.PI;
        const sway = Math.sin(clock * 0.8 + side) * 0.18;
        for (let i = 0; i < own; i++) spark(view, on(centers[side], away + ((i + 0.5) / own - 0.5) * 4.2 + sway), size, side ? GREEN : BLUE);
        // остальные собираются в общей области; у полярной связи — ближе к хлору
        const shift = a === H && b === Cl ? 0.2 : 0;
        for (let i = 0; i < moved; i++) {
          const from = on(centers[side], away + Math.PI + (i - (moved - 1) / 2) * 0.55);
          const lively = give * R * 0.035;
          const to: P = [w / 2 + ((side ? 0.11 : -0.11) + shift) * R + Math.cos(clock * 4 + i * 2 + side * 3) * lively,
            cy + (i - (moved - 1) / 2) * R * 0.3 + Math.sin(clock * 4.6 + i + side) * lively];
          spark(view, mix(from, to, give), size, side ? GREEN : BLUE);
        }
      });
    }
    const [left, right] = outerAfter(bond);
    const done = t >= 4.4 && !task;
    caption(view, done ? `${bond.name}: связь ${bond.kind}. Снаружи теперь ${left} и ${right}` : task || t > 0 ? bond.name : `${bond.name}. Нажми «Запустить»`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: ${task.target}.` }
      : { ok: false, message: 'Посчитай, сколько электронов не хватает до полного слоя.' };
  },
};
