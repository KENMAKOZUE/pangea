// Седьмая пачка: химия. Ионный кристалл, полярность, форма молекул, растворимость, закон Грэма, гальванический элемент,
// энергия реакции, закон Гесса, изомеры, полимеры, окислительно-восстановительные реакции, коррозия, закон Лавуазье,
// периодические тенденции.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { ball, vessel } from './chem-art.ts';
import { stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, split, stage, type Rect } from './kit.ts';
import { ease, slab } from './pack2.ts';

const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const clock0 = (t: number, clock: number) => (t > 0 ? t : clock);
const fullBox = (view: { w: number; h: number }): Rect => ({ x: 12, y: 28, w: view.w - 24, h: view.h - 68 });
const NA = '#a99cff';
const CL = '#6cff9a';

// ——— Ионный кристалл NaCl ———

export const ionic: Scene = {
  alive: false,
  section: 'Атомы',
  nav: 'Ионный кристалл',
  title: 'Кристалл поваренной соли',
  subtitle: 'Ионы натрия и хлора чередуются, как шахматные клетки, и притягиваются разноимёнными зарядами. Если сдвинуть слой на один ион, одноимённые заряды окажутся рядом, и кристалл раскалывается.',
  params: [
    { key: 'N', label: 'Ионов в ряду', unit: '', color: BLUE, min: 2, max: 8, step: 1, value: 6 },
    { key: 'cut', label: 'Удар (1 — сдвинуть слой)', unit: '', color: RED, min: 0, max: 1, step: 1, value: 0 },
  ],
  legend: [[NA, 'ион натрия Na⁺'], [CL, 'ион хлора Cl⁻']],

  makeTask() {
    const N = pick([4, 5, 6, 7, 8]);
    return { text: `Подбери размер квадратного слоя кристалла, чтобы число ионов в нём было равно ${N * N}.`, fixed: { cut: 0 }, target: N, hint: `N_{\\text{ионов}}=N^2` };
  },

  formulas(p, task) {
    const N = Math.round(p.N);
    const law = `N_{\\text{ионов}}=N^2,\\qquad q=n_{\\text{Na}}-n_{\\text{Cl}}`;
    if (task) return [law];
    const na = Math.ceil((N * N) / 2);
    const cl = N * N - na;
    return [law, `${blue(n(N * N, 0))}\\;\\text{ионов:}\\;\\text{Na}^+=${n(na, 0)},\\;\\text{Cl}^-=${n(cl, 0)},\\;q=${yellow(n(na - cl, 0))}\\,e`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const N = Math.round(p.N);
    const cut = p.cut > 0.5;
    const s = Math.min((view.w - 80) / N, (view.h - 140) / N, 56);
    const x0 = (view.w - s * N) / 2;
    const y0 = 56;
    for (let r = 0; r < N; r++) {
      const shift = cut && r >= N / 2 ? s * 0.5 : 0;
      for (let c = 0; c < N; c++) {
        const isNa = (r + c) % 2 === 0;
        const pos: P = [x0 + c * s + s / 2 + shift, y0 + r * s + s / 2];
        ball(view, pos, isNa ? s * 0.26 : s * 0.38, isNa ? NA : CL);
      }
    }
    if (cut) line(view, x0 - 10, y0 + (N / 2) * s, x0 + N * s + 30, y0 + (N / 2) * s, RED, 2, [6, 4]);
    text(view, cut ? 'одноимённые ионы рядом: отталкивание, скол' : 'разноимённые ионы рядом: прочная решётка', view.w / 2, y0 + N * s + 28, cut ? RED : '#c9d2e8');
    hint(view, 'Каждый ион окружён соседями противоположного знака');
    finish(view, task ? 'Подбери размер слоя' : `Ионов в слое: ${N * N}`);
  },

  judge(p, task) {
    const ok = Math.round(p.N) === task.target;
    return judged(ok, `Верно: слой ${task.target} × ${task.target}.`, `Сейчас ионов в слое: ${Math.round(p.N) ** 2}, а нужно ${task.target ** 2}.`);
  },
};

// ——— Полярность молекул ———

type Mol = { name: string; polar: boolean; atoms: [P, number, string][]; label: string };
const MOLS: Mol[] = [
  { name: 'H₂O', polar: true, label: 'вода', atoms: [[[0, 0], 0.55, '#ff6b6b'], [[-0.8, 0.6], 0.32, '#e8eefc'], [[0.8, 0.6], 0.32, '#e8eefc']] },
  { name: 'CO₂', polar: false, label: 'углекислый газ', atoms: [[[0, 0], 0.4, '#8d9ac8'], [[-1, 0], 0.5, '#ff6b6b'], [[1, 0], 0.5, '#ff6b6b']] },
  { name: 'CH₄', polar: false, label: 'метан', atoms: [[[0, 0], 0.42, '#8d9ac8'], [[-0.8, -0.7], 0.3, '#e8eefc'], [[0.8, -0.7], 0.3, '#e8eefc'], [[-0.7, 0.8], 0.3, '#e8eefc'], [[0.7, 0.8], 0.3, '#e8eefc']] },
  { name: 'NH₃', polar: true, label: 'аммиак', atoms: [[[0, -0.1], 0.46, '#7cc4ff'], [[-0.9, 0.7], 0.3, '#e8eefc'], [[0.9, 0.7], 0.3, '#e8eefc'], [[0, 0.95], 0.3, '#e8eefc']] },
];

export const polarity: Scene = {
  alive: true,
  section: 'Атомы',
  nav: 'Полярность молекул',
  title: 'Полярные и неполярные молекулы',
  subtitle: 'Если центры положительного и отрицательного заряда не совпадают, молекула — диполь и поворачивается в электрическом поле. У симметричных молекул диполи связей гасят друг друга.',
  params: [
    { key: 'mol', label: 'Молекула (0 вода, 1 CO₂, 2 метан, 3 аммиак)', unit: '', color: YELLOW, min: 0, max: 3, step: 1, value: 0 },
    { key: 'E', label: 'Электрическое поле', unit: '', color: RED, min: 0, max: 1, step: 1, value: 1 },
  ],
  legend: [[YELLOW, 'диполь молекулы'], [RED, 'поле']],

  makeTask() {
    const want = pick([true, false]);
    return { text: want ? 'Подбери молекулу, которая поворачивается в электрическом поле: у неё есть дипольный момент.' : 'Подбери молекулу без дипольного момента: в электрическом поле она не поворачивается.', fixed: { E: 1 }, target: want ? 1 : 0, hint: `\\vec{p}=\\sum q_i\\vec{r}_i` };
  },

  formulas(p, task) {
    const law = `\\vec{p}_{\\text{мол}}=\\sum\\vec{p}_{\\text{связей}}`;
    if (task) return [law];
    const m = MOLS[Math.round(p.mol)];
    return [law, m.polar ? `\\vec p\\ne0\\;\\Rightarrow\\;\\text{полярная}` : `\\vec p=0\\;\\Rightarrow\\;\\text{неполярная}`];
  },

  duration: () => 1,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const m = MOLS[Math.round(p.mol)];
    const now = clock0(t, clock);
    const k = Math.min(view.w, view.h) * 0.2;
    const cx = view.w / 2;
    const cy = view.h / 2;
    const swing = m.polar && p.E > 0.5 ? Math.sin(now * 2) * 0.12 : Math.sin(now * 1.3) * 0.6 + now * 0.5;
    const rot = (q: P): P => [q[0] * Math.cos(swing) - q[1] * Math.sin(swing), q[0] * Math.sin(swing) + q[1] * Math.cos(swing)];
    for (const [pos, r] of m.atoms.slice(1)) line(view, cx, cy, cx + rot(pos)[0] * k, cy + rot(pos)[1] * k, 'rgba(255,255,255,0.4)', 3);
    for (const [pos, r, col] of m.atoms) ball(view, [cx + rot(pos)[0] * k, cy + rot(pos)[1] * k], r * k * 0.8, col);
    if (m.polar) {
      const d: P = rot(m.name === 'H₂O' ? [0, -1] : [0, -1]);
      vector(view, [cx, cy], [cx + d[0] * k * 1.4, cy + d[1] * k * 1.4], YELLOW, '');
      text(view, 'δ−', cx + d[0] * k * 0.6, cy + d[1] * k * 0.6 - 10, YELLOW);
    }
    if (p.E > 0.5) {
      for (let i = 0; i < 5; i++) vector(view, [view.w - 60, 60 + i * (view.h - 150) / 4], [view.w - 18, 60 + i * (view.h - 150) / 4], RED, '');
      text(view, 'поле', view.w - 40, 44, RED);
    }
    text(view, `${m.name}`, cx, view.h - 64, '#fff');
    hint(view, m.polar ? 'У полярной молекулы есть «плюс» и «минус» с разных сторон' : 'У симметричной молекулы диполи связей гасят друг друга');
    finish(view, task ? 'Подбери молекулу под условие' : m.polar ? 'Полярная молекула поворачивается вдоль поля' : 'Неполярная молекула полем не поворачивается');
  },

  judge(p, task) {
    const polar = MOLS[Math.round(p.mol)].polar;
    return judged(polar === (task.target === 1), `Верно: ${MOLS[Math.round(p.mol)].name}.`, polar ? 'У этой молекулы есть дипольный момент.' : 'У этой молекулы дипольного момента нет.');
  },
};

