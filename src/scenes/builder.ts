// Конструктор молекул: нажимаешь на атомы и соединяешь, пока хватает связей.
import { line, text, type View } from '../draw.ts';
import { pick } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { GREEN, YELLOW, green, ring, yellow, type P } from './common.ts';
import { ball, glow, stick } from './chem-art.ts';
import { caption } from './euclid.ts';
import { backdrop, motes, near, panel } from './themes.ts';

/** [знак, цвет, сколько связей, радиус]; в values элемент хранится как номер с единицы. */
export const KINDS: [string, string, number, number][] = [['H', '#dfe6f2', 1, 14], ['O', '#ff6b5e', 2, 20], ['N', '#5f9dff', 3, 20], ['C', '#6d717d', 4, 21]];
const MAX = 10;
const NAMES: Record<string, string> = {
  H2: 'водород', O2: 'кислород', N2: 'азот', H2O: 'вода', H2O2: 'перекись водорода', H3N: 'аммиак', CH4: 'метан', CO2: 'углекислый газ',
  C2H6: 'этан', C2H4: 'этилен', C2H2: 'ацетилен', CH4O: 'метиловый спирт', CH2O: 'формальдегид', CHN: 'синильная кислота', H4N2: 'гидразин',
};

export interface Molecule { atoms: number[]; bonds: [number, number, number][] }

export function read(p: Values): Molecule {
  const atoms: number[] = [];
  for (let i = 0; i < MAX && p[`a${i}`]; i++) atoms.push(p[`a${i}`] - 1);
  const bonds: [number, number, number][] = [];
  for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) if (p[`b${i}_${j}`]) bonds.push([i, j, p[`b${i}_${j}`]]);
  return { atoms, bonds };
}

export const used = (m: Molecule, i: number) => m.bonds.reduce((sum, [a, b, order]) => sum + (a === i || b === i ? order : 0), 0);

/** Формула по правилу Хилла: сначала C, потом H, потом остальные по алфавиту. */
export function formula(m: Molecule) {
  const count = (s: string) => m.atoms.filter((a) => KINDS[a][0] === s).length;
  return ['C', 'H', 'N', 'O'].map((s) => (count(s) ? s + (count(s) > 1 ? count(s) : '') : '')).join('');
}

/** Одна молекула, у всех атомов заняты все связи. */
export function complete(m: Molecule) {
  if (m.atoms.length < 2 || m.atoms.some((a, i) => used(m, i) !== KINDS[a][2])) return false;
  const seen = new Set([0]);
  for (let pass = 0; pass < MAX; pass++) {
    for (const [a, b] of m.bonds) if (seen.has(a) || seen.has(b)) { seen.add(a); seen.add(b); }
  }
  return seen.size === m.atoms.length;
}

export function nameOf(m: Molecule) {
  const f = formula(m);
  if (f === 'C2H6O') {
    const alcohol = m.bonds.some(([a, b]) => [KINDS[m.atoms[a]][0], KINDS[m.atoms[b]][0]].sort().join() === 'H,O');
    return alcohol ? 'этиловый спирт' : 'диметиловый эфир';
  }
  return NAMES[f] ?? 'необычная молекула';
}

const layouts = new Map<string, P[]>();

/** Раскладка пружинками: связанные атомы тянутся друг к другу, все — расталкиваются. */
function layout(m: Molecule): P[] {
  const key = JSON.stringify(m);
  let at = layouts.get(key);
  if (at) return at;
  const n = m.atoms.length;
  at = m.atoms.map((_, i) => [Math.cos((i / Math.max(1, n)) * 6.283) * (n > 1 ? 70 : 0), Math.sin((i / Math.max(1, n)) * 6.283) * (n > 1 ? 70 : 0)] as P);
  for (let pass = 0; pass < 260; pass++) {
    const push: P[] = at.map(([x, y]) => [-x * 0.012, -y * 0.012]);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = at[j][0] - at[i][0];
        const dy = at[j][1] - at[i][1];
        const d = Math.max(8, Math.hypot(dx, dy));
        const bond = m.bonds.some(([a, b]) => a === i && b === j);
        const force = (bond ? (d - 52) * 0.12 : 0) - 2600 / (d * d);
        push[i][0] += (dx / d) * force;
        push[i][1] += (dy / d) * force;
        push[j][0] -= (dx / d) * force;
        push[j][1] -= (dy / d) * force;
      }
    }
    at = at.map(([x, y], i) => [x + Math.max(-6, Math.min(6, push[i][0])), y + Math.max(-6, Math.min(6, push[i][1]))] as P);
  }
  layouts.set(key, at);
  return at;
}

