// Восьмая пачка: биология. Клетка, дыхание и АТФ, мейоз, дигибридное скрещивание, группы крови, наследование,
// сцепленное с полом, круговорот углерода, рефлекторная дуга, глюкоза, лактозный оперон, CRISPR, бактериофаг,
// устойчивость к антибиотикам.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { ball, glow } from './chem-art.ts';
import { stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, split, stage, type Rect } from './kit.ts';
import { slab } from './pack2.ts';

const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const clock0 = (t: number, clock: number) => (t > 0 ? t : clock);
const fullBox = (view: { w: number; h: number }): Rect => ({ x: 12, y: 28, w: view.w - 24, h: view.h - 68 });
const ell = (view: { ctx: CanvasRenderingContext2D }, x: number, y: number, rx: number, ry: number, rot: number, fill: string, edge?: string) => {
  view.ctx.fillStyle = fill;
  view.ctx.beginPath();
  view.ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
  view.ctx.fill();
  if (edge) {
    view.ctx.strokeStyle = edge;
    view.ctx.lineWidth = 1.5;
    view.ctx.stroke();
  }
};

// ——— Строение клетки ———

const ORGS: { name: string; animal: boolean; plant: boolean; about: string }[] = [
  { name: 'ядро', animal: true, plant: true, about: 'хранит ДНК' },
  { name: 'митохондрия', animal: true, plant: true, about: 'вырабатывает АТФ при дыхании' },
  { name: 'хлоропласт', animal: false, plant: true, about: 'идёт фотосинтез' },
  { name: 'вакуоль', animal: false, plant: true, about: 'хранит воду и соки' },
  { name: 'клеточная стенка', animal: false, plant: true, about: 'твёрдый каркас из целлюлозы' },
  { name: 'рибосома', animal: true, plant: true, about: 'собирает белки' },
  { name: 'аппарат Гольджи', animal: true, plant: true, about: 'упаковывает и отправляет вещества' },
  { name: 'лизосома', animal: true, plant: false, about: 'переваривает ненужное' },
];