// ——— Геометрия молекул (VSEPR) ———

const SHAPES: Record<string, [string, number]> = {
  '2,0': ['линейная', 180], '3,0': ['плоский треугольник', 120], '4,0': ['тетраэдр', 109.5], '5,0': ['тригональная бипирамида', 90], '6,0': ['октаэдр', 90],
  '2,1': ['угловая', 119], '3,1': ['пирамида', 107], '4,1': ['качели', 102], '2,2': ['угловая', 104.5], '3,2': ['Т-образная', 90], '4,2': ['квадрат', 90], '2,3': ['линейная', 180],
};
const MOLTASKS: [string, number, number][] = [['вода', 2, 2], ['аммиак', 3, 1], ['метан', 4, 0], ['углекислый газ', 2, 0], ['трифторид бора', 3, 0]];

export const vsepr: Scene = {
  alive: false,
  section: 'Атомы',
  nav: 'Форма молекул',
  title: 'Теория отталкивания электронных пар',
  subtitle: 'Электронные пары вокруг центрального атома отталкиваются и стараются расположиться как можно дальше друг от друга. Поэтому форма молекулы зависит от числа связей и неподелённых пар.',
  params: [
    { key: 'b', label: 'Связей с центром', unit: '', color: RED, min: 2, max: 6, step: 1, value: 4 },
    { key: 'l', label: 'Неподелённых пар', unit: '', color: BLUE, min: 0, max: 3, step: 1, value: 0 },
  ],
  legend: [[RED, 'атом, связанный с центром'], [BLUE, 'неподелённая пара']],

  makeTask() {
    const m = pick(MOLTASKS);
    return { text: `Подбери число связей и неподелённых пар у центрального атома молекулы: ${m[0]}.`, fixed: {}, target: m[1] * 10 + m[2], hint: `d=b+l` };
  },

  formulas(p, task) {
    const law = `\\text{доменов}=b+l`;
    if (task) return [law];
    const sh = SHAPES[`${p.b},${p.l}`];
    return [law, `${red(n(p.b, 0))}+${blue(n(p.l, 0))}=${yellow(n(p.b + p.l, 0))}\\;\\text{доменов}${sh ? `,\\;\\text{угол}\\approx${n(sh[1], 1)}^\\circ` : ''}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const d = p.b + p.l;
    const cx = view.w / 2;
    const cy = view.h / 2;
    const R = Math.min(view.w, view.h) * 0.27;
    ball(view, [cx, cy], R * 0.22, '#c9d2e8');
    for (let i = 0; i < d; i++) {
      const a = -Math.PI / 2 + (i / d) * TAU;
      const q: P = [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      if (i < p.b) {
        line(view, cx, cy, q[0], q[1], 'rgba(255,255,255,0.5)', 3);
        ball(view, q, R * 0.2, '#ff6b6b');
      } else {
        for (const sgn of [-1, 1]) dot(view, [q[0] + sgn * 8 * Math.sin(a), q[1] - sgn * 8 * Math.cos(a)], 5, BLUE, 0.9);
        view.ctx.strokeStyle = 'rgba(124,196,255,0.4)';
        view.ctx.lineWidth = 1.5;
        view.ctx.beginPath();
        view.ctx.ellipse(q[0], q[1], 16, 10, a, 0, TAU);
        view.ctx.stroke();
      }
    }
    const sh = SHAPES[`${p.b},${p.l}`];
    text(view, sh ? `${sh[0]}, угол ${ru(sh[1], 1)}°` : 'такая комбинация встречается редко', cx, view.h - 66, sh ? YELLOW : '#c9d2e8');
    hint(view, 'Пары разбегаются как можно дальше друг от друга');
    finish(view, task ? 'Подбери связи и пары под условие' : `Связей ${p.b}, неподелённых пар ${p.l}`);
  },

  judge(p, task) {
    const ok = p.b * 10 + p.l === task.target;
    return judged(ok, 'Верно: комбинация подходит.', 'Для этой молекулы число связей или пар другое.');
  },
};

// ——— Растворимость ———

const TT = [0, 20, 40, 60, 80, 100];
const SS = [13, 32, 64, 110, 169, 246];
const solub = (T: number) => {
  for (let i = 0; i < TT.length - 1; i++) if (T <= TT[i + 1]) return SS[i] + ((SS[i + 1] - SS[i]) * (T - TT[i])) / (TT[i + 1] - TT[i]);
  return SS[SS.length - 1];
};

export const solubility: Scene = {
  alive: false,
  section: 'Реакции',
  nav: 'Растворимость',
  title: 'Насыщенный раствор',
  subtitle: 'При каждой температуре в воде растворяется не больше определённого количества соли. У большинства солей оно растёт с нагревом, поэтому остывающий раствор выпускает осадок.',
  params: [
    { key: 'T', label: 'Температура', unit: '°C', color: RED, min: 0, max: 100, step: 5, value: 20 },
    { key: 'm', label: 'Соли на 100 г воды', unit: 'г', color: YELLOW, min: 10, max: 200, step: 10, value: 60 },
  ],
  legend: [[YELLOW, 'кривая растворимости'], [RED, 'ваша точка']],

  makeTask() {
    const m = pick([30, 60, 100, 150]);
    return { text: `В 100 г воды насыпано ${m} г нитрата калия. Подбери наименьшую температуру (с шагом 5 °C), при которой вся соль растворится. Растворимость показана на графике.`, fixed: { m }, target: m, hint: `S(T)\\ge m` };
  },

  formulas(p, task) {
    const law = `m_{\\text{осадка}}=\\max\\bigl(0,\\;m-S(T)\\bigr)`;
    if (task) return [law];
    return [law, `S(${red(n(p.T, 0))}\\,^\\circ\\text{C})=${yellow(n(solub(p.T), 0))}\\,\\text{г},\\;m_{\\text{осадка}}=${blue(n(Math.max(0, p.m - solub(p.T)), 0))}\\,\\text{г}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const [pane, chart] = split(view, 0.4);
    const S = solub(p.T);
    const sediment = Math.max(0, p.m - S);
    vessel(view, pane.x + pane.w / 2 - 45, pane.y + 30, 90, Math.min(160, pane.h - 70), '#7cc4ff', 0.75, 0, 1, 1);
    const bottom = pane.y + 30 + Math.min(160, pane.h - 70);
    for (let i = 0; i < Math.round(sediment / 6); i++) dot(view, [pane.x + pane.w / 2 - 36 + hash(i) * 72, bottom - 6 - hash(i + 9) * 8], 3, '#e8eefc');
    text(view, sediment > 0 ? `осадок ${ru(sediment, 0)} г` : 'всё растворилось', pane.x + pane.w / 2, bottom + 24, sediment > 0 ? RED : GREEN);
    const at = plot(view, chart, [{ color: YELLOW, value: solub, width: 3 }], { xmax: 100, ymin: 0, ymax: 260, x: 'температура, °C', y: 'г на 100 г воды' });
    mark(view, at(p.T, S), YELLOW);
    mark(view, at(p.T, clamp(p.m, 0, 260)), RED);
    hint(view, 'Красная точка выше кривой — раствор пересыщен, выпадает осадок');
    finish(view, task ? 'Подбери температуру' : `Растворяется ${ru(S, 0)} г из ${ru(p.m, 0)} г`);
  },

  judge(p, task) {
    const m = task.target;
    const ok = solub(p.T) >= m && (p.T <= 0 || solub(p.T - 5) < m);
    return judged(ok, `Верно: при ${ru(p.T, 0)} °C соль растворяется целиком, а ниже — нет.`, solub(p.T) < m ? 'Холодно: часть соли остаётся в осадке.' : 'Можно холоднее: подбери наименьшую температуру.');
  },
};

// ——— Закон Грэма ———

const meet = (m1: number, m2: number) => 1 / Math.sqrt(m1) / (1 / Math.sqrt(m1) + 1 / Math.sqrt(m2));

export const graham: Scene = {
  alive: false,
  section: 'Реакции',
  nav: 'Диффузия газов',
  title: 'Закон Грэма',
  subtitle: 'Лёгкие молекулы летят быстрее тяжёлых, поэтому два газа, впущенные с разных концов трубки, встречаются ближе к тому концу, откуда идёт более тяжёлый.',
  params: [
    { key: 'm1', label: 'Молярная масса левого газа', unit: 'г/моль', color: RED, min: 2, max: 100, step: 1, value: 17 },
    { key: 'm2', label: 'Молярная масса правого газа', unit: 'г/моль', color: BLUE, min: 2, max: 100, step: 1, value: 36 },
  ],
  legend: [[RED, 'левый газ'], [BLUE, 'правый газ'], [YELLOW, 'место встречи']],

  makeTask() {
    const m2 = pick([16, 36, 64, 100]);
    return { text: `Левый газ — гелий (4 г/моль). Облака газов встретились на ${ru(meet(4, m2) * 100, 0)} % длины трубки, считая от левого конца. Какова молярная масса правого газа?`, fixed: { m1: 4 }, target: m2, hint: `\\dfrac{v_1}{v_2}=\\sqrt{\\dfrac{M_2}{M_1}}` };
  },

  formulas(p, task) {
    const law = `\\dfrac{v_1}{v_2}=\\sqrt{\\dfrac{M_2}{M_1}}`;
    if (task) return [law];
    return [law, `\\dfrac{x}{L}=\\dfrac{1/\\sqrt{M_1}}{1/\\sqrt{M_1}+1/\\sqrt{M_2}}=${yellow(n(meet(p.m1, p.m2), 2))}`];
  },

  duration: () => 4,

  draw(view, p, t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const x0 = 36;
    const x1 = view.w - 36;
    const cy = view.h / 2;
    const L = x1 - x0;
    slab(view, x0, cy - 24, L, 48, 'rgba(255,255,255,0.07)', 12);
    const f = meet(p.m1, p.m2);
    const prog = t > 0 ? Math.min(1, t / 3) : 1;
    const sp1 = 1 / Math.sqrt(p.m1);
    const sp2 = 1 / Math.sqrt(p.m2);
    const norm = (sp1 + sp2) / 1;
    const d1 = Math.min(f, (sp1 / norm) * prog) * L;
    const d2 = Math.min(1 - f, (sp2 / norm) * prog) * L;
    for (let i = 0; i < 40; i++) dot(view, [x0 + 4 + hash(i) * d1, cy - 18 + hash(i + 50) * 36], 3, RED, 0.7);
    for (let i = 0; i < 40; i++) dot(view, [x1 - 4 - hash(i + 100) * d2, cy - 18 + hash(i + 150) * 36], 3, BLUE, 0.7);
    if (prog >= 1) {
      line(view, x0 + f * L, cy - 34, x0 + f * L, cy + 34, YELLOW, 3);
      text(view, `${ru(f * 100, 0)} %`, x0 + f * L, cy - 44, YELLOW);
    }
    text(view, `M = ${ru(p.m1, 0)}`, x0, cy + 54, RED, 'left');
    text(view, `M = ${ru(p.m2, 0)}`, x1, cy + 54, BLUE, 'right');
    hint(view, 'Нажми «Запустить»: лёгкий газ успевает пройти дальше');
    finish(view, task ? 'Подбери молярную массу правого газа' : `Облака встретятся на ${ru(f * 100, 0)} % длины трубки`);
  },

  judge(p, task) {
    const ok = Math.abs(p.m2 - task.target) < 0.6;
    return judged(ok, `Верно: ${ru(task.target, 0)} г/моль.`, p.m2 > task.target ? 'Правый газ слишком тяжёлый: встреча была бы ближе к нему.' : 'Правый газ слишком лёгкий: встреча была бы дальше от него.');
  },
};

// ——— Гальванический элемент ———

const emf = (a: number, b: number) => 1.1 + 0.0296 * (a - b);

export const galvanic: Scene = {
  alive: true,
  section: 'Реакции',
  nav: 'Гальванический элемент',
  title: 'Элемент Даниэля — Якоби',
  subtitle: 'Цинк отдаёт электроны, медь их принимает, а солевой мостик замыкает цепь ионами. Напряжение зависит от концентраций растворов по уравнению Нернста.',
  params: [
    { key: 'a', label: 'Медный раствор, степень десяти (моль/л)', unit: '', color: RED, min: -3, max: 0, step: 1, value: 0 },
    { key: 'b', label: 'Цинковый раствор, степень десяти (моль/л)', unit: '', color: BLUE, min: -3, max: 0, step: 1, value: 0 },
  ],
  legend: [[YELLOW, 'электроны'], [GREEN, 'ионы в мостике']],

  makeTask() {
    const d = pick([-2, -1, 1, 2, 3]);
    return { text: `Элемент даёт напряжение ${ru(emf(d, 0), 2)} В при стандартных 1,10 В. Подбери концентрации растворов меди и цинка (в степенях десяти).`, fixed: {}, target: emf(d, 0), hint: `E=1{,}10+\\dfrac{0{,}059}{2}\\lg\\dfrac{[\\text{Cu}^{2+}]}{[\\text{Zn}^{2+}]}` };
  },

  formulas(p, task) {
    const law = `E=E^\\circ+\\dfrac{0{,}059}{2}\\lg\\dfrac{[\\text{Cu}^{2+}]}{[\\text{Zn}^{2+}]}`;
    if (task) return [law];
    return [law, `E=1{,}10+0{,}0296\\cdot(${red(n(p.a, 0))}-(${blue(n(p.b, 0))}))=${yellow(n(emf(p.a, p.b), 3))}\\,\\text{В}`];
  },

  duration: () => 4,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const now = clock0(t, clock);
    const cx = view.w / 2;
    const bw = Math.min(110, view.w * 0.22);
    const by = view.h / 2 - 20;
    const bh = Math.min(120, view.h * 0.34);
    const xl = cx - bw - 34;
    const xr = cx + 34;
    vessel(view, xl, by, bw, bh, '#a9b8ff', 0.7, now, 1, 1);
    vessel(view, xr, by, bw, bh, '#7cc4ff', 0.7, now, 1, 1);
    slab(view, xl + bw / 2 - 7, by - 12, 14, bh * 0.85, '#9aa6c9', 3);
    slab(view, xr + bw / 2 - 7, by - 12, 14, bh * 0.85, '#d98a52', 3);
    text(view, 'Zn', xl + bw / 2, by + bh + 20, '#c9d2e8');
    text(view, 'Cu', xr + bw / 2, by + bh + 20, '#c9d2e8');
    // провод
    const wy = by - 50;
    line(view, xl + bw / 2, by - 12, xl + bw / 2, wy, '#c9d2e8', 2);
    line(view, xr + bw / 2, by - 12, xr + bw / 2, wy, '#c9d2e8', 2);
    line(view, xl + bw / 2, wy, xr + bw / 2, wy, '#c9d2e8', 2);
    slab(view, cx - 30, wy - 14, 60, 28, '#0e1428', 6);
    text(view, `${ru(emf(p.a, p.b), 2)} В`, cx, wy + 4, YELLOW);
    // мостик
    slab(view, xl + bw - 6, by + 8, xr - xl - bw + 12, 14, 'rgba(108,255,154,0.35)', 7);
    for (let i = 0; i < 5; i++) {
      const u = (i + (now * 0.4) % 1) / 5;
      dot(view, [xl + bw + u * (xr - xl - bw), by + 15], 3, GREEN);
      const x = xl + bw / 2 + (xr - xl) * ((i / 5 + now * 0.3) % 1);
      dot(view, [x, wy], 3.5, YELLOW);
    }
    hint(view, 'Электроны идут по проводу от цинка к меди');
    finish(view, task ? 'Подбери концентрации растворов' : `Напряжение ${ru(emf(p.a, p.b), 3)} В`);
  },

  judge(p, task) {
    const ok = Math.abs(emf(p.a, p.b) - task.target) < 0.005;
    return judged(ok, `Верно: ${ru(task.target, 2)} В.`, emf(p.a, p.b) > task.target ? 'Напряжение выше нужного.' : 'Напряжение ниже нужного.');
  },
};