/** Положения атомов и кнопок на холсте. */
function places(view: View, m: Molecule) {
  const raw = layout(m);
  const far = Math.max(80, ...raw.map(([x, y]) => Math.max(Math.abs(x) / (view.w / 2 - 30), Math.abs(y) / ((view.h - 150) / 2)) * 100));
  const k = Math.min(1.5, 100 / far);
  const middle: P = [view.w / 2, (view.h - 120) / 2 + 16];
  return {
    k,
    atoms: raw.map(([x, y]) => [middle[0] + x * k, middle[1] + y * k] as P),
    palette: KINDS.map((_, i) => [view.w / 2 + (i - 1.5) * Math.min(72, view.w / 4.6), view.h - 74] as P),
  };
}

const WANTED = ['H2O', 'H3N', 'CH4', 'CO2', 'N2', 'C2H4', 'CH4O', 'C2H6O'];

/** Готовые решения задач: атомы и связи. */
const ANSWERS: Record<string, [string, [number, number, number][]]> = {
  H2O: ['OHH', [[0, 1, 1], [0, 2, 1]]],
  H3N: ['NHHH', [[0, 1, 1], [0, 2, 1], [0, 3, 1]]],
  CH4: ['CHHHH', [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]]],
  CO2: ['COO', [[0, 1, 2], [0, 2, 2]]],
  N2: ['NN', [[0, 1, 3]]],
  C2H4: ['CCHHHH', [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]]],
  CH4O: ['COHHHH', [[0, 1, 1], [1, 2, 1], [0, 3, 1], [0, 4, 1], [0, 5, 1]]],
  C2H6O: ['CCOHHHHHH', [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]]],
};

export function encode(symbols: string, bonds: [number, number, number][]): Values {
  const values: Values = {};
  [...symbols].forEach((s, i) => { values[`a${i}`] = KINDS.findIndex((kind) => kind[0] === s) + 1; });
  for (const [a, b, order] of bonds) values[`b${a}_${b}`] = order;
  return values;
}