export const cell: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'Строение клетки',
  title: 'Растительная и животная клетка',
  subtitle: 'У всех клеток есть ядро, митохондрии и рибосомы, но растительная ещё имеет стенку, хлоропласты и большую вакуоль, а животная — лизосомы.',
  params: [
    { key: 'plant', label: 'Клетка растения (1 — да)', unit: '', color: GREEN, min: 0, max: 1, step: 1, value: 1 },
    { key: 'org', label: 'Органоид (номер)', unit: '', color: YELLOW, min: 0, max: 7, step: 1, value: 0 },
  ],
  legend: [[YELLOW, 'выбранный органоид']],

  makeTask() {
    const o = pick([0, 1, 2, 3, 6, 7]);
    return { text: `Найди органоид, у которого такая роль: ${ORGS[o].about}. Подбери тип клетки и номер органоида.`, fixed: {}, target: o, hint: `\\text{ядро}=0,\\;\\text{митохондрия}=1,\\;\\dots` };
  },

  formulas(p, task) {
    const law = `\\text{клетка}=\\text{мембрана}+\\text{цитоплазма}+\\text{органоиды}`;
    if (task) return [law];
    return [law, `\\text{органоид }${yellow(n(p.org, 0))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const plant = p.plant > 0.5;
    const cx = view.w / 2;
    const cy = view.h / 2 - 6;
    const rx = Math.min(view.w * 0.4, 230);
    const ry = Math.min(view.h * 0.34, 150);
    const sel = Math.round(p.org);
    const mark1 = (i: number) => (i === sel ? YELLOW : undefined);
    if (plant) ell(view, cx, cy, rx + 8, ry + 8, 0, 'rgba(140,200,100,0.28)', mark1(4) ?? '#7ccf6a');
    ell(view, cx, cy, rx, ry, 0, plant ? 'rgba(124,255,196,0.1)' : 'rgba(255,170,150,0.12)', '#c9d2e8');
    if (plant) ell(view, cx + rx * 0.3, cy + ry * 0.2, rx * 0.4, ry * 0.5, 0.2, 'rgba(124,196,255,0.25)', mark1(3) ?? '#7cc4ff');
    ell(view, cx - rx * 0.4, cy - ry * 0.1, rx * 0.2, rx * 0.2, 0, 'rgba(169,156,255,0.5)', mark1(0) ?? '#a99cff');
    ell(view, cx - rx * 0.4, cy - ry * 0.1, rx * 0.07, rx * 0.07, 0, '#6b5bd6');
    ell(view, cx + rx * 0.05, cy - ry * 0.55, rx * 0.12, ry * 0.12, 0.4, 'rgba(255,138,122,0.7)', mark1(1) ?? '#ff8a7a');
    ell(view, cx - rx * 0.05, cy + ry * 0.5, rx * 0.11, ry * 0.11, -0.3, 'rgba(255,138,122,0.7)', mark1(1) ?? '#ff8a7a');
    if (plant) {
      ell(view, cx + rx * 0.5, cy - ry * 0.5, rx * 0.14, ry * 0.1, -0.2, 'rgba(108,255,154,0.65)', mark1(2) ?? '#6cff9a');
      ell(view, cx - rx * 0.55, cy + ry * 0.5, rx * 0.14, ry * 0.1, 0.3, 'rgba(108,255,154,0.65)', mark1(2) ?? '#6cff9a');
    } else {
      ell(view, cx + rx * 0.5, cy + ry * 0.35, rx * 0.07, rx * 0.07, 0, 'rgba(255,224,102,0.6)', mark1(7) ?? '#ffe066');
      ell(view, cx + rx * 0.62, cy - ry * 0.3, rx * 0.06, rx * 0.06, 0, 'rgba(255,224,102,0.6)', mark1(7) ?? '#ffe066');
    }
    for (let i = 0; i < 8; i++) dot(view, [cx - rx * 0.1 + hash(i) * rx * 0.5, cy + ry * 0.05 + hash(i + 9) * ry * 0.3], 2.2, sel === 5 ? YELLOW : '#c9d2e8');
    for (let i = 0; i < 3; i++) ell(view, cx - rx * 0.55 + i * 6, cy + ry * 0.2 + i * 4, rx * 0.08, 3, 0.2, 'rgba(255,224,102,0.35)', sel === 6 ? YELLOW : '#c9b95a');
    const o = ORGS[sel];
    const present = plant ? o.plant : o.animal;
    text(view, present ? `${o.name}: ${o.about}` : `${o.name}: в такой клетке нет`, view.w / 2, view.h - 64, present ? YELLOW : RED);
    hint(view, 'Листай номер органоида: он подсвечивается жёлтым');
    finish(view, task ? 'Найди органоид и тип клетки' : plant ? 'Клетка растения' : 'Клетка животного');
  },

  judge(p, task) {
    const o = ORGS[Math.round(p.org)];
    const present = p.plant > 0.5 ? o.plant : o.animal;
    const ok = Math.round(p.org) === task.target && present;
    return judged(ok, `Верно: ${ORGS[task.target].name}.`, !present ? 'Такого органоида в этой клетке нет.' : 'У этого органоида другая роль.');
  },
};

// ——— Клеточное дыхание ———

const atpOf = (g: number, o2: boolean) => g * (o2 ? 30 : 2);

export const respiration: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'Клеточное дыхание',
  title: 'Сколько энергии даёт глюкоза',
  subtitle: 'Без кислорода клетка получает от глюкозы всего 2 молекулы АТФ при гликолизе. С кислородом митохондрии доводят выход примерно до 30.',
  params: [
    { key: 'g', label: 'Молекул глюкозы', unit: '', color: YELLOW, min: 1, max: 6, step: 1, value: 2 },
    { key: 'o2', label: 'Кислород есть (1 — да)', unit: '', color: BLUE, min: 0, max: 1, step: 1, value: 1 },
  ],
  legend: [[YELLOW, 'АТФ'], [BLUE, 'кислород']],

  makeTask() {
    const o2 = pick([0, 1]);
    const g = pick([2, 3, 4, 5]);
    return { text: `Клетка ${o2 ? 'дышит с кислородом' : 'получает энергию без кислорода'} и получила ${atpOf(g, o2 === 1)} АТФ. Сколько молекул глюкозы она потратила?`, fixed: { o2 }, target: g, hint: o2 ? `\\text{C}_6\\text{H}_{12}\\text{O}_6\\to\\approx30\\,\\text{АТФ}` : `\\text{C}_6\\text{H}_{12}\\text{O}_6\\to2\\,\\text{АТФ}` };
  },

  formulas(p, task) {
    const law = `\\text{C}_6\\text{H}_{12}\\text{O}_6+6\\,\\text{O}_2\\to6\\,\\text{CO}_2+6\\,\\text{H}_2\\text{O}+\\approx30\\,\\text{АТФ}`;
    if (task) return [law];
    return [law, `\\text{АТФ}=${yellow(n(atpOf(p.g, p.o2 > 0.5), 0))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const o2 = p.o2 > 0.5;
    const stages: [string, number][] = [['гликолиз', 2], ['цикл Кребса', 2], ['цепь переноса', 26]];
    const cw = (view.w - 60) / 3;
    const sm = view.h < 400 ? 18 : 0;
    stages.forEach(([name, atp], i) => {
      const x = 20 + i * (cw + 10);
      const on = i === 0 || o2;
      slab(view, x, 66 - sm, cw, 120 - sm * 1.5, on ? 'rgba(255,211,106,0.12)' : 'rgba(255,255,255,0.04)', 10);
      text(view, name, x + cw / 2, 88 - sm, on ? '#fff' : 'rgba(255,255,255,0.35)');
      const count = on ? atp * p.g : 0;
      for (let k = 0; k < Math.min(count, 26); k++) dot(view, [x + 14 + (k % 9) * ((cw - 28) / 8), 116 - sm + Math.floor(k / 9) * (sm ? 13 : 18)], sm ? 4 : 5, YELLOW);
      text(view, `${count}`, x + cw / 2, 176 - sm * 2.2, on ? YELLOW : 'rgba(255,255,255,0.3)');
      if (i < 2) text(view, '→', x + cw + 5, 130 - sm, '#c9d2e8');
    });
    text(view, `всего АТФ: ${atpOf(p.g, o2)}`, view.w / 2, 232 - sm * 2.5, YELLOW);
    text(view, o2 ? 'кислород есть: работают митохондрии' : 'кислорода нет: идёт только гликолиз', view.w / 2, 262 - sm * 3.2, o2 ? BLUE : RED);
    hint(view, 'Три стадии слева направо; без кислорода работает только первая');
    finish(view, task ? 'Подбери число молекул глюкозы' : `Молекул глюкозы: ${p.g}, АТФ: ${atpOf(p.g, o2)}`);
  },

  judge(p, task) {
    const ok = Math.round(p.g) === task.target;
    return judged(ok, `Верно: молекул глюкозы ${task.target}.`, `При таком числе получилось бы ${atpOf(p.g, p.o2 > 0.5)} АТФ.`);
  },
};

// ——— Мейоз и число гамет ———

export const meiosis: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'Мейоз',
  title: 'Сколько разных гамет может дать организм',
  subtitle: 'Каждая пара хромосом расходится независимо, поэтому число сочетаний растёт как 2ⁿ. Кроссинговер, обмен участками между гомологами, увеличивает разнообразие ещё больше.',
  params: [
    { key: 'n', label: 'Пар хромосом', unit: '', color: YELLOW, min: 1, max: 6, step: 1, value: 3 },
    { key: 'co', label: 'Кроссинговер (1 — да)', unit: '', color: RED, min: 0, max: 1, step: 1, value: 0 },
  ],
  legend: [[RED, 'от матери'], [BLUE, 'от отца']],

  makeTask() {
    const k = pick([2, 3, 4, 5]);
    return { text: `Без кроссинговера число типов гамет организма равно ${2 ** k}. Сколько пар хромосом у него?`, fixed: { co: 0 }, target: k, hint: `N=2^n` };
  },

  formulas(p, task) {
    const law = `N=2^{n}`;
    if (task) return [law];
    return [law, `N=2^{${yellow(n(p.n, 0))}}=${green(n(2 ** p.n, 0))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const N = Math.round(p.n);
    const co = p.co > 0.5;
    const small = view.h < 400;
    const ch = small ? 50 : 90;
    const top = small ? 52 : 70;
    const gap = (view.w - 80) / N;
    for (let i = 0; i < N; i++) {
      const x = 56 + i * gap + gap / 2 - 28;
      for (const [dx, col] of [[0, RED], [14, BLUE]] as [number, string][]) {
        slab(view, x + dx, top, 9, ch, col, 4);
        slab(view, x + dx - 3, top + ch / 2 - 3, 15, 6, 'rgba(255,255,255,0.35)', 3);
        if (co && i === 0) slab(view, x + dx, top + 8, 9, ch * 0.27, dx ? RED : BLUE, 3);
      }
    }
    text(view, 'пары гомологичных хромосом', view.w / 2, top - 14, '#c9d2e8');
    const total = 2 ** N;
    const shown = Math.min(total, 32);
    const gw = (view.w - 60) / Math.min(shown, 16);
    for (let k = 0; k < shown; k++) {
      const x = 30 + (k % 16) * gw + gw / 2;
      const y = top + ch + 36 + Math.floor(k / 16) * (small ? 18 : 28);
      for (let b = 0; b < Math.min(N, 5); b++) dot(view, [x - 8 + (b % 3) * 6, y - 4 + Math.floor(b / 3) * 7], 2.4, (k >> b) & 1 ? BLUE : RED);
    }
    text(view, co ? `гамет больше, чем ${total}` : `разных гамет: ${total}`, view.w / 2, top + ch + 36 + Math.ceil(shown / 16) * (small ? 18 : 28) + (small ? 2 : 10), YELLOW);
    hint(view, 'Каждая точка внизу — вариант выбора по одной хромосоме из пары');
    finish(view, task ? 'Подбери число пар хромосом' : co ? 'Кроссинговер даёт ещё больше сочетаний' : `2 в степени ${N} равно ${total}`);
  },

  judge(p, task) {
    const ok = Math.round(p.n) === task.target;
    return judged(ok, `Верно: пар ${task.target}.`, `Пар: ${Math.round(p.n)}, типов гамет: ${2 ** Math.round(p.n)}.`);
  },
};

// ——— Дигибридное скрещивание ———

const GAM = ['AB', 'Ab', 'aB', 'ab'];
const geno = (idx: number) => {
  const r = GAM[Math.floor(idx / 4)];
  const c = GAM[idx % 4];
  const A = (r[0] === 'A' ? 1 : 0) + (c[0] === 'A' ? 1 : 0);
  const B = (r[1] === 'B' ? 1 : 0) + (c[1] === 'B' ? 1 : 0);
  return { A, B, name: `${['aa', 'Aa', 'AA'][A]}${['bb', 'Bb', 'BB'][B]}`, yellowSeed: A > 0, smooth: B > 0 };
};
const PHEN = ['жёлтые гладкие', 'жёлтые морщинистые', 'зелёные гладкие', 'зелёные морщинистые'];
const phen = (idx: number) => {
  const g = geno(idx);
  return (g.yellowSeed ? 0 : 2) + (g.smooth ? 0 : 1);
};

export const dihybrid: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'Дигибридное скрещивание',
  title: 'Решётка Пеннета 4 × 4',
  subtitle: 'Два гена наследуются независимо. При скрещивании двух двойных гетерозигот в потомстве получается расщепление 9 : 3 : 3 : 1.',
  params: [{ key: 'idx', label: 'Клетка решётки (номер)', unit: '', color: YELLOW, min: 0, max: 15, step: 1, value: 0 }],
  legend: [[YELLOW, 'жёлтые гладкие'], [GREEN, 'зелёные гладкие']],

  makeTask() {
    const k = pick([0, 1, 2, 3]);
    return { text: `Найди клетку решётки Пеннета, где семена ${PHEN[k]}. Жёлтый цвет и гладкая форма доминантны.`, fixed: {}, target: k, hint: `9:3:3:1` };
  },

  formulas(p, task) {
    const law = `AaBb\\times AaBb\\;\\Rightarrow\\;9:3:3:1`;
    if (task) return [law];
    const g = geno(Math.round(p.idx));
    return [law, `\\text{генотип }${yellow(g.name)}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const s = Math.min((view.w - 100) / 5, (view.h - 120) / 5, 62);
    const x0 = (view.w - s * 5) / 2;
    const y0 = 50;
    for (let i = 0; i < 4; i++) {
      text(view, GAM[i], x0 + s * (i + 1.5), y0 + s * 0.55, '#c9d2e8');
      text(view, GAM[i], x0 + s * 0.5, y0 + s * (i + 1.5) + 5, '#c9d2e8');
    }
    const sel = Math.round(p.idx);
    for (let k = 0; k < 16; k++) {
      const r = Math.floor(k / 4);
      const c = k % 4;
      const g = geno(k);
      const x = x0 + s * (c + 1);
      const y = y0 + s * (r + 1);
      slab(view, x + 2, y + 2, s - 4, s - 4, k === sel ? 'rgba(255,224,102,0.3)' : 'rgba(255,255,255,0.05)', 5);
      const col = g.yellowSeed ? '#ffe066' : '#7cdf6a';
      if (g.smooth) dot(view, [x + s / 2, y + s / 2 - 5], s * 0.2, col);
      else ell(view, x + s / 2, y + s / 2 - 5, s * 0.2, s * 0.17, 0.5, col, '#6b5a20');
      text(view, g.name, x + s / 2, y + s - 10, k === sel ? YELLOW : 'rgba(255,255,255,0.6)');
    }
    text(view, `${PHEN[phen(sel)]}`, view.w / 2, y0 + s * 5 + 28, YELLOW);
    hint(view, 'Строки и столбцы — гаметы родителей, клетки — потомки');
    finish(view, task ? 'Найди нужное потомство' : 'Расщепление 9 : 3 : 3 : 1');
  },

  judge(p, task) {
    const ok = phen(Math.round(p.idx)) === task.target;
    return judged(ok, `Верно: ${PHEN[task.target]}.`, `Здесь семена ${PHEN[phen(Math.round(p.idx))]}.`);
  },
};

// ——— Группы крови ———

const GROUPS = ['0 (I)', 'A (II)', 'B (III)', 'AB (IV)'];
const ANT: Record<number, string[]> = { 0: [], 1: ['A'], 2: ['B'], 3: ['A', 'B'] };
const compatible = (donor: number, rec: number) => ANT[donor].every((a) => ANT[rec].includes(a));

export const blood: Scene = {
  alive: false,
  section: 'Человек',
  nav: 'Группы крови',
  title: 'Переливание: кому чья кровь подойдёт',
  subtitle: 'На эритроцитах бывают антигены A и B. В плазме есть антитела против тех, которых нет у самого человека. Чужие антигены слипаются с антителами, и переливание становится опасным.',
  params: [
    { key: 'd', label: 'Донор (0 — O, 1 — A, 2 — B, 3 — AB)', unit: '', color: RED, min: 0, max: 3, step: 1, value: 0 },
    { key: 'r', label: 'Реципиент (0 — O, 1 — A, 2 — B, 3 — AB)', unit: '', color: BLUE, min: 0, max: 3, step: 1, value: 1 },
  ],
  legend: [[RED, 'антиген A'], [BLUE, 'антиген B']],

  makeTask() {
    const r = pick([1, 2, 3]);
    return { text: `Реципиент имеет группу ${GROUPS[r]}. Подбери донора другой группы, кровь которого ему подойдёт.`, fixed: { r }, target: r, hint: `\\text{антиген донора}\\not\\leftrightarrow\\text{антитело реципиента}` };
  },

  formulas(p, task) {
    const law = `\\text{слипание}=\\text{антиген донора}+\\text{антитело реципиента}`;
    if (task) return [law];
    return [law, compatible(p.d, p.r) ? `\\text{слипания нет}` : `\\text{эритроциты слипаются}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#2a1218', '#0c0608', '#ff6b6b');
    const ok = compatible(p.d, p.r);
    const half = view.w / 2;
    for (const [side, g, title] of [[0, p.d, 'донор'], [1, p.r, 'реципиент']] as [number, number, string][]) {
      const cx = half * (side + 0.5);
      text(view, `${title}: ${GROUPS[g]}`, cx, 56, '#fff');
      const pw = Math.min(70, (half - 16) / 3);
      const r = Math.min(24, pw * 0.36);
      const rs = Math.min(80, (view.h - 170) / 2.2);
      const y0 = view.h < 400 ? 88 : 120;
      for (let i = 0; i < 6; i++) {
        const x = cx - pw + (i % 3) * pw;
        const y = y0 + Math.floor(i / 3) * rs;
        dot(view, [x, y], r, 'rgba(255,90,90,0.75)');
        ANT[g].forEach((a, k) => {
          if (a === 'A') {
            ball(view, [x - r / 3 + k * 5, y - r * 0.85], r / 4, '#ff6b6b');
          } else ball(view, [x + r / 3, y + r * 0.85], r / 4, '#7cc4ff');
        });
      }
      const anti = [!ANT[g].includes('A') ? 'анти-A' : '', !ANT[g].includes('B') ? 'анти-B' : ''].filter(Boolean).join(', ');
      text(view, anti ? `антитела: ${anti}` : 'антител нет', clamp(cx, (anti ? 78 : 40) + 2, view.w - 80), y0 + rs + r + 20, '#c9d2e8');
    }
    text(view, ok ? 'совместимо' : 'слипание эритроцитов', view.w / 2, view.h - 62, ok ? GREEN : RED);
    hint(view, 'Антитела реципиента ищут чужие антигены донора');
    finish(view, task ? 'Подбери донора' : ok ? 'Эта кровь подойдёт' : 'Эта кровь опасна');
  },

  judge(p, task) {
    const ok = compatible(p.d, p.r) && Math.round(p.d) !== task.target;
    return judged(ok, `Верно: донор ${GROUPS[Math.round(p.d)]}.`, Math.round(p.d) === task.target ? 'Это та же группа, нужен другой донор.' : 'Эта группа несовместима с группой реципиента.');
  },
};

// ——— Наследование, сцепленное с полом ———

const SONS = [0, 50, 100];
const DAUG = (m: number, f: number) => (f === 1 ? SONS[m] : 0);

export const sexLinked: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'Дальтонизм',
  title: 'Признак на X-хромосоме',
  subtitle: 'Ген дальтонизма лежит на X-хромосоме. У сыновей X одна, и от матери-носительницы они получают признак с вероятностью половина, а дочери защищены вторым X от отца.',
  params: [
    { key: 'mom', label: 'Мать (0 — здорова, 1 — носитель, 2 — дальтоник)', unit: '', color: RED, min: 0, max: 2, step: 1, value: 1 },
    { key: 'dad', label: 'Отец (0 — здоров, 1 — дальтоник)', unit: '', color: BLUE, min: 0, max: 1, step: 1, value: 0 },
  ],
  legend: [[RED, 'ген дальтонизма'], [BLUE, 'здоровый ген']],

  makeTask() {
    const o = pick([[1, 0], [2, 0], [1, 1], [2, 1]] as [number, number][]);
    return { text: `У сыновей дальтонизм встречается в ${SONS[o[0]]} % случаев, а у дочерей — в ${DAUG(o[0], o[1])} %. Подбери родителей.`, fixed: {}, target: SONS[o[0]] * 1000 + DAUG(o[0], o[1]), hint: `X^{c}X\\times XY` };
  },

  formulas(p, task) {
    const law = `P(\\text{сын})=\\dfrac{\\text{X}^c\\text{ матери}}{2}`;
    if (task) return [law];
    return [law, `\\text{сыновья: }${red(n(SONS[Math.round(p.mom)], 0))}\\%,\\;\\text{дочери: }${blue(n(DAUG(Math.round(p.mom), Math.round(p.dad)), 0))}\\%`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const m = Math.round(p.mom);
    const f = Math.round(p.dad);
    const mom: [boolean, boolean] = [m >= 1, m === 2]; // X с геном
    const dad = f === 1;
    const s = Math.min(70, (view.w - 24) / 3);
    const sh = Math.min(s, (view.h - 170) / 3);
    const x0 = view.w / 2 - s * 1.5;
    const y0 = 90;
    text(view, 'яйцеклетки матери (сверху)', view.w / 2, y0 - 36, '#c9d2e8');
    text(view, 'сперматозоиды отца (слева)', view.w / 2, y0 - 20, '#c9d2e8');
    const cols = [mom[0] ? 'X^c' : 'X', mom[1] ? 'X^c' : 'X'];
    const rows = [dad ? 'X^c' : 'X', 'Y'];
    cols.forEach((c, i) => text(view, c.replace('^c', 'ᶜ'), x0 + s * (i + 1.5), y0 + 4, c.includes('c') ? RED : '#fff'));
    rows.forEach((r, j) => text(view, r.replace('^c', 'ᶜ'), x0 + s * 0.5, y0 + sh * (j + 1.5) + 4, r.includes('c') ? RED : '#fff'));
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 2; i++) {
        const a = cols[i].replace('^c', 'ᶜ');
        const b = rows[j].replace('^c', 'ᶜ');
        const aff = j === 1 ? a.includes('ᶜ') : a.includes('ᶜ') && b.includes('ᶜ');
        const carrier = j === 0 && (a.includes('ᶜ') !== b.includes('ᶜ'));
        slab(view, x0 + s * (i + 1) + 2, y0 + sh * (j + 1) + 2, s - 4, sh - 4, aff ? 'rgba(255,107,107,0.3)' : carrier ? 'rgba(255,224,102,0.18)' : 'rgba(124,196,255,0.14)', 6);
        text(view, `${a}${b}`, x0 + s * (i + 1.5), y0 + sh * (j + 1.5) - sh * 0.04, '#fff');
        text(view, aff ? 'дальтоник' : carrier ? 'носитель' : 'здоров', x0 + s * (i + 1.5), y0 + sh * (j + 1.5) + sh * 0.3 + 4, 'rgba(255,255,255,0.65)');
      }
    }
    text(view, `сыновья: ${SONS[m]} %, дочери: ${DAUG(m, f)} %`, view.w / 2, y0 + sh * 3 + 18, YELLOW);
    hint(view, 'Сыновья получают X только от матери');
    finish(view, task ? 'Подбери родителей' : `Дальтонизм у сыновей ${SONS[m]} %, у дочерей ${DAUG(m, f)} %`);
  },

  judge(p, task) {
    const m = Math.round(p.mom);
    const f = Math.round(p.dad);
    const ok = SONS[m] * 1000 + DAUG(m, f) === task.target;
    return judged(ok, 'Верно: такие родители дают нужные доли.', `У таких родителей: сыновья ${SONS[m]} %, дочери ${DAUG(m, f)} %.`);
  },
};

// ——— Круговорот углерода ———

const ppmAt = (E: number, t: number) => {
  const eq = 280 + E / 0.03;
  return eq + (420 - eq) * Math.exp((-t * 0.03) / 2.13);
};

export const carbon: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Круговорот углерода',
  title: 'Куда уходит выброшенный углерод',
  subtitle: 'Океан и растения поглощают часть выбросов. Чем больше CO₂ в воздухе, тем быстрее его поглощают, поэтому концентрация стремится к уровню, который зависит от выбросов.',
  params: [{ key: 'E', label: 'Выбросы', unit: 'ГтС/год', color: RED, min: 0, max: 15, step: 1, value: 10 }],
  legend: [[YELLOW, 'CO₂ в атмосфере'], [GREEN, 'будущая концентрация']],

  makeTask() {
    const E = pick([3, 6, 9, 12]);
    return { text: `Подбери постоянные выбросы, при которых концентрация CO₂ в итоге стабилизируется на ${ru(280 + E / 0.03, 0)} ppm (допущение: поглощение 0,03 ГтС в год на каждый ppm выше 280).`, fixed: {}, target: E, hint: `C_{\\text{равн}}=280+\\dfrac{E}{0{,}03}` };
  },

  formulas(p, task) {
    const law = `\\dfrac{dC}{dt}=\\dfrac{E-0{,}03\\,(C-280)}{2{,}13}`;
    if (task) return [law];
    return [law, `C_{\\text{равн}}=280+\\dfrac{${red(n(p.E, 0))}}{0{,}03}=${yellow(n(280 + p.E / 0.03, 0))}\\,\\text{ppm}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const box = fullBox(view);
    const at = plot(view, box, [{ color: YELLOW, value: (x) => ppmAt(p.E, x), width: 3 }], { xmax: 200, ymin: 250, ymax: 800, x: 'годы', y: 'CO₂, ppm' });
    const eq = 280 + p.E / 0.03;
    line(view, ...at(0, clamp(eq, 250, 800)), ...at(200, clamp(eq, 250, 800)), GREEN, 1.5, [6, 5]);
    mark(view, at(0, 420), YELLOW);
    text(view, `равновесие ${ru(eq, 0)} ppm`, box.x + box.w - 14, at(0, clamp(eq, 250, 800))[1] - 8, GREEN, 'right');
    hint(view, 'Сейчас около 420 ppm; кривая идёт к новому равновесию');
    finish(view, task ? 'Подбери выбросы' : `Через 200 лет: ${ru(ppmAt(p.E, 200), 0)} ppm`);
  },

  judge(p, task) {
    const ok = Math.abs(p.E - task.target) < 0.5;
    return judged(ok, `Верно: выбросы ${ru(task.target, 0)} ГтС/год.`, p.E > task.target ? 'Выбросы велики: концентрация вышла бы выше.' : 'Выбросы малы: концентрация вышла бы ниже.');
  },
};

// ——— Рефлекторная дуга ———

const SYNAPSE_MS = 1;
const reflexT = (L: number, myelin: boolean, syn: number) => ((2 * L) / (myelin ? 60 : 2)) * 1000 + syn * SYNAPSE_MS;

export const reflex: Scene = {
  alive: false,
  section: 'Человек',
  nav: 'Рефлекторная дуга',
  title: 'Путь сигнала при рефлексе',
  subtitle: 'Сигнал идёт от рецептора по чувствительному нейрону в спинной мозг и возвращается по двигательному нейрону к мышце. Миелиновая оболочка ускоряет передачу в десятки раз, а каждый синапс добавляет задержку.',
  params: [
    { key: 'L', label: 'Расстояние до спинного мозга', unit: 'м', color: BLUE, min: 0.2, max: 1.2, step: 0.1, value: 1 },
    { key: 'my', label: 'Миелин (1 — есть)', unit: '', color: YELLOW, min: 0, max: 1, step: 1, value: 1 },
    { key: 'syn', label: 'Синапсов в цепи', unit: '', color: RED, min: 1, max: 5, step: 1, value: 2 },
  ],
  legend: [[YELLOW, 'нервный импульс']],

  makeTask() {
    const syn = pick([1, 2, 3, 4]);
    return { text: `Рука на расстоянии 1 м от спинного мозга, нейроны покрыты миелином (60 м/с), задержка одного синапса 1 мс. Рефлекс занял ${ru(reflexT(1, true, syn), 1)} мс. Сколько синапсов в цепи?`, fixed: { L: 1, my: 1 }, target: syn, hint: `t=\\dfrac{2L}{v}+n\\,\\tau` };
  },

  formulas(p, task) {
    const law = `t=\\dfrac{2L}{v}+n\\,\\tau_{\\text{син}}`;
    if (task) return [law];
    return [law, `t=${yellow(n(reflexT(p.L, p.my > 0.5, p.syn), 1))}\\,\\text{мс}`];
  },

  duration: () => 4,

  draw(view, p, t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const y = view.h / 2;
    const x0 = 54;
    const x1 = view.w - 54;
    const mid = (x0 + x1) / 2;
    const pts: [string, P][] = [['рецептор', [x0, y + 40]], ['спинной мозг', [mid, y - 40]], ['мышца', [x1, y + 40]]];
    stroke(view, [pts[0][1], [(x0 + mid) / 2, y - 10], pts[1][1]], p.my > 0.5 ? '#ffe066' : '#8d9ac8', p.my > 0.5 ? 4 : 2);
    stroke(view, [pts[1][1], [(x1 + mid) / 2, y - 10], pts[2][1]], p.my > 0.5 ? '#ffe066' : '#8d9ac8', p.my > 0.5 ? 4 : 2);
    pts.forEach(([name, q]) => {
      dot(view, q, 12, 'rgba(255,255,255,0.15)');
      ring(view, q, 12, '#c9d2e8', 1.5);
      text(view, name, q[0], q[1] + 32, '#c9d2e8');
    });
    const total = reflexT(p.L, p.my > 0.5, p.syn);
    const prog = t > 0 ? Math.min(1, t / 3) : 0;
    if (prog > 0) {
      const f = prog * 2;
      const q: P = f <= 1 ? [x0 + (mid - x0) * f, y + 40 - 80 * f * 0.9 + 0] : [mid + (x1 - mid) * (f - 1), y - 40 + 80 * (f - 1)];
      glow(view, q, 22, YELLOW, 0.6);
      dot(view, q, 6, YELLOW);
    }
    text(view, `время рефлекса ${ru(total, 1)} мс`, view.w / 2, 56, YELLOW);
    for (let i = 0; i < Math.round(p.syn); i++) dot(view, [mid - 34 + i * 17, y - 70], 4, RED);
    hint(view, 'Нажми «Запустить»: импульс идёт к мозгу и обратно к мышце');
    finish(view, task ? 'Подбери число синапсов' : `Реакция за ${ru(total, 1)} мс`);
  },

  judge(p, task) {
    const ok = Math.round(p.syn) === task.target;
    return judged(ok, `Верно: синапсов в цепи ${task.target}.`, `При таком числе синапсов рефлекс занял бы ${ru(reflexT(p.L, p.my > 0.5, p.syn), 1)} мс.`);
  },
};

// ——— Глюкоза и инсулин ———

const glucose = (m: number, I: number, t: number) => {
  const k = 0.005 + 0.025 * (I / 100);
  const a = 1 / 45;
  const amp = (m * 0.004) / (a - k);
  return 5 + amp * (Math.exp(-k * t) - Math.exp(-a * t));
};
const GL_TASKS: [number, number][] = [[50, 7], [75, 8], [100, 9]];

export const insulin: Scene = {
  alive: false,
  section: 'Человек',
  nav: 'Глюкоза и инсулин',
  title: 'Как организм держит сахар крови',
  subtitle: 'После еды уровень глюкозы подскакивает, и поджелудочная железа выпускает инсулин, который помогает клеткам её забрать. При нехватке инсулина сахар остаётся высоким, как при диабете.',
  params: [
    { key: 'I', label: 'Инсулин, % от нормы', unit: '%', color: RED, min: 0, max: 150, step: 10, value: 100 },
    { key: 'm', label: 'Углеводов в еде', unit: 'г', color: YELLOW, min: 25, max: 100, step: 25, value: 50 },
  ],
  legend: [[YELLOW, 'глюкоза крови'], [RED, 'норма не выше 7,8']],

  makeTask() {
    const [m, thr] = pick(GL_TASKS);
    return { text: `После еды с ${m} г углеводов через 2 часа глюкоза должна быть не выше ${ru(thr, 0)} ммоль/л. Подбери наименьший уровень инсулина (с шагом 10 %), при котором это так.`, fixed: { m }, target: thr, hint: `\\dfrac{dG}{dt}=a(t)-kIG` };
  },

  formulas(p, task) {
    const law = `\\dfrac{dG}{dt}=a(t)-k\\,I\\,G`;
    if (task) return [law];
    return [law, `G(2\\,\\text{ч})=${yellow(n(glucose(p.m, p.I, 120), 1))}\\,\\text{ммоль/л}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#2a1218', '#0c0608', '#ff9d6a');
    const box = fullBox(view);
    const at = plot(view, box, [{ color: YELLOW, value: (x) => glucose(p.m, p.I, x), width: 3 }], { xmax: 240, ymin: 3, ymax: 16, x: 'минуты после еды', y: 'ммоль/л' });
    line(view, ...at(0, 7.8), ...at(240, 7.8), RED, 1.3, [6, 5]);
    mark(view, at(120, clamp(glucose(p.m, p.I, 120), 3, 16)), YELLOW);
    hint(view, 'Точка — уровень глюкозы через два часа после еды');
    finish(view, task ? 'Подбери уровень инсулина' : `Через 2 часа ${ru(glucose(p.m, p.I, 120), 1)} ммоль/л`);
  },

  judge(p, task) {
    const thr = task.target;
    const ok = glucose(p.m, p.I, 120) <= thr && (p.I <= 0 || glucose(p.m, p.I - 10, 120) > thr);
    return judged(ok, `Верно: глюкоза ${ru(glucose(p.m, p.I, 120), 1)} ммоль/л.`, glucose(p.m, p.I, 120) > thr ? 'Инсулина мало: глюкоза остаётся выше нужной.' : 'Можно меньше: подбери наименьший уровень инсулина.');
  },
};

// ——— Лактозный оперон ———

const lacLevel = (lac: boolean, glu: boolean) => (!lac ? 0 : glu ? 8 : 100);

export const lacOperon: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'Лактозный оперон',
  title: 'Как бактерия включает нужные гены',
  subtitle: 'Бактерия делает фермент для переваривания лактозы только тогда, когда лактоза есть, а удобной глюкозы нет. Репрессор сидит на операторе и закрывает путь РНК-полимеразе, пока не придёт лактоза.',
  params: [
    { key: 'lac', label: 'Лактоза есть (1 — да)', unit: '', color: YELLOW, min: 0, max: 1, step: 1, value: 1 },
    { key: 'glu', label: 'Глюкоза есть (1 — да)', unit: '', color: BLUE, min: 0, max: 1, step: 1, value: 0 },
  ],
  legend: [[RED, 'репрессор'], [GREEN, 'РНК-полимераза'], [YELLOW, 'лактоза']],

  makeTask() {
    const o = pick(['max', 'off']);
    return { text: o === 'max' ? 'Подбери условия, при которых фермент вырабатывается на полную мощность.' : 'Подбери условия, при которых оперон полностью выключен.', fixed: {}, target: o === 'max' ? 1 : 0, hint: `\\text{нужна лактоза и не нужна глюкоза}` };
  },

  formulas(p, task) {
    const law = `\\text{фермент}=\\text{лактоза}\\wedge\\neg\\text{глюкоза}`;
    if (task) return [law];
    return [law, `\\text{выработка: }${yellow(n(lacLevel(p.lac > 0.5, p.glu > 0.5), 0))}\\%`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const lac = p.lac > 0.5;
    const glu = p.glu > 0.5;
    const level = lacLevel(lac, glu);
    const y = view.h / 2 + 20;
    const x0 = 36;
    const segs: [string, number, string][] = [['промотор', 0.14, '#7cc4ff'], ['оператор', 0.12, '#ff8a7a'], ['lacZ', 0.28, '#ffd36a'], ['lacY', 0.2, '#ffb36a'], ['lacA', 0.16, '#ff9d6a']];
    let x = x0;
    const W = view.w - 2 * x0;
    const spans: Record<string, [number, number]> = {};
    for (const [i, [name, w, col]] of segs.entries()) {
      slab(view, x, y, W * w - 3, 22, col, 4);
      text(view, name, x + (W * w) / 2, y + 40 + (i < 2 ? i * 15 : 0), '#c9d2e8');
      spans[name] = [x, x + W * w];
      x += W * w;
    }
    const ox = (spans['оператор'][0] + spans['оператор'][1]) / 2;
    const px = (spans['промотор'][0] + spans['промотор'][1]) / 2;
    if (!lac) {
      slab(view, ox - 18, y - 36, 36, 32, RED, 8);
      text(view, 'репрессор', ox, y - 46, RED);
    } else {
      slab(view, ox + 20, y - 80, 36, 32, 'rgba(255,107,107,0.6)', 8);
      dot(view, [ox + 40, y - 96], 5, YELLOW);
      text(view, 'репрессор снят лактозой', ox + 30, y - 110, '#c9d2e8');
    }
    const rpOn = lac && !glu;
    slab(view, px - 32, y - 36, 64, 32, rpOn ? GREEN : 'rgba(108,255,154,0.35)', 8);
    text(view, 'РНК-пол.', px, y - 16, '#06100d');
    if (rpOn) for (let i = 0; i < 6; i++) dot(view, [spans['lacZ'][0] + i * ((W * 0.5) / 6), y - 14 - i * 1.2], 3, '#ffd36a');
    text(view, `выработка фермента: ${level} %`, view.w / 2, 62, level > 50 ? GREEN : level > 0 ? YELLOW : RED);
    hint(view, 'Включается только при лактозе без глюкозы');
    finish(view, task ? 'Подбери условия' : level === 100 ? 'Гены включены' : level > 0 ? 'Глюкоза мешает: выработка слабая' : 'Репрессор держит гены выключенными');
  },

  judge(p, task) {
    const lv = lacLevel(p.lac > 0.5, p.glu > 0.5);
    const ok = task.target === 1 ? lv === 100 : lv === 0;
    return judged(ok, 'Верно: условия подходят.', task.target === 1 ? 'Нужна лактоза и не нужна глюкоза.' : 'Оперон ещё работает: убери лактозу.');
  },
};

// ——— CRISPR ———

const cutProb = (mis: number, pam: boolean) => (pam ? Math.exp(-0.3 * mis * mis) : 0);

export const crispr: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'CRISPR',
  title: 'Молекулярные ножницы',
  subtitle: 'Направляющая РНК приводит белок Cas9 к нужному месту ДНК. Если рядом стоит короткий сигнал PAM, а совпадение хорошее, ДНК разрезается. С каждым несовпадением шанс падает.',
  params: [
    { key: 'mis', label: 'Несовпадений РНК и ДНК', unit: '', color: RED, min: 0, max: 6, step: 1, value: 0 },
    { key: 'pam', label: 'Сигнал PAM есть (1 — да)', unit: '', color: YELLOW, min: 0, max: 1, step: 1, value: 1 },
  ],
  legend: [[YELLOW, 'направляющая РНК'], [BLUE, 'ДНК'], [RED, 'разрез']],

  makeTask() {
    const thr = pick([[0.7, 1], [0.3, 2], [0.05, 3]] as [number, number][]);
    return { text: `Белок Cas9 должен резать нужное место с вероятностью не ниже ${ru(thr[0] * 100, 0)} %. Сигнал PAM есть. Подбери наибольшее число несовпадений, при котором это ещё выполнено.`, fixed: { pam: 1 }, target: thr[1], hint: `P=e^{-0{,}3\\,m^2}` };
  },

  formulas(p, task) {
    const law = `P_{\\text{разреза}}=e^{-0{,}3\\,m^2}\\quad(\\text{PAM есть})`;
    if (task) return [law];
    return [law, `P=${yellow(n(cutProb(p.mis, p.pam > 0.5) * 100, 0))}\\,\\%`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const L = 20;
    const x0 = 40;
    const w = (view.w - 80) / L;
    const y = view.h / 2 + 10;
    const mis = Math.round(p.mis);
    for (let i = 0; i < L; i++) {
      const miss = i < mis * 2 && i % 2 === 0;
      const x = x0 + i * w + w / 2;
      dot(view, [x, y], 5, BLUE);
      dot(view, [x, y + 28], 5, BLUE);
      line(view, x, y + 5, x, y + 23, 'rgba(124,196,255,0.35)', 1);
      dot(view, [x, y - 34], 5, miss ? RED : YELLOW);
      line(view, x, y - 28, x, y - 7, miss ? 'rgba(255,107,107,0.5)' : 'rgba(255,224,102,0.5)', 1, miss ? [2, 3] : []);
    }
    text(view, 'направляющая РНК', x0, y - 52, YELLOW, 'left');
    const px = x0 + L * w;
    slab(view, px - 2, y - 8, 36, 44, p.pam > 0.5 ? 'rgba(108,255,154,0.35)' : 'rgba(255,255,255,0.08)', 4);
    text(view, 'PAM', px + 16, y + 56, p.pam > 0.5 ? GREEN : RED);
    const P = cutProb(p.mis, p.pam > 0.5);
    if (P > 0.5) {
      line(view, x0 + 16 * w, y - 14, x0 + 16 * w, y + 42, RED, 3, [4, 3]);
      text(view, 'разрез', x0 + 16 * w, y - 22, RED);
    }
    text(view, `вероятность разреза ${ru(P * 100, 0)} %`, view.w / 2, 62, P > 0.5 ? GREEN : P > 0 ? YELLOW : RED);
    hint(view, 'Красные точки — несовпадения между направляющей РНК и ДНК');
    finish(view, task ? 'Подбери число несовпадений' : p.pam > 0.5 ? `Несовпадений: ${mis}, шанс ${ru(P * 100, 0)} %` : 'Без PAM Cas9 не режет');
  },

  judge(p, task) {
    const m = task.target;
    const ok = Math.round(p.mis) === m;
    return judged(ok, `Верно: наибольшее число несовпадений — ${m}.`, Math.round(p.mis) > m ? 'Несовпадений слишком много: шанс ниже нужного.' : 'Можно больше: найди наибольшее число.');
  },
};

// ——— Бактериофаг ———

export const phage: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'Бактериофаг',
  title: 'Взрывной рост вируса',
  subtitle: 'Фаг прикрепляется к бактерии, впрыскивает ДНК и заставляет её собирать копии вируса. Через несколько десятков минут клетка лопается и выпускает десятки новых фагов, и каждый заражает следующую.',
  params: [
    { key: 'B', label: 'Фагов от одной клетки', unit: '', color: YELLOW, min: 10, max: 100, step: 10, value: 10 },
    { key: 'k', label: 'Поколений заражения', unit: '', color: RED, min: 1, max: 4, step: 1, value: 3 },
  ],
  legend: [[YELLOW, 'фаг'], [GREEN, 'бактерия']],

  makeTask() {
    const k = pick([2, 3, 4]);
    return { text: `Одна бактерия при разрушении выпускает 10 фагов, и каждый заражает новую клетку. Сколько поколений нужно, чтобы вышло ${10 ** k} фагов?`, fixed: { B: 10 }, target: k, hint: `N=B^{k}` };
  },

  formulas(p, task) {
    const law = `N=B^{k}`;
    if (task) return [law];
    return [law, `N=${yellow(n(p.B, 0))}^{${red(n(p.k, 0))}}=${green(n(p.B ** p.k, 0))}`];
  },

  duration: () => 4,

  draw(view, p, t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const cx = view.w / 2;
    const cy = view.h / 2 - 10;
    const prog = t > 0 ? Math.min(1, t / 3) : 1;
    const burst = Math.min(p.B, 60);
    ell(view, cx, cy, 70, 38, 0, 'rgba(108,255,154,0.25)', GREEN);
    for (let i = 0; i < burst; i++) {
      const a = hash(i) * TAU;
      const r = (20 + hash(i + 8) * 130) * prog + 10;
      const q: P = [cx + Math.cos(a) * r * 1.1, cy + Math.sin(a) * r * 0.7];
      dot(view, q, 3.4, YELLOW, 0.9);
      line(view, q[0], q[1], q[0] - Math.cos(a) * 5, q[1] - Math.sin(a) * 5, YELLOW, 1);
    }
    const total = p.B ** p.k;
    text(view, `поколений: ${p.k}, фагов: ${total}`, view.w / 2, 56, YELLOW);
    for (let g = 1; g <= p.k; g++) {
      const w = clamp(Math.log10(p.B ** g) / Math.log10(100000000) * (view.w - 120), 4, view.w - 120);
      slab(view, 60, view.h - 120 + g * 16, w, 10, g === p.k ? YELLOW : 'rgba(255,224,102,0.4)', 3);
    }
    hint(view, 'Нажми «Запустить»: клетка лопается и выпускает фагов');
    finish(view, task ? 'Подбери число поколений' : `Фагов: ${total}`);
  },

  judge(p, task) {
    const ok = Math.round(p.k) === task.target;
    return judged(ok, `Верно: поколений ${task.target}.`, `Поколений: ${Math.round(p.k)}, фагов: ${p.B ** Math.round(p.k)}.`);
  },
};

// ——— Устойчивость к антибиотикам ———

const resFrac = (g: number, d: number) => {
  const R = 1e-4 * 2 ** g;
  const S = (1 - 1e-4) * (2 * (1 - d / 100)) ** g;
  return R / (R + S);
};
const AB_TASKS: [number, number][] = [[10, 0.5], [15, 0.5], [15, 0.9], [8, 0.5]];

export const antibiotics: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'Устойчивость к антибиотикам',
  title: 'Отбор устойчивых бактерий',
  subtitle: 'Антибиотик убивает почти всех обычных бактерий, а редкие устойчивые выживают и размножаются. Через несколько поколений устойчивые составляют уже почти всю популяцию.',
  params: [
    { key: 'd', label: 'Доля погибших за поколение', unit: '%', color: RED, min: 0, max: 100, step: 10, value: 50 },
    { key: 'g', label: 'Поколений', unit: '', color: YELLOW, min: 0, max: 20, step: 1, value: 10 },
  ],
  legend: [[RED, 'устойчивые бактерии'], [BLUE, 'обычные бактерии']],

  makeTask() {
    const [g, thr] = pick(AB_TASKS);
    return { text: `В колонии 1 из 10 000 бактерий устойчив. Через ${g} поколений устойчивых должно быть не меньше ${ru(thr * 100, 0)} %. Подбери наименьшую долю бактерий, которую антибиотик убивает за поколение (шаг 10 %).`, fixed: { g }, target: thr * 100 + g * 1000, hint: `r=\\dfrac{R}{R+S}` };
  },

  formulas(p, task) {
    const law = `R=R_0\\,2^{g},\\qquad S=S_0\\,\\bigl(2(1-d)\\bigr)^{g}`;
    if (task) return [law];
    return [law, `r=\\dfrac{R}{R+S}=${yellow(n(resFrac(p.g, p.d) * 100, 1))}\\,\\%`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const [pane, chart] = split(view, 0.4);
    const r = resFrac(p.g, p.d);
    const cx = pane.x + pane.w / 2;
    const cy = pane.y + pane.h / 2;
    const R = Math.min(pane.w, pane.h) / 2 - 12;
    dot(view, [cx, cy], R, 'rgba(255,255,255,0.06)');
    ring(view, [cx, cy], R, '#c9d2e8', 1.5);
    for (let i = 0; i < 90; i++) {
      const a = hash(i) * TAU;
      const q: P = [cx + Math.cos(a) * Math.sqrt(hash(i + 50)) * (R - 8), cy + Math.sin(a) * Math.sqrt(hash(i + 50)) * (R - 8)];
      dot(view, q, 3, hash(i + 200) < r ? RED : BLUE, 0.9);
    }
    const at = plot(view, chart, [{ color: RED, value: (g) => resFrac(g, p.d) * 100, width: 3 }], { xmax: 20, ymin: 0, ymax: 100, x: 'поколения', y: 'устойчивых, %' });
    mark(view, at(p.g, r * 100), RED);
    hint(view, 'Красные точки накапливаются, пока антибиотик убивает остальных');
    finish(view, task ? 'Подбери дозу антибиотика' : `Устойчивых ${ru(r * 100, 1)} %`);
  },

  judge(p, task) {
    const g = Math.floor(task.target / 1000);
    const thr = (task.target % 1000) / 100;
    const ok = resFrac(g, p.d) >= thr && (p.d <= 0 || resFrac(g, p.d - 10) < thr);
    return judged(ok, `Верно: ${ru(p.d, 0)} % за поколение.`, resFrac(g, p.d) < thr ? 'Антибиотик слабый: устойчивых ещё мало.' : 'Можно слабее: подбери наименьшую долю.');
  },
};

export const pack8Scenes: Scene[] = [cell, respiration, meiosis, dihybrid, blood, sexLinked, carbon, reflex, insulin, lacOperon, crispr, phage, antibiotics];
void PURPLE;
void blue;
void vector;
void ball;