// ——— Тепловой эффект реакции ———

const profile = (x: number, dH: number, Ea: number) => {
  // от 0 до 1: реагенты, пик, продукты
  const peak = Math.max(0, dH) + Ea * 0 + Ea;
  if (x < 0.5) return peak * Math.sin((x / 0.5) * (Math.PI / 2)) ** 2;
  return dH + (peak - dH) * Math.cos(((x - 0.5) / 0.5) * (Math.PI / 2)) ** 2;
};

export const energyProfile: Scene = {
  alive: false,
  section: 'Реакции',
  nav: 'Тепло реакции',
  title: 'Экзо- и эндотермические реакции',
  subtitle: 'Если продукты лежат ниже реагентов, реакция отдаёт тепло и греет окружение. Если выше — забирает тепло и охлаждает. Барьер Ea надо преодолеть в любом случае.',
  params: [
    { key: 'dH', label: 'Тепловой эффект ΔH', unit: 'кДж', color: RED, min: -100, max: 100, step: 10, value: -60 },
    { key: 'Ea', label: 'Барьер активации Ea', unit: 'кДж', color: YELLOW, min: 20, max: 150, step: 10, value: 80 },
  ],
  legend: [[YELLOW, 'энергия системы'], [RED, 'барьер']],

  makeTask() {
    const dH = pick([-60, -40, -20, 20, 40]);
    const Ea = pick([60, 80, 100, 120]);
    return { text: `Реакция имеет тепловой эффект ${dH > 0 ? '+' : '−'}${Math.abs(dH)} кДж. Обратная реакция должна иметь барьер ${Ea - dH} кДж. Подбери барьер активации прямой реакции.`, fixed: { dH }, target: Ea, hint: `E_{a,\\text{обр}}=E_a-\\Delta H` };
  },

  formulas(p, task) {
    const law = `\\Delta H=E_{\\text{прод}}-E_{\\text{реаг}},\\quad E_{a,\\text{обр}}=E_a-\\Delta H`;
    if (task) return [law];
    return [law, `E_{a,\\text{обр}}=${yellow(n(p.Ea, 0))}-(${red(n(p.dH, 0))})=${green(n(p.Ea - p.dH, 0))}\\,\\text{кДж}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, p.dH < 0 ? '#2a1612' : '#101c34', '#070b16', p.dH < 0 ? '#ff8a7a' : '#7cc4ff');
    const box = fullBox(view);
    const at = plot(view, box, [{ color: YELLOW, value: (x) => profile(x, p.dH, p.Ea) - 0 * x, width: 3 }], { xmin: 0, xmax: 1, ymin: Math.min(-110, p.dH - 60), ymax: Math.max(180, p.Ea + Math.max(0, p.dH) + 20), x: 'ход реакции', y: 'энергия, кДж' });
    line(view, ...at(0, 0), ...at(1, 0), 'rgba(255,255,255,0.3)', 1, [4, 4]);
    const r0 = at(0.04, 0);
    const r1 = at(0.96, p.dH);
    text(view, 'реагенты', r0[0] + 20, r0[1] - 10, '#c9d2e8', 'left');
    text(view, 'продукты', r1[0] - 20, r1[1] + (p.dH < 0 ? 22 : -10), '#c9d2e8', 'right');
    vector(view, at(0.93, 0), at(0.93, p.dH), p.dH < 0 ? RED : BLUE, '');
    text(view, `ΔH = ${ru(p.dH, 0)} кДж`, at(0.93, p.dH / 2)[0] - 10, at(0.93, p.dH / 2)[1], '#fff', 'right');
    mark(view, at(0.5, profile(0.5, p.dH, p.Ea)), RED);
    hint(view, p.dH < 0 ? 'Продукты ниже: энергия выделяется (экзотермическая)' : 'Продукты выше: энергия поглощается (эндотермическая)');
    finish(view, task ? 'Подбери барьер активации' : `${p.dH < 0 ? 'Экзотермическая' : 'Эндотермическая'} реакция, обратный барьер ${ru(p.Ea - p.dH, 0)} кДж`);
  },

  judge(p, task) {
    const ok = Math.abs(p.Ea - task.target) < 1;
    return judged(ok, `Верно: Ea = ${ru(task.target, 0)} кДж.`, p.Ea > task.target ? 'Барьер слишком высокий: у обратной реакции он тоже выше.' : 'Барьер слишком низкий: у обратной реакции он тоже ниже.');
  },
};

// ——— Закон Гесса ———

export const hess: Scene = {
  alive: false,
  section: 'Реакции',
  nav: 'Закон Гесса',
  title: 'Тепло не зависит от пути',
  subtitle: 'Тепловой эффект реакции равен одному и тому же числу, идёт ли она сразу или через промежуточные стадии. Поэтому эффекты стадий можно складывать, как ступеньки лестницы.',
  params: [
    { key: 'h1', label: 'Первая стадия A → B', unit: 'кДж', color: RED, min: -400, max: 0, step: 10, value: -110 },
    { key: 'h2', label: 'Вторая стадия B → C', unit: 'кДж', color: BLUE, min: -400, max: 0, step: 10, value: -280 },
  ],
  legend: [[RED, 'стадия A → B'], [BLUE, 'стадия B → C'], [YELLOW, 'прямой путь A → C']],

  makeTask() {
    const total = pick([-390, -300, -240, -200]);
    const h1 = pick([-110, -90, -60, -40]);
    return { text: `Реакция A → C напрямую даёт ${total} кДж, а первая стадия A → B даёт ${h1} кДж. Подбери тепловой эффект второй стадии B → C.`, fixed: { h1 }, target: total - h1, hint: `\\Delta H_{AC}=\\Delta H_{AB}+\\Delta H_{BC}` };
  },

  formulas(p, task) {
    const law = `\\Delta H_{AC}=\\Delta H_{AB}+\\Delta H_{BC}`;
    if (task) return [law];
    return [law, `${red(n(p.h1, 0))}+(${blue(n(p.h2, 0))})=${yellow(n(p.h1 + p.h2, 0))}\\,\\text{кДж}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const top = 70;
    const bot = view.h - 100;
    const total = p.h1 + p.h2;
    const lo = Math.min(0, p.h1, total);
    const scale = (bot - top) / Math.max(120, -lo);
    const y = (h: number) => top + (0 - h) * scale;
    const xa = view.w * 0.2;
    const xb = view.w * 0.5;
    const xc = view.w * 0.8;
    const w = 70;
    for (const [x, h, label] of [[xa, 0, 'A'], [xb, p.h1, 'B'], [xc, total, 'C']] as [number, number, string][]) {
      line(view, x - w / 2, y(h), x + w / 2, y(h), '#fff', 3);
      text(view, label, x, y(h) - 10, '#fff');
    }
    vector(view, [xa + w / 2 + 6, y(0)], [xb - w / 2 - 6, y(p.h1)], RED, '');
    vector(view, [xb + w / 2 + 6, y(p.h1)], [xc - w / 2 - 6, y(total)], BLUE, '');
    vector(view, [xa, y(0) + 8], [xa, y(total) - 8], YELLOW, '');
    text(view, `${ru(p.h1, 0)} кДж`, (xa + xb) / 2, (y(0) + y(p.h1)) / 2 - 12, RED);
    text(view, `${ru(p.h2, 0)} кДж`, (xb + xc) / 2, (y(p.h1) + y(total)) / 2 - 12, BLUE);
    text(view, `${ru(total, 0)} кДж`, xa + 8, (y(0) + y(total)) / 2, YELLOW, 'left');
    hint(view, 'Две маленькие ступеньки дают ту же глубину, что одна большая');
    finish(view, task ? 'Подбери эффект второй стадии' : `Сумма стадий ${ru(total, 0)} кДж`);
  },

  judge(p, task) {
    const ok = Math.abs(p.h2 - task.target) < 1;
    return judged(ok, `Верно: ${ru(task.target, 0)} кДж.`, 'Сумма двух стадий не равна эффекту прямой реакции.');
  },
};

// ——— Изомеры ———

type Iso = { name: string; bp: number; atoms: P[]; bonds: [number, number][] };
const zig = (k: number): P[] => Array.from({ length: k }, (_, i) => [i, i % 2 ? 0.5 : 0]);
const chain = (k: number): [number, number][] => Array.from({ length: k - 1 }, (_, i) => [i, i + 1]);
const ISOMERS: Iso[][] = [
  [
    { name: 'бутан', bp: -0.5, atoms: zig(4), bonds: chain(4) },
    { name: 'изобутан', bp: -11.7, atoms: [[0, 0.5], [1, 0], [2, 0.5], [1, -1]], bonds: [[0, 1], [1, 2], [1, 3]] },
  ],
  [
    { name: 'пентан', bp: 36.1, atoms: zig(5), bonds: chain(5) },
    { name: 'изопентан', bp: 27.7, atoms: [...zig(4), [1, 1.5]], bonds: [...chain(4), [1, 4]] },
    { name: 'неопентан', bp: 9.5, atoms: [[1, 0], [0, 0], [2, 0], [1, 1], [1, -1]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]] },
  ],
  [
    { name: 'гексан', bp: 68.7, atoms: zig(6), bonds: chain(6) },
    { name: '2-метилпентан', bp: 60.3, atoms: [...zig(5), [1, 1.5]], bonds: [...chain(5), [1, 5]] },
    { name: '3-метилпентан', bp: 63.3, atoms: [...zig(5), [2, -1]], bonds: [...chain(5), [2, 5]] },
    { name: '2,2-диметилбутан', bp: 49.7, atoms: [...zig(4), [0.4, 1.5], [1.6, 1.5]], bonds: [...chain(4), [1, 4], [1, 5]] },
    { name: '2,3-диметилбутан', bp: 58, atoms: [...zig(4), [1, 1.5], [2, -1]], bonds: [...chain(4), [1, 4], [2, 5]] },
  ],
];