export const builder: Scene = {
  alive: true,
  section: 'Атомы',
  nav: 'Конструктор молекул',
  title: 'Собери молекулу сам',
  subtitle: 'Нажми на элемент внизу — появится атом. Нажми на два атома подряд — между ними появится связь (ещё раз — двойная).',
  params: [],
  sample: encode('CCOHHHHHH', [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]]),
  legend: [['#dfe6f2', 'H — 1 связь'], ['#ff6b5e', 'O — 2'], ['#5f9dff', 'N — 3'], ['#6d717d', 'C — 4'], [GREEN, 'все связи заняты']],

  makeTask() {
    const target = pick(WANTED.map((_, i) => i));
    const m = read(encode(...ANSWERS[WANTED[target]]));
    return {
      text: `Собери молекулу: ${nameOf(m)} (${formula(m)}).`,
      fixed: {},
      target,
      hint: `\\text{сначала соедини между собой }${yellow('C,N,O')}\\text{, потом добавь }${green('H')}`,
    };
  },

  solve: (task) => encode(...ANSWERS[WANTED[task.target]]),

  formulas(p, task) {
    const law = `\\text{число связей: H — 1, O — 2, N — 3, C — 4}`;
    const m = read(p);
    if (task || !m.atoms.length) return [law];
    const free = m.atoms.reduce((sum, a, i) => sum + KINDS[a][2] - used(m, i), 0);
    return [law, `\\text{${formula(m)}}`, free ? `\\text{свободных связей: }${yellow(free)}` : `\\text{все связи заняты}`];
  },

  duration: () => 1,

  tap(view, p, x, y) {
    const m = read(p);
    const { atoms, palette, k } = places(view, m);
    const added = palette.findIndex((at) => near(at, x, y, 30));
    if (added >= 0) return m.atoms.length < MAX ? { [`a${m.atoms.length}`]: added + 1, sel: 0 } : null;
    const hit = atoms.findIndex((at, i) => near(at, x, y, KINDS[m.atoms[i]][3] * k + 8));
    if (hit < 0) return { sel: 0 };
    const first = (p.sel ?? 0) - 1;
    if (first < 0) return { sel: hit + 1 };
    if (first === hit) return { sel: 0 };
    const [a, b] = first < hit ? [first, hit] : [hit, first];
    const now = p[`b${a}_${b}`] ?? 0;
    const room = Math.min(KINDS[m.atoms[a]][2] - used(m, a), KINDS[m.atoms[b]][2] - used(m, b)) + now;
    return { [`b${a}_${b}`]: now + 1 > Math.min(3, room) ? 0 : now + 1, sel: 0 };
  },

  draw(view, p, _t, _task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#0b1220', '#05070d', '#7cc4ff');
    motes(view, clock, '#7cc4ff');
    const m = read(p);
    const { atoms, palette, k } = places(view, m);
    const at = atoms.map(([x, y], i) => [x + Math.sin(clock * 1.1 + i * 2) * 2.5, y + Math.cos(clock * 1.3 + i) * 2.5] as P);
    const done = complete(m);
    if (done) glow(view, [w / 2, (h - 120) / 2 + 16], Math.min(w, h) * 0.42, '#8ce99a', 0.2 + 0.05 * Math.sin(clock * 3));
    for (const [a, b, order] of m.bonds) stick(view, at[a], at[b], order, 4 * k);
    m.atoms.forEach((a, i) => {
      const [symbol, color, valence, r] = KINDS[a];
      const free = valence - used(m, i);
      if (p.sel === i + 1) {
        glow(view, at[i], r * k * 2.6, '#ffd97a', 0.6);
        ring(view, at[i], r * k + 5 + Math.sin(clock * 6), YELLOW, 2);
      }
      ball(view, at[i], r * k, color);
      text(view, symbol, at[i][0], at[i][1] + 4, '#000');
      // свободные связи — светящиеся «ручки» вокруг атома
      for (let j = 0; j < free; j++) {
        const angle = (j / free) * 6.283 + clock * 0.8 + i;
        glow(view, [at[i][0] + (r * k + 9) * Math.cos(angle), at[i][1] + (r * k + 9) * Math.sin(angle)], 6, '#ffd97a', 0.95);
      }
    });
    if (!m.atoms.length) text(view, 'Нажимай на элементы внизу', w / 2, (h - 120) / 2 + 16, '#8fa3c4');
    panel(view, palette[0][0] - 36, h - 108, palette[3][0] - palette[0][0] + 72, 66, '#7cc4ff', 0.08);
    KINDS.forEach(([symbol, color], i) => {
      ball(view, palette[i], 21, color);
      text(view, symbol, palette[i][0], palette[i][1] + 4, '#000');
    });
    caption(view, done ? `Получилось: ${nameOf(m)} (${formula(m)})` : m.atoms.length ? `${formula(m)} — не все связи заняты` : 'Соедини атомы в молекулу');
  },

  judge(p, task) {
    const m = read(p);
    if (complete(m) && formula(m) === WANTED[task.target]) {
      const want = nameOf(read(encode(...ANSWERS[WANTED[task.target]])));
      if (nameOf(m) === want) return { ok: true, message: `Собрано: ${want}.` };
      return { ok: false, message: `Атомы те же, но это ${nameOf(m)}.` };
    }
    return { ok: false, message: complete(m) ? `Это ${nameOf(m)}, а нужна другая.` : 'Молекула ещё не достроена.' };
  },
};