export const isomers: Scene = {
  alive: false,
  section: 'Вещества',
  nav: 'Изомеры',
  title: 'Одинаковый состав — разное строение',
  subtitle: 'У алканов одной и той же формулы углеродный скелет можно собрать по-разному. Чем разветвлённее молекула, тем слабее притяжение между ними и тем ниже температура кипения.',
  params: [
    { key: 'C', label: 'Атомов углерода', unit: '', color: BLUE, min: 4, max: 6, step: 1, value: 5 },
    { key: 'i', label: 'Номер изомера', unit: '', color: YELLOW, min: 0, max: 4, step: 1, value: 0 },
  ],
  legend: [[BLUE, 'атом углерода'], [YELLOW, 'температура кипения']],

  makeTask() {
    const C = pick([4, 5, 6]);
    return { text: `Подбери число атомов углерода в алкане, у которого ровно ${ISOMERS[C - 4].length} структурных изомера.`, fixed: {}, target: C, hint: `\\text{C}_n\\text{H}_{2n+2}` };
  },

  formulas(p, task) {
    const law = `\\text{C}_n\\text{H}_{2n+2}`;
    if (task) return [law];
    const list = ISOMERS[Math.round(p.C) - 4];
    return [law, `\\text{C}_{${n(p.C, 0)}}\\text{H}_{${n(2 * p.C + 2, 0)}}:\\;${yellow(n(list.length, 0))}\\;\\text{изомеров}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const list = ISOMERS[Math.round(p.C) - 4];
    const iso = list[Math.min(Math.round(p.i), list.length - 1)];
    const s = Math.min(view.w / 7, 70);
    const xs = iso.atoms.map((a) => a[0]);
    const ys = iso.atoms.map((a) => a[1]);
    const cx = view.w / 2 - ((Math.min(...xs) + Math.max(...xs)) / 2) * s;
    const cy = view.h / 2 + ((Math.min(...ys) + Math.max(...ys)) / 2) * s;
    for (const [a, b] of iso.bonds) line(view, cx + iso.atoms[a][0] * s, cy - iso.atoms[a][1] * s, cx + iso.atoms[b][0] * s, cy - iso.atoms[b][1] * s, 'rgba(255,255,255,0.6)', 4);
    for (const a of iso.atoms) ball(view, [cx + a[0] * s, cy - a[1] * s], 13, '#7cc4ff');
    text(view, iso.name, view.w / 2, 52, '#fff');
    text(view, `кипит при ${ru(iso.bp, 1)} °C`, view.w / 2, view.h - 66, YELLOW);
    hint(view, 'Листай номер изомера: форма скелета меняет температуру кипения');
    finish(view, task ? 'Подбери число атомов углерода' : `Изомеров у C${Math.round(p.C)}: ${list.length}`);
  },

  judge(p, task) {
    const ok = Math.round(p.C) === task.target;
    return judged(ok, `Верно: C${task.target}.`, `У алкана C${Math.round(p.C)} изомеров ${ISOMERS[Math.round(p.C) - 4].length}, а нужно другое число.`);
  },
};

// ——— Полимеры ———

const MONO: [string, number][] = [['этилен', 28], ['винилхлорид', 62.5], ['стирол', 104]];

export const polymer: Scene = {
  alive: false,
  section: 'Вещества',
  nav: 'Полимеры',
  title: 'Цепочка из мономеров',
  subtitle: 'Полимер — это длинная молекула из множества одинаковых звеньев. Чем больше звеньев, тем больше молярная масса и прочнее материал.',
  params: [
    { key: 'n', label: 'Звеньев в цепи', unit: '', color: YELLOW, min: 2, max: 40, step: 1, value: 12 },
    { key: 'mono', label: 'Мономер (0 этилен, 1 винилхлорид, 2 стирол)', unit: '', color: BLUE, min: 0, max: 2, step: 1, value: 0 },
  ],
  legend: [[YELLOW, 'звено цепи']],

  makeTask() {
    const k = pick([10, 15, 20, 25, 30]);
    return { text: `Полиэтилен (звено 28 г/моль) имеет молярную массу ${ru(k * 28, 0)} г/моль. Сколько звеньев в цепи?`, fixed: { mono: 0 }, target: k, hint: `M=n\\cdot M_0` };
  },

  formulas(p, task) {
    const law = `M=n\\cdot M_0`;
    if (task) return [law];
    const m = MONO[Math.round(p.mono)];
    return [law, `M=${yellow(n(p.n, 0))}\\cdot${blue(n(m[1], 1))}=${green(n(p.n * m[1], 0))}\\,\\text{г/моль}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const m = MONO[Math.round(p.mono)];
    const N = Math.round(p.n);
    let pos: P = [60, view.h / 2];
    let ang = 0;
    const pts: P[] = [pos];
    const step = Math.min(30, (view.w - 120) / Math.sqrt(N + 4) / 1.4);
    for (let i = 1; i < N; i++) {
      ang += (hash(i + 3) - 0.5) * 1.8;
      const nx: P = [clamp(pos[0] + Math.cos(ang) * step, 40, view.w - 40), clamp(pos[1] + Math.sin(ang) * step, 60, view.h - 90)];
      if (nx[0] <= 40 || nx[0] >= view.w - 40) ang = Math.PI - ang;
      if (nx[1] <= 60 || nx[1] >= view.h - 90) ang = -ang;
      pts.push(nx);
      pos = nx;
    }
    stroke(view, pts, 'rgba(255,255,255,0.4)', 3);
    pts.forEach((q, i) => ball(view, q, 9, i % 2 ? '#ffd36a' : '#ffb347'));
    text(view, `${m[0]}, звеньев: ${N}`, view.w / 2, 46, '#fff');
    text(view, `M = ${ru(N * m[1], 0)} г/моль`, view.w / 2, view.h - 62, YELLOW);
    hint(view, 'Каждый шарик — одно звено; цепочка свернулась в клубок');
    finish(view, task ? 'Подбери число звеньев' : `Степень полимеризации ${N}`);
  },

  judge(p, task) {
    const ok = Math.round(p.n) === task.target;
    return judged(ok, `Верно: звеньев ${task.target}.`, Math.round(p.n) > task.target ? 'Цепь слишком длинная: масса больше.' : 'Цепь слишком короткая: масса меньше.');
  },
};

// ——— Окислительно-восстановительные реакции ———

const METALS = ['Zn', 'Fe', 'Cu', 'Ag'];

export const redox: Scene = {
  alive: true,
  section: 'Реакции',
  nav: 'Ряд активности металлов',
  title: 'Металл в чужом растворе',
  subtitle: 'Более активный металл вытесняет менее активный из раствора его соли: он отдаёт электроны, а ионы другого металла их забирают и оседают на пластинке.',
  params: [
    { key: 'me', label: 'Пластинка (0 Zn, 1 Fe, 2 Cu, 3 Ag)', unit: '', color: YELLOW, min: 0, max: 3, step: 1, value: 0 },
    { key: 'sol', label: 'Раствор (0 Zn, 1 Fe, 2 Cu, 3 Ag)', unit: '', color: BLUE, min: 0, max: 3, step: 1, value: 2 },
  ],
  legend: [[YELLOW, 'пластинка'], [GREEN, 'электроны'], [RED, 'осевший металл']],

  makeTask() {
    const go = pick([true, false]);
    const me = go ? pick([0, 1, 2]) : pick([1, 2, 3]);
    return { text: `Пластинка из металла ${METALS[me]} опущена в раствор соли другого металла. Подбери раствор, в котором ${go ? 'реакция пойдёт' : 'реакция не пойдёт'}.`, fixed: { me }, target: go ? 1 : 0, hint: `\\text{Zn}>\\text{Fe}>\\text{Cu}>\\text{Ag}` };
  },

  formulas(p, task) {
    const law = `\\text{Zn}>\\text{Fe}>\\text{Cu}>\\text{Ag}\\quad(\\text{активность})`;
    if (task) return [law];
    const go = p.me < p.sol;
    return [law, go ? `\\text{${METALS[Math.round(p.me)]}}+\\text{${METALS[Math.round(p.sol)]}}^{n+}\\to\\text{${METALS[Math.round(p.me)]}}^{n+}+\\text{${METALS[Math.round(p.sol)]}}` : `\\text{реакции нет}`];
  },

  duration: () => 1,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const go = p.me < p.sol;
    const now = clock0(t, clock);
    const cx = view.w / 2;
    const w = Math.min(190, view.w * 0.5);
    const top = 70;
    const h = Math.min(190, view.h - 170);
    const solColors = ['#d7e6ff', '#c9ffd0', '#7cc4ff', '#e8eefc'];
    vessel(view, cx - w / 2, top, w, h, solColors[Math.round(p.sol)], 0.78, now, 1, 1.2);
    const mc = ['#9aa6c9', '#8a8f9e', '#d98a52', '#e8eefc'];
    slab(view, cx - 9, top - 20, 18, h * 0.9, mc[Math.round(p.me)], 3);
    if (go) {
      for (let i = 0; i < 14; i++) dot(view, [cx - 14 + hash(i) * 28, top + 40 + hash(i + 9) * (h * 0.5)], 2.6, mc[Math.round(p.sol)], 0.95);
      for (let i = 0; i < 4; i++) dot(view, [cx + 20 + ((now * 20 + i * 12) % 40), top + 70 + i * 16], 3, GREEN);
    }
    text(view, `${METALS[Math.round(p.me)]} | ${METALS[Math.round(p.sol)]}²⁺`, cx, top + h + 28, '#c9d2e8');
    hint(view, go ? 'Пластинка активнее: реакция идёт, на ней оседает металл' : 'Пластинка не активнее металла раствора: ничего не происходит');
    finish(view, task ? 'Подбери раствор под условие' : go ? 'Реакция идёт: активный металл вытесняет менее активный' : 'Реакции нет');
  },

  judge(p, task) {
    const go = p.me < p.sol;
    if (p.me === p.sol) return judged(false, 'Верно.', 'Нужен раствор соли другого металла.');
    return judged(go === (task.target === 1), 'Верно.', go ? 'Здесь реакция идёт.' : 'Здесь реакция не идёт.');
  },
};

// ——— Коррозия железа ———

const rustRate = (h: number, salt: number, coat: number) => (h / 100) * (1 + 0.5 * salt) * (coat > 0.5 ? 0.1 : 1);

export const corrosion: Scene = {
  alive: false,
  section: 'Реакции',
  nav: 'Коррозия железа',
  title: 'Почему ржавеют гвозди',
  subtitle: 'Железо ржавеет только при влаге и кислороде. Соль ускоряет процесс, а защитное покрытие закрывает металл от воды и воздуха.',
  params: [
    { key: 'h', label: 'Влажность', unit: '%', color: BLUE, min: 0, max: 100, step: 10, value: 50 },
    { key: 'salt', label: 'Соль в воде', unit: '%', color: YELLOW, min: 0, max: 3, step: 1, value: 0 },
    { key: 'coat', label: 'Покрытие (1 — есть)', unit: '', color: GREEN, min: 0, max: 1, step: 1, value: 0 },
  ],
  legend: [[RED, 'ржавчина']],

  makeTask() {
    const s = pick([1, 2, 3]);
    return { text: `При влажности 50 % и без покрытия скорость ржавления составила ${ru(rustRate(50, s, 0) * 100, 0)} % от скорости при влажности 100 % без соли. Сколько процентов соли в воде?`, fixed: { h: 50, coat: 0 }, target: s, hint: `v\\sim h\\,(1+0{,}5\\,c)` };
  },

  formulas(p, task) {
    const law = `v\\propto h\\cdot(1+0{,}5\\,c)\\cdot k_{\\text{покр}}`;
    if (task) return [law];
    return [law, `v=${red(n(rustRate(p.h, p.salt, p.coat) * 100, 0))}\\,\\%\\;\\text{от условного максимума}`];
  },

  duration: () => 5,

  draw(view, p, t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const v = rustRate(p.h, p.salt, p.coat);
    const prog = t > 0 ? Math.min(1, t / 4) : 1;
    const level = clamp(v * 0.8 * prog, 0, 1);
    const cx = view.w / 2;
    const top = 76;
    const len = Math.min(220, view.h - 190);
    slab(view, cx - 11, top, 22, len, p.coat > 0.5 ? '#6fa86f' : '#9aa6c9', 4);
    slab(view, cx - 22, top - 12, 44, 14, p.coat > 0.5 ? '#6fa86f' : '#9aa6c9', 4);
    for (let i = 0; i < Math.round(level * 120); i++) dot(view, [cx - 14 + hash(i) * 28, top + 4 + hash(i + 400) * len * 0.96], 2.6, '#c8552d', 0.8);
    text(view, `ржавчина ${ru(level * 100, 0)} %`, cx, top + len + 30, RED);
    hint(view, 'Нажми «Запустить»: ржавчина покрывает гвоздь со временем');
    finish(view, task ? 'Подбери концентрацию соли' : `Скорость ржавления ${ru(v * 100, 0)} %`);
  },

  judge(p, task) {
    const ok = Math.round(p.salt) === task.target;
    return judged(ok, `Верно: ${task.target} % соли.`, Math.round(p.salt) > task.target ? 'Соли слишком много: ржавчина шла бы быстрее.' : 'Соли слишком мало: ржавчина шла бы медленнее.');
  },
};

// ——— Закон сохранения массы ———

export const lavoisier: Scene = {
  alive: false,
  section: 'Реакции',
  nav: 'Закон Лавуазье',
  title: 'Масса до и после реакции',
  subtitle: 'При сгорании магния он соединяется с кислородом воздуха. В закрытом сосуде общая масса остаётся прежней, а в открытом растёт масса остатка: кислород прибавился.',
  params: [
    { key: 'm', label: 'Магния сжигают', unit: 'г', color: YELLOW, min: 1, max: 10, step: 1, value: 3 },
    { key: 'closed', label: 'Сосуд закрыт (1 — да)', unit: '', color: BLUE, min: 0, max: 1, step: 1, value: 1 },
  ],
  legend: [[YELLOW, 'магний'], [RED, 'оксид магния']],

  makeTask() {
    const m = pick([3, 5, 6, 8]);
    return { text: `После сгорания магния в открытой чашке получили ${ru(m * 1.658, 1)} г оксида магния MgO. Сколько граммов магния сожгли? Соотношение масс в оксиде: на 24,3 г Mg приходится 16 г кислорода.`, fixed: { closed: 0 }, target: m, hint: `m_{\\text{MgO}}=m_{\\text{Mg}}\\cdot\\dfrac{40{,}3}{24{,}3}` };
  },

  formulas(p, task) {
    const law = `m_{\\text{до}}=m_{\\text{после}}\\;\\;(\\text{в замкнутой системе})`;
    if (task) return [law];
    return [law, `2\\,\\text{Mg}+\\text{O}_2\\to2\\,\\text{MgO},\\quad m_{\\text{MgO}}=${red(n(p.m * 1.658, 1))}\\,\\text{г}`];
  },

  duration: () => 3,

  draw(view, p, t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const burnt = t > 0 ? t > 1.6 : false;
    const closed = p.closed > 0.5;
    const cx = view.w / 2;
    const base = view.h - 100;
    slab(view, cx - 90, base, 180, 12, '#8d9ac8', 5);
    const before = p.m;
    const after = burnt ? p.m * 1.658 : p.m;
    const mass = closed || burnt ? p.m * 1.658 : p.m;
    slab(view, cx - 40, base - 90, 80, 90, 'rgba(124,196,255,0.14)', 12);
    if (closed) slab(view, cx - 46, base - 100, 92, 12, '#8d9ac8', 4);
    dot(view, [cx, base - 12], 8 + after * 1.5, burnt ? '#e8eefc' : YELLOW);
    if (burnt) for (let i = 0; i < 8; i++) dot(view, [cx - 30 + hash(i) * 60, base - 20 - hash(i + 9) * 50], 2, '#ffd36a', 0.7);
    text(view, `${ru(mass, 1)} г на весах`, cx, base + 38, '#fff');
    text(view, burnt ? `Mg ${ru(before, 0)} г → MgO ${ru(after, 1)} г` : `Mg ${ru(before, 0)} г`, cx, 52, YELLOW);
    hint(view, closed ? 'В закрытом сосуде масса системы не меняется' : 'Нажми «Запустить»: остаток тяжелеет — к нему присоединился кислород');
    finish(view, task ? 'Подбери массу магния' : closed ? 'Закрытый сосуд: сумма масс сохранилась' : `Масса остатка выросла на ${ru(p.m * 0.658, 1)} г`);
  },

  judge(p, task) {
    const ok = Math.abs(p.m - task.target) < 0.5;
    return judged(ok, `Верно: ${ru(task.target, 0)} г магния.`, p.m > task.target ? 'Магния взяли больше: оксида вышло бы больше.' : 'Магния взяли меньше: оксида вышло бы меньше.');
  },
};

// ——— Периодические тенденции ———

const SYM = ['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar'];
const PROP: number[][] = [
  [152, 112, 85, 70, 65, 60, 50, 38, 186, 160, 143, 118, 110, 103, 99, 71],
  [0.98, 1.57, 2.04, 2.55, 3.04, 3.44, 3.98, 0, 0.93, 1.31, 1.61, 1.9, 2.19, 2.58, 3.16, 0],
  [5.39, 9.32, 8.3, 11.26, 14.53, 13.62, 17.42, 21.56, 5.14, 7.65, 5.99, 8.15, 10.49, 10.36, 12.97, 15.76],
];
const PNAME = ['радиус атома, пм', 'электроотрицательность', 'энергия ионизации, эВ'];

export const trends: Scene = {
  alive: false,
  section: 'Атомы',
  nav: 'Периодические тенденции',
  title: 'Свойства по периоду',
  subtitle: 'В периоде слева направо заряд ядра растёт, электроны сильнее притягиваются, поэтому атом сжимается, а электроотрицательность и энергия ионизации растут.',
  params: [
    { key: 'z', label: 'Элемент по номеру (3 Li … 18 Ar)', unit: '', color: YELLOW, min: 3, max: 18, step: 1, value: 11 },
    { key: 'prop', label: 'Свойство (0 радиус, 1 электроотрицательность, 2 ионизация)', unit: '', color: BLUE, min: 0, max: 2, step: 1, value: 0 },
  ],
  legend: [[YELLOW, 'выбранный элемент']],

  makeTask() {
    const o = pick([[0, 11, 'наибольший радиус атома среди элементов 3 периода (от Na до Ar)'], [1, 9, 'наибольшая электроотрицательность среди элементов 2 периода (от Li до F)'], [2, 18, 'наибольшая энергия ионизации среди элементов 3 периода (от Na до Ar)'], [0, 9, 'наименьший радиус атома среди элементов 2 периода (от Li до F)']] as [number, number, string][]);
    return { text: `Найди элемент, у которого ${o[2]}.`, fixed: { prop: o[0] }, target: o[1], hint: `Z\\uparrow\\Rightarrow r\\downarrow` };
  },

  formulas(p, task) {
    const law = `Z_{\\text{эфф}}\\uparrow\\;\\Rightarrow\\;r\\downarrow,\\;\\chi\\uparrow,\\;I\\uparrow`;
    if (task) return [law];
    const i = Math.round(p.z) - 3;
    return [law, `\\text{${SYM[i]}}:\\;${yellow(n(PROP[Math.round(p.prop)][i], 2))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const box = fullBox(view);
    const prop = Math.round(p.prop);
    const data = PROP[prop];
    const max = Math.max(...data) * 1.1;
    const w = (box.w - 30) / 16;
    for (let i = 0; i < 16; i++) {
      const h = (data[i] / max) * (box.h - 90);
      const x = box.x + 15 + i * w;
      const sel = Math.round(p.z) - 3 === i;
      slab(view, x + 2, box.y + box.h - 40 - h, w - 4, Math.max(2, h), sel ? YELLOW : 'rgba(124,140,255,0.5)', 3);
      text(view, SYM[i], x + w / 2, box.y + box.h - 22, sel ? YELLOW : '#c9d2e8');
    }
    line(view, box.x + 15 + 8 * w, box.y + 20, box.x + 15 + 8 * w, box.y + box.h - 30, 'rgba(255,255,255,0.3)', 1, [4, 4]);
    text(view, PNAME[prop], view.w / 2, box.y + 14, '#fff');
    const i = Math.round(p.z) - 3;
    text(view, `${SYM[i]}: ${ru(data[i], 2)}`, view.w / 2, box.y + 36, YELLOW);
    hint(view, 'Пунктир отделяет второй период от третьего');
    finish(view, task ? 'Найди нужный элемент' : SYM[i]);
  },

  judge(p, task) {
    const ok = Math.round(p.z) === task.target;
    return judged(ok, `Верно: ${SYM[task.target - 3]}.`, `Это ${SYM[Math.round(p.z) - 3]}, а нужен другой элемент.`);
  },
};

export const pack7Scenes: Scene[] = [ionic, polarity, vsepr, solubility, graham, galvanic, energyProfile, hess, isomers, polymer, redox, corrosion, lavoisier, trends];
void PURPLE;
void ring;
void green;
void mark;
void ease;
