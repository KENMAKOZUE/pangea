// Шестая пачка: электричество, атом, ядро, небо. Последовательное и параллельное соединение, RLC-контур, диод,
// масс-спектрометр, модель Бора, опыт Резерфорда, энергия связи, шкала излучений, степени десяти, небесная сфера,
// гравитационное замедление времени, эффект Холла, геостационарная орбита, маятник Фуко, связанные маятники.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { glow } from './chem-art.ts';
import { stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, split, stage, type Rect } from './kit.ts';
import { slab } from './pack2.ts';

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (v: number) => String(Math.round(v)).replace('-', '⁻').replace(/\d/g, (c) => SUP[+c]);
const sci = (x: number) => {
  const e = Math.floor(Math.log10(x));
  return `${ru(x / 10 ** e, 1)}·10${sup(e)}`;
};
const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const clock0 = (t: number, clock: number) => (t > 0 ? t : clock);
const arc = (view: { ctx: CanvasRenderingContext2D }, x: number, y: number, r: number, a0: number, a1: number, color: string, w = 2) => {
  view.ctx.strokeStyle = color;
  view.ctx.lineWidth = w;
  view.ctx.beginPath();
  view.ctx.arc(x, y, r, a0, a1);
  view.ctx.stroke();
};
const fullBox = (view: { w: number; h: number }): Rect => ({ x: 12, y: 28, w: view.w - 24, h: view.h - 68 });
const resistor = (view: { ctx: CanvasRenderingContext2D; w: number; h: number }, x: number, y: number, w: number, label: string, color: string) => {
  slab(view, x, y - 11, w, 22, 'rgba(255,255,255,0.08)', 4);
  view.ctx.strokeStyle = color;
  view.ctx.lineWidth = 2;
  view.ctx.strokeRect(x, y - 11, w, 22);
  text(view as never, label, x + w / 2, y + 4, '#fff');
};

// ——— Последовательное и параллельное соединение ———

const rTotal = (r1: number, r2: number, par: boolean) => (par ? (r1 * r2) / (r1 + r2) : r1 + r2);

export const network: Scene = {
  alive: false,
  section: 'Волны и ток',
  nav: 'Последовательное и параллельное',
  title: 'Два резистора в цепи',
  subtitle: 'При последовательном соединении сопротивления складываются, а ток один. При параллельном складываются проводимости, и общее сопротивление меньше любого из резисторов.',
  params: [
    { key: 'r1', label: 'Первый резистор', unit: 'Ом', color: RED, min: 10, max: 100, step: 10, value: 30 },
    { key: 'r2', label: 'Второй резистор', unit: 'Ом', color: BLUE, min: 10, max: 100, step: 10, value: 60 },
    { key: 'par', label: 'Параллельно (1 — да)', unit: '', color: YELLOW, min: 0, max: 1, step: 1, value: 1 },
  ],
  legend: [[RED, 'первый резистор'], [BLUE, 'второй резистор'], [YELLOW, 'ток']],

  makeTask() {
    const [r1, r2, par] = pick([[30, 60, 1], [40, 40, 1], [20, 30, 1], [60, 30, 1], [30, 40, 0], [50, 20, 0]] as [number, number, number][]);
    return { text: `${par ? 'Два резистора включены параллельно' : 'Два резистора включены последовательно'}, первый ${r1} Ом. Общее сопротивление ${ru(rTotal(r1, r2, par === 1), 0)} Ом. Подбери второй резистор.`, fixed: { r1, par }, target: r2, hint: par ? `\\dfrac1R=\\dfrac1{R_1}+\\dfrac1{R_2}` : `R=R_1+R_2` };
  },

  formulas(p, task) {
    const par = p.par > 0.5;
    const law = par ? `\\dfrac1R=\\dfrac1{R_1}+\\dfrac1{R_2}` : `R=R_1+R_2`;
    if (task) return [law, `I=\\dfrac{U}{R}`];
    const R = rTotal(p.r1, p.r2, par);
    return [law, `R=${yellow(n(R, 1))}\\,\\text{Ом},\\quad I=\\dfrac{12}{${n(R, 1)}}=${yellow(n(12 / R, 2))}\\,\\text{А}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const par = p.par > 0.5;
    const R = rTotal(p.r1, p.r2, par);
    const x0 = 50;
    const x1 = view.w - 50;
    const top = 70;
    const bot = view.h - 90;
    const mid = (top + bot) / 2;
    line(view, x0, top, x0, bot, '#9aa6c9', 2);
    line(view, x1, top, x1, bot, '#9aa6c9', 2);
    slab(view, x0 - 10, mid - 18, 20, 36, GREEN, 4);
    text(view, '12 В', x0 + 28, mid + 4, GREEN, 'left');
    const cx = (x0 + x1) / 2;
    const rw = Math.min(110, (x1 - x0) * 0.32);
    if (par) {
      line(view, x0, top, x1, top, '#9aa6c9', 2);
      line(view, x0, bot, x1, bot, '#9aa6c9', 2);
      for (const [yy, r, c] of [[mid - 36, p.r1, RED], [mid + 36, p.r2, BLUE]] as [number, number, string][]) {
        line(view, cx - 60, top, cx - 60, yy, '#9aa6c9', 2);
        line(view, cx + 60, top, cx + 60, yy, '#9aa6c9', 2);
        line(view, cx - 60, bot, cx - 60, yy, '#9aa6c9', 2);
        line(view, cx + 60, bot, cx + 60, yy, '#9aa6c9', 2);
        line(view, cx - 60, yy, cx - rw / 2, yy, '#9aa6c9', 2);
        line(view, cx + rw / 2, yy, cx + 60, yy, '#9aa6c9', 2);
        resistor(view, cx - rw / 2, yy, rw, `${ru(r, 0)} Ом`, c);
        text(view, `${ru(12 / r, 2)} А`, cx + 70, yy + 4, YELLOW, 'left');
      }
    } else {
      line(view, x0, top, x1, top, '#9aa6c9', 2);
      line(view, x0, bot, x1, bot, '#9aa6c9', 2);
      resistor(view, cx - rw - 14, top, rw, `${ru(p.r1, 0)} Ом`, RED);
      resistor(view, cx + 14, top, rw, `${ru(p.r2, 0)} Ом`, BLUE);
      text(view, `${ru(12 / R, 2)} А везде`, cx, mid, YELLOW);
    }
    text(view, `R = ${ru(R, 1)} Ом`, view.w / 2, 46, '#c9d2e8');
    hint(view, par ? 'Параллельно: у каждого резистора своё напряжение 12 В' : 'Последовательно: через оба идёт один и тот же ток');
    finish(view, task ? 'Подбери второй резистор' : `Общее сопротивление ${ru(R, 1)} Ом`);
  },

  judge(p, task) {
    const ok = Math.abs(p.r2 - task.target) < 1;
    return judged(ok, `Верно: ${ru(task.target, 0)} Ом.`, `Тогда общее сопротивление ${ru(rTotal(p.r1, p.r2, p.par > 0.5), 1)} Ом, а не то, что в условии.`);
  },
};

// ——— RLC-контур ———

const f0 = (L: number, C: number) => 1 / (TAU * Math.sqrt(L * 1e-3 * C * 1e-6));
const amp = (f: number, L: number, C: number, R: number) => {
  const w = TAU * f;
  const X = w * L * 1e-3 - 1 / (w * C * 1e-6);
  return 10 / Math.sqrt(R * R + X * X);
};

export const rlc: Scene = {
  alive: false,
  section: 'Электромагнетизм',
  nav: 'RLC-контур',
  title: 'Резонанс в колебательном контуре',
  subtitle: 'Катушка и конденсатор перекачивают энергию друг другу на собственной частоте. Если источник подгоняет ту же частоту, ток становится наибольшим, а сопротивление его ограничивает.',
  params: [
    { key: 'L', label: 'Индуктивность', unit: 'мГн', color: RED, min: 10, max: 100, step: 10, value: 50 },
    { key: 'C', label: 'Ёмкость', unit: 'мкФ', color: BLUE, min: 10, max: 100, step: 10, value: 20 },
    { key: 'R', label: 'Сопротивление', unit: 'Ом', color: GREEN, min: 5, max: 50, step: 5, value: 10 },
  ],
  legend: [[YELLOW, 'амплитуда тока'], [RED, 'собственная частота']],

  makeTask() {
    const [L, C] = pick([[50, 20], [100, 10], [20, 50], [100, 100], [50, 40]] as [number, number][]);
    return { text: `В контуре катушка ${L} мГн. Подбери ёмкость, чтобы резонанс был на частоте ${ru(f0(L, C), 0)} Гц.`, fixed: { L }, target: C, hint: `f_0=\\dfrac{1}{2\\pi\\sqrt{LC}}` };
  },

  formulas(p, task) {
    const law = `f_0=\\dfrac{1}{2\\pi\\sqrt{LC}}`;
    if (task) return [law];
    return [law, `f_0=${red(n(f0(p.L, p.C), 0))}\\,\\text{Гц},\\quad I_{\\max}=\\dfrac{U}{R}=${yellow(n(10 / p.R, 2))}\\,\\text{А}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const box = fullBox(view);
    const fr = f0(p.L, p.C);
    const at = plot(view, box, [{ color: YELLOW, value: (f) => amp(Math.max(f, 1), p.L, p.C, p.R), width: 3 }], { xmin: 0, xmax: 1000, ymin: 0, ymax: 10 / 5 * 1.05, x: 'частота, Гц', y: 'ток, А' });
    line(view, ...at(fr, 0), ...at(fr, 10 / 5), RED, 1.5, [5, 4]);
    mark(view, at(Math.min(fr, 999), amp(Math.min(fr, 999), p.L, p.C, p.R)), YELLOW);
    text(view, `f₀ = ${ru(fr, 0)} Гц`, Math.min(view.w - 70, at(fr, 0)[0] + 8), box.y + 34, RED, 'left');
    hint(view, 'Меньше сопротивление — выше и уже пик резонанса');
    finish(view, task ? 'Подбери ёмкость под условие' : `Резонанс на ${ru(fr, 0)} Гц`);
  },

  judge(p, task) {
    const ok = Math.abs(p.C - task.target) < 1;
    return judged(ok, `Верно: ${ru(task.target, 0)} мкФ.`, p.C > task.target ? 'Ёмкость велика: резонанс получился ниже нужного.' : 'Ёмкость мала: резонанс получился выше нужного.');
  },
};

// ——— Диод ———

const diodeI = (V: number) => 1e-12 * (Math.exp(V / 0.026) - 1) * 1000; // мА

export const diode: Scene = {
  alive: false,
  section: 'Электромагнетизм',
  nav: 'Диод',
  title: 'Диод и p–n-переход',
  subtitle: 'На границе полупроводников двух типов образуется запирающий слой. Прямое напряжение сужает его, и ток растёт очень быстро, обратное расширяет, и тока почти нет.',
  params: [{ key: 'V', label: 'Напряжение', unit: 'В', color: YELLOW, min: -1, max: 0.8, step: 0.01, value: 0.3 }],
  legend: [[RED, 'дырки (+)'], [BLUE, 'электроны (−)'], [YELLOW, 'запирающий слой']],

  makeTask() {
    const I = pick([1, 5, 10, 20]);
    return { text: `Подбери прямое напряжение на диоде, при котором ток через него равен ${I} мА.`, fixed: {}, target: 0.026 * Math.log((I * 1e-3) / 1e-12), hint: `I=I_s\\left(e^{V/V_T}-1\\right)` };
  },

  formulas(p, task) {
    const law = `I=I_s\\left(e^{V/V_T}-1\\right),\\quad V_T=0{,}026\\,\\text{В}`;
    if (task) return [law];
    return [law, `I=${yellow(n(diodeI(p.V), 2))}\\,\\text{мА}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const [pane, chart] = split(view, 0.5);
    const mid = pane.x + pane.w / 2;
    const y0 = pane.y + 40;
    const h = Math.min(pane.h - 100, 120);
    const gap = clamp(34 - p.V * 40, 6, 70);
    slab(view, pane.x + 6, y0, mid - pane.x - 6 - gap / 2, h, 'rgba(255,107,107,0.14)', 5);
    slab(view, mid + gap / 2, y0, pane.x + pane.w - 6 - mid - gap / 2, h, 'rgba(124,196,255,0.14)', 5);
    slab(view, mid - gap / 2, y0, gap, h, 'rgba(255,224,102,0.22)', 0);
    for (let i = 0; i < 16; i++) {
      const sx = pane.x + 14 + hash(i) * (mid - pane.x - 14 - gap / 2 - 10);
      dot(view, [sx, y0 + 12 + hash(i + 40) * (h - 24)], 4, RED);
      const ex = mid + gap / 2 + 10 + hash(i + 80) * (pane.x + pane.w - 14 - mid - gap / 2 - 24);
      dot(view, [ex, y0 + 12 + hash(i + 120) * (h - 24)], 4, BLUE);
    }
    text(view, 'p', pane.x + 18, y0 + h + 20, RED);
    text(view, 'n', pane.x + pane.w - 18, y0 + h + 20, BLUE);
    text(view, `U = ${ru(p.V, 2)} В`, mid, y0 + h + 40, '#c9d2e8');
    const at = plot(view, chart, [{ color: YELLOW, value: diodeI, width: 3 }], { xmin: -1, xmax: 0.8, ymin: -2, ymax: 25, x: 'напряжение, В', y: 'ток, мА' });
    mark(view, at(p.V, clamp(diodeI(p.V), -2, 25)), RED);
    hint(view, 'Вперёд ток течёт легко, назад почти нет');
    finish(view, task ? 'Подбери прямое напряжение' : `Ток ${ru(diodeI(p.V), 2)} мА`);
  },

  judge(p, task) {
    const ok = Math.abs(p.V - task.target) < 0.0151;
    return judged(ok, `Верно: около ${ru(task.target, 2)} В.`, p.V > task.target ? 'Напряжение велико: ток больше нужного.' : 'Напряжение мало: ток меньше нужного.');
  },
};

// ——— Масс-спектрометр ———

const rad = (m: number, U: number, B: number) => (100 * Math.sqrt(2.075e-8 * m * U)) / B; // см

export const massSpec: Scene = {
  alive: false,
  section: 'Электромагнетизм',
  nav: 'Масс-спектрометр',
  title: 'Взвешивание атомов магнитом',
  subtitle: 'Ионы разгоняются напряжением, а потом магнитное поле загибает их по полукругу. Чем тяжелее ион, тем больше радиус дуги, так изотопы разделяются.',
  params: [
    { key: 'm', label: 'Масса иона', unit: 'а. е. м.', color: RED, min: 10, max: 40, step: 1, value: 20 },
    { key: 'U', label: 'Ускоряющее напряжение', unit: 'В', color: YELLOW, min: 200, max: 2000, step: 100, value: 1000 },
    { key: 'B', label: 'Магнитное поле', unit: 'Тл', color: BLUE, min: 0.1, max: 0.5, step: 0.05, value: 0.2 },
  ],
  legend: [[RED, 'путь иона'], [YELLOW, 'ускоряющее поле']],

  makeTask() {
    const m = pick([20, 22, 28, 35]);
    return { text: `Однозарядный ион, разогнанный напряжением 1000 В, описывает в поле 0,2 Тл дугу радиуса ${ru(rad(m, 1000, 0.2), 1)} см. Какова масса иона в а. е. м.?`, fixed: { U: 1000, B: 0.2 }, target: m, hint: `r=\\dfrac1B\\sqrt{\\dfrac{2mU}{q}}` };
  },

  formulas(p, task) {
    const law = `qU=\\dfrac{mv^2}{2},\\qquad r=\\dfrac{mv}{qB}=\\dfrac1B\\sqrt{\\dfrac{2mU}{q}}`;
    if (task) return [law];
    return [law, `r=${red(n(rad(p.m, p.U, p.B), 1))}\\,\\text{см}`];
  },

  duration: () => 4,

  draw(view, p, t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const R = rad(p.m, p.U, p.B);
    const rmax = Math.max(30, Math.min((view.w - 110) / 2, view.h - 190));
    const k = rmax / 45;
    const ox = 50;
    const oy = 74;
    line(view, ox - 30, oy, ox + 30, oy, '#7a8aa8', 2);
    ring(view, [ox, oy], 4, YELLOW, 1.5);
    const r = Math.min(R * k, rmax);
    const prog = t > 0 ? Math.min(1, t / 3) : 1;
    const arcPts: P[] = [];
    for (let i = 0; i <= Math.floor(60 * prog); i++) {
      const a = (i / 60) * Math.PI;
      arcPts.push([ox + r - r * Math.cos(a), oy + r * Math.sin(a)]);
    }
    stroke(view, arcPts, RED, 3);
    dot(view, arcPts[arcPts.length - 1], 5, RED);
    line(view, ox + 2 * r, oy - 10, ox + 2 * r, oy + 22, GREEN, 3);
    text(view, `радиус ${ru(R, 1)} см`, ox + r, oy + r + 22, RED);
    for (let i = 0; i < 28; i++) text(view, '×', 24 + (i % 7) * ((view.w - 48) / 6), view.h - 50 - Math.floor(i / 7) * 14, 'rgba(124,196,255,0.18)');
    hint(view, 'Нажми «Запустить»: тяжёлые ионы ложатся дальше от входа');
    finish(view, task ? 'Подбери массу иона' : `Радиус ${ru(R, 1)} см`);
  },

  judge(p, task) {
    const ok = Math.abs(p.m - task.target) < 0.6;
    return judged(ok, `Верно: ${ru(task.target, 0)} а. е. м.`, p.m > task.target ? 'Ион слишком тяжёлый: дуга вышла бы больше.' : 'Ион слишком лёгкий: дуга вышла бы меньше.');
  },
};

// ——— Модель Бора ———

const bohr = (ni: number, nf: number) => 13.6 * (1 / (nf * nf) - 1 / (ni * ni));
const wlen = (ni: number, nf: number) => 1240 / bohr(ni, nf);
const lineColor = (nm: number) => (nm < 380 ? '#b27cff' : nm > 750 ? '#ff5555' : `hsl(${clamp(280 - ((nm - 380) / 370) * 280, 0, 280)},95%,55%)`);

export const bohrAtom: Scene = {
  alive: false,
  section: 'Атомы',
  nav: 'Модель Бора',
  title: 'Спектр водорода',
  subtitle: 'Электрон в атоме водорода занимает только определённые орбиты. Перескакивая ниже, он выбрасывает фотон ровно той энергии, что равна разности уровней.',
  params: [
    { key: 'ni', label: 'Откуда (уровень)', unit: '', color: RED, min: 2, max: 7, step: 1, value: 3 },
    { key: 'nf', label: 'Куда (уровень)', unit: '', color: BLUE, min: 1, max: 4, step: 1, value: 2 },
  ],
  legend: [[YELLOW, 'фотон'], [BLUE, 'орбиты']],

  makeTask() {
    const ni = pick([3, 4, 5, 6]);
    return { text: `Электрон в атоме водорода переходит на второй уровень и излучает свет с длиной волны ${ru(wlen(ni, 2), 0)} нм. С какого уровня он перешёл?`, fixed: { nf: 2 }, target: ni, hint: `\\dfrac{hc}{\\lambda}=13{,}6\\left(\\dfrac1{n_f^2}-\\dfrac1{n_i^2}\\right)` };
  },

  formulas(p, task) {
    const law = `E=13{,}6\\,\\text{эВ}\\left(\\dfrac1{n_f^2}-\\dfrac1{n_i^2}\\right),\\quad\\lambda=\\dfrac{1240}{E}`;
    if (task) return [law];
    if (p.ni <= p.nf) return [law, `\\text{перехода вниз нет}`];
    return [law, `E=${yellow(n(bohr(p.ni, p.nf), 2))}\\,\\text{эВ},\\quad\\lambda=${red(n(wlen(p.ni, p.nf), 0))}\\,\\text{нм}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const [pane, chart] = split(view, 0.55);
    const cx = pane.x + pane.w / 2;
    const cy = pane.y + pane.h / 2;
    const maxr = Math.min(pane.w, pane.h) / 2 - 10;
    dot(view, [cx, cy], 5, RED);
    for (let k = 1; k <= 7; k++) ring(view, [cx, cy], (maxr * k * k) / 49 + 8, 'rgba(124,196,255,0.35)', 1);
    const rr = (k: number) => (maxr * k * k) / 49 + 8;
    const ok = p.ni > p.nf;
    dot(view, [cx + rr(p.ni) * Math.cos(1), cy - rr(p.ni) * Math.sin(1)], 5, BLUE);
    if (ok) {
      const col = lineColor(wlen(p.ni, p.nf));
      line(view, cx + rr(p.ni) * Math.cos(1), cy - rr(p.ni) * Math.sin(1), cx + rr(p.nf) * Math.cos(1), cy - rr(p.nf) * Math.sin(1), 'rgba(255,255,255,0.4)', 1.5, [4, 3]);
      const px = cx + rr(p.ni) * Math.cos(1) + 28;
      const py = cy - rr(p.ni) * Math.sin(1) - 18;
      for (let i = 0; i < 24; i++) dot(view, [px + i * 3, py - i * 1.5 + Math.sin(i) * 3], 2, col);
    }
    // шкала длин волн
    const box = chart;
    slab(view, box.x, box.y + box.h / 2 - 28, box.w, 56, '#05050c', 6);
    const wx = (nm: number) => box.x + 10 + ((nm - 350) / 450) * (box.w - 20);
    for (const [ni, nf] of [[3, 2], [4, 2], [5, 2], [6, 2], [7, 2]]) {
      const w = wlen(ni, nf);
      line(view, wx(w), box.y + box.h / 2 - 22, wx(w), box.y + box.h / 2 + 22, lineColor(w), 3);
    }
    if (ok) {
      const w = wlen(p.ni, p.nf);
      if (w >= 350 && w <= 800) mark(view, [wx(w), box.y + box.h / 2], '#ffffff');
      text(view, `λ = ${ru(w, 0)} нм`, box.x + box.w / 2, box.y + box.h / 2 + 46, YELLOW);
    } else text(view, 'фотон не излучается', box.x + box.w / 2, box.y + box.h / 2 + 46, RED);
    hint(view, 'Линии на шкале — серия Бальмера (переходы на второй уровень)');
    finish(view, task ? 'Подбери начальный уровень' : ok ? `Фотон ${ru(bohr(p.ni, p.nf), 2)} эВ` : 'Электрон не может перейти вверх сам');
  },

  judge(p, task) {
    const ok = Math.round(p.ni) === task.target;
    return judged(ok, `Верно: с уровня ${task.target}.`, 'Эта линия имеет другую длину волны.');
  },
};

// ——— Опыт Резерфорда ———

const b90 = (Z: number, E: number) => (Z * 1.44) / E; // фм
const theta = (Z: number, E: number, b: number) => 2 * Math.atan((Z * 1.44) / (E * b));

export const rutherford: Scene = {
  alive: false,
  section: 'Атомы',
  nav: 'Опыт Резерфорда',
  title: 'Рассеяние альфа-частиц',
  subtitle: 'Почти все альфа-частицы пролетают сквозь золотую фольгу, но редкие отскакивают назад. Значит, весь положительный заряд собран в крошечном ядре.',
  params: [
    { key: 'Z', label: 'Заряд ядра Z', unit: '', color: RED, min: 10, max: 100, step: 1, value: 79 },
    { key: 'E', label: 'Энергия частицы', unit: 'МэВ', color: YELLOW, min: 1, max: 10, step: 0.1, value: 5 },
    { key: 'b', label: 'Прицельное расстояние', unit: 'фм', color: BLUE, min: 5, max: 100, step: 5, value: 25 },
  ],
  legend: [[YELLOW, 'альфа-частица'], [RED, 'ядро']],

  makeTask() {
    const [Z, E] = pick([[50, 7.2], [50, 3.6], [50, 2.4], [25, 1.8], [100, 7.2]] as [number, number][]);
    return { text: `Альфа-частица с энергией ${ru(E, 1)} МэВ летит на ядро с зарядом Z = ${Z}. Подбери прицельное расстояние, при котором она отклонится ровно на 90°.`, fixed: { Z, E }, target: b90(Z, E), hint: `\\operatorname{tg}\\dfrac\\theta2=\\dfrac{1{,}44\\,Z}{E\\,b}` };
  },

  formulas(p, task) {
    const law = `\\operatorname{tg}\\dfrac{\\theta}{2}=\\dfrac{1{,}44\\,Z}{E\\,b}`;
    if (task) return [law];
    return [law, `\\theta=${yellow(n((theta(p.Z, p.E, p.b) * 180) / Math.PI, 0))}^\\circ`];
  },

  duration: () => 3,

  draw(view, p, t, task) {
    stage(view, '#0e0e1c', '#05050c', '#ffd36a');
    const cx = view.w * 0.55;
    const cy = view.h / 2;
    const k = Math.min(1.6, (view.h - 150) / 2 / 100);
    glow(view, [cx, cy], 18, RED, 0.5);
    dot(view, [cx, cy], 7, RED);
    const th = theta(p.Z, p.E, p.b);
    const by = cy - p.b * k;
    // входящий луч
    line(view, 20, by, cx - 10, by, 'rgba(255,224,102,0.5)', 1.5, [6, 5]);
    const turn: P = [cx - 26, by];
    const prog = t > 0 ? Math.min(1, t / 2.5) : 1;
    const d: P = [Math.cos(th), Math.sin(th)];
    const endP: P = [turn[0] + d[0] * 400, by - d[1] * 400];
    const seg1 = Math.min(1, prog * 2);
    line(view, 20, by, 20 + (turn[0] - 20) * seg1, by, YELLOW, 2.5);
    if (prog > 0.5) {
      const s2 = (prog - 0.5) * 2;
      line(view, turn[0], by, turn[0] + (endP[0] - turn[0]) * s2, by + (endP[1] - by) * s2, YELLOW, 2.5);
    }
    text(view, `θ = ${ru((th * 180) / Math.PI, 0)}°`, cx + 70, cy - 70, YELLOW);
    text(view, `b = ${ru(p.b, 0)} фм`, 60, by - 10, '#c9d2e8', 'left');
    hint(view, 'Нажми «Запустить»: чем ближе к ядру, тем сильнее отклонение');
    finish(view, task ? 'Подбери прицельное расстояние' : `Отклонение ${ru((th * 180) / Math.PI, 0)}°`);
  },

  judge(p, task) {
    const ok = Math.abs(p.b - task.target) < 2.6;
    return judged(ok, `Верно: около ${ru(task.target, 0)} фм.`, p.b > task.target ? 'Пролетает слишком далеко: отклонение меньше 90°.' : 'Пролетает слишком близко: отклонение больше 90°.');
  },
};

// ——— Энергия связи ядра ———

const bePerA = (A: number) => {
  if (A < 2) return 0;
  const Z = A / (1.98 + 0.0155 * A ** (2 / 3));
  const B = 15.75 * A - 17.8 * A ** (2 / 3) - (0.711 * Z * (Z - 1)) / A ** (1 / 3) - (23.7 * (A - 2 * Z) ** 2) / A;
  return Math.max(0, B / A);
};
const bestBE = Math.max(...Array.from({ length: 237 }, (_, i) => bePerA(i + 4)));

export const binding: Scene = {
  alive: false,
  section: 'Кванты и ядро',
  nav: 'Энергия связи ядра',
  title: 'Самые устойчивые ядра',
  subtitle: 'Энергия связи на нуклон растёт до железа и никеля, а дальше медленно падает. Поэтому лёгкие ядра выгодно сливать, а тяжёлые делить.',
  params: [{ key: 'A', label: 'Число нуклонов A', unit: '', color: YELLOW, min: 4, max: 240, step: 1, value: 16 }],
  legend: [[YELLOW, 'энергия связи на нуклон'], [GREEN, 'выгоден синтез'], [RED, 'выгодно деление']],

  makeTask() {
    const thr = Math.floor((bestBE - 0.15) * 10) / 10;
    return { text: `Подбери ядро, у которого энергия связи на нуклон не меньше ${ru(thr, 1)} МэВ.`, fixed: {}, target: thr, hint: `\\varepsilon=\\dfrac{E_{\\text{св}}}{A}` };
  },

  formulas(p, task) {
    const law = `\\varepsilon=\\dfrac{E_{\\text{св}}}{A},\\qquad E_{\\text{св}}=\\Delta m\\,c^2`;
    if (task) return [law];
    return [law, `\\varepsilon(${blue(n(p.A, 0))})=${yellow(n(bePerA(p.A), 2))}\\,\\text{МэВ}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e0e1c', '#05050c', '#ffd36a');
    const box = fullBox(view);
    const at = plot(view, box, [{ color: YELLOW, value: bePerA, width: 3 }], { xmin: 0, xmax: 240, ymin: 0, ymax: 10, x: 'число нуклонов A', y: 'МэВ на нуклон' });
    const pk = at(60, bestBE);
    text(view, 'железо', pk[0], pk[1] - 14, '#c9d2e8');
    text(view, 'синтез →', at(20, 0)[0], box.y + 40, GREEN);
    text(view, '← деление', at(200, 0)[0], box.y + 40, RED);
    mark(view, at(p.A, bePerA(p.A)), YELLOW);
    hint(view, 'Вершина кривой — самые прочные ядра');
    finish(view, task ? 'Подбери ядро' : `При A = ${ru(p.A, 0)}: ${ru(bePerA(p.A), 2)} МэВ на нуклон`);
  },

  judge(p, task) {
    const ok = bePerA(p.A) >= task.target - 1e-6;
    return judged(ok, `Верно: ${ru(bePerA(p.A), 2)} МэВ на нуклон.`, `Здесь только ${ru(bePerA(p.A), 2)} МэВ на нуклон.`);
  },
};

// ——— Шкала электромагнитных волн ———

const BANDS: [string, number][] = [['гамма-излучение', 1e-11], ['рентгеновское излучение', 1e-8], ['ультрафиолет', 4e-7], ['видимый свет', 7.5e-7], ['инфракрасное излучение', 1e-3], ['микроволны', 1e-1], ['радиоволны', Infinity]];
const bandOf = (logL: number) => BANDS.findIndex(([, hi]) => 10 ** logL < hi);

export const spectrum: Scene = {
  alive: false,
  section: 'Волны и ток',
  nav: 'Шкала излучений',
  title: 'От радиоволн до гамма-лучей',
  subtitle: 'Радиоволны, свет и рентген — это один и тот же электромагнитный процесс, разный лишь в длине волны. Чем короче волна, тем выше частота и энергия фотона.',
  params: [{ key: 'lg', label: 'Длина волны, степень десяти', unit: '', color: YELLOW, min: -13, max: 5, step: 0.1, value: -6.3 }],
  legend: [[YELLOW, 'выбранная длина волны']],

  makeTask() {
    const i = pick([1, 2, 3, 5]);
    return { text: `Подбери длину волны, при которой излучение — ${['гамма-излучение', 'рентгеновское излучение', 'ультрафиолет', 'видимый свет', 'инфракрасное излучение', 'микроволны'][i]}.`, fixed: {}, target: i, hint: `f=\\dfrac{c}{\\lambda},\\quad E=hf` };
  },

  formulas(p, task) {
    const law = `c=\\lambda f,\\qquad E=hf=\\dfrac{hc}{\\lambda}`;
    if (task) return [law];
    const L = 10 ** p.lg;
    const f = 3e8 / L;
    const e = Math.floor(Math.log10(f));
    return [law, `\\lambda=10^{${n(p.lg, 1)}}\\,\\text{м},\\quad f=${yellow(n(f / 10 ** e, 1))}\\cdot10^{${e}}\\,\\text{Гц}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e0e1c', '#05050c', '#ffd36a');
    const x0 = 24;
    const x1 = view.w - 24;
    const y = view.h < 400 ? 104 : view.h / 2;
    const px = (lg: number) => x0 + ((lg + 13) / 18) * (x1 - x0);
    const colors = ['#b27cff', '#7cc4ff', '#9a6cff', '#ffe066', '#ff8a7a', '#6cff9a', '#8d9ac8'];
    let prev = -13;
    BANDS.forEach(([name, hi], i) => {
      const end = i === BANDS.length - 1 ? 5 : Math.log10(hi);
      const w = px(end) - px(prev);
      view.ctx.globalAlpha = 0.35;
      view.ctx.fillStyle = colors[i];
      view.ctx.fillRect(px(prev), y - 30, w, 60);
      view.ctx.globalAlpha = 1;
      if (w > 40) text(view, name.split(' ')[0], px(prev) + w / 2, y + (i % 2 ? 50 : -42), '#c9d2e8');
      prev = end;
    });
    for (let lg = -13; lg <= 5; lg += 2) {
      line(view, px(lg), y + 30, px(lg), y + 36, 'rgba(255,255,255,0.5)');
      text(view, `10${sup(lg)}`, px(lg), y + 78, 'rgba(255,255,255,0.55)');
    }
    line(view, px(p.lg), y - 44, px(p.lg), y + 44, YELLOW, 3);
    const L = 10 ** p.lg;
    text(view, `${BANDS[bandOf(p.lg)][0]}`, view.w / 2, 46, YELLOW);
    text(view, `E = ${sci(1240e-9 / L)} эВ`, view.w / 2, view.h - 62, '#c9d2e8');
    hint(view, 'Шкала логарифмическая: каждое деление — в десять раз');
    finish(view, task ? 'Подбери длину волны под условие' : `Длина волны ${sci(L)} м`);
  },

  judge(p, task) {
    const ok = bandOf(p.lg) === task.target;
    return judged(ok, 'Верно: диапазон совпал.', `Это ${BANDS[bandOf(p.lg)][0]}, а нужен другой диапазон.`);
  },
};

// ——— Степени десяти ———

const OBJECTS: [string, number][] = [['протон', -15], ['атом', -10], ['клетка', -5], ['человек', 0], ['гора', 4], ['Земля', 7], ['Солнце', 9], ['Солнечная система', 13], ['Галактика', 21], ['видимая Вселенная', 26]];

export const powers: Scene = {
  alive: false,
  section: 'Космос',
  nav: 'Степени десяти',
  title: 'Масштаб Вселенной',
  subtitle: 'От протона до видимой Вселенной размеры различаются в сорок с лишним порядков. Поэтому на таких шкалах считают степенями десяти.',
  params: [{ key: 'e', label: 'Размер, степень десяти (м)', unit: '', color: YELLOW, min: -15, max: 26, step: 1, value: 0 }],
  legend: [[YELLOW, 'выбранный размер']],

  makeTask() {
    const o = pick(OBJECTS.filter((x) => ['атом', 'клетка', 'Земля', 'Солнце', 'Солнечная система', 'Галактика'].includes(x[0])));
    return { text: `Какой степенью десяти (в метрах) измеряется размер объекта: ${o[0]}? Подбери показатель степени.`, fixed: {}, target: o[1], hint: `10^{k}\\,\\text{м}` };
  },

  formulas(p, task) {
    const law = `L=10^{k}\\,\\text{м}`;
    if (task) return [law];
    return [law, `10^{${n(p.e, 0)}}\\,\\text{м}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e0e1c', '#05050c', '#ffd36a');
    const x0 = 28;
    const x1 = view.w - 28;
    const y = view.h / 2 + 10;
    const px = (e: number) => x0 + ((e + 15) / 41) * (x1 - x0);
    line(view, x0, y, x1, y, '#8d9ac8', 2);
    for (let e = -15; e <= 26; e += 1) line(view, px(e), y - (e % 5 === 0 ? 8 : 4), px(e), y + (e % 5 === 0 ? 8 : 4), 'rgba(255,255,255,0.45)');
    for (let e = -15; e <= 25; e += 5) text(view, `${e}`, px(e), y + 24, 'rgba(255,255,255,0.55)');
    OBJECTS.forEach(([name, e], i) => {
      dot(view, [px(e), y], 4, BLUE);
      if (view.w > 480) {
        const half = name.length * 3.8 + 6;
        text(view, name, clamp(px(e), 6 + half, view.w - 6 - half), y + (i % 2 ? -22 : 44), 'rgba(201,210,232,0.8)');
      }
    });
    line(view, px(p.e), y - 40, px(p.e), y + 40, YELLOW, 3);
    const near = OBJECTS.reduce((a, b) => (Math.abs(b[1] - p.e) < Math.abs(a[1] - p.e) ? b : a));
    text(view, `10${sup(p.e)} м`, view.w / 2, 52, YELLOW);
    if (!task) text(view, `ближе всего: ${near[0]}`, view.w / 2, 76, '#c9d2e8');
    hint(view, 'Перемещай жёлтую линию по логарифмической шкале');
    finish(view, task ? 'Подбери показатель степени' : `10${sup(p.e)} м`);
  },

  judge(p, task) {
    const ok = Math.round(p.e) === task.target;
    return judged(ok, `Верно: показатель степени ${task.target}.`, p.e > task.target ? 'Показатель слишком велик: объект меньше.' : 'Показатель мал: объект больше.');
  },
};

// ——— Небесная сфера ———

export const celestial: Scene = {
  alive: false,
  section: 'Астрономия',
  nav: 'Небесная сфера',
  title: 'Суточное движение звёзд',
  subtitle: 'Звёзды за сутки описывают круги вокруг полюса мира. Если круг целиком над горизонтом, звезда никогда не заходит; высота полюса над горизонтом равна широте места.',
  params: [
    { key: 'phi', label: 'Широта места', unit: '°', color: BLUE, min: 0, max: 90, step: 5, value: 50 },
    { key: 'dec', label: 'Склонение звезды', unit: '°', color: YELLOW, min: -60, max: 90, step: 5, value: 40 },
  ],
  legend: [[YELLOW, 'путь над горизонтом'], [BLUE, 'путь под горизонтом']],

  makeTask() {
    const phi = pick([30, 40, 50, 60]);
    return { text: `Наблюдатель находится на широте ${phi}°. Подбери наименьшее склонение звезды, при котором она никогда не заходит.`, fixed: { phi }, target: 90 - phi, hint: `\\delta\\ge90^\\circ-\\varphi` };
  },

  formulas(p, task) {
    const law = `h_{\\text{полюса}}=\\varphi,\\qquad\\delta\\ge90^\\circ-\\varphi\\;\\Rightarrow\\;\\text{не заходит}`;
    if (task) return [law];
    const maxH = 90 - p.phi + p.dec;
    return [law, `h_{\\max}=${yellow(n(Math.min(maxH, 180 - maxH), 0))}^\\circ,\\quad90^\\circ-\\varphi=${blue(n(90 - p.phi, 0))}^\\circ`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0b1030', '#05060f', '#7cc4ff');
    const R = Math.min(view.w * 0.38, view.h * 0.5 - 40);
    const ox = view.w / 2;
    const oy = view.h - 90;
    arc(view, ox, oy, R, Math.PI, TAU, 'rgba(124,196,255,0.5)', 2);
    line(view, ox - R - 14, oy, ox + R + 14, oy, '#7a8aa8', 3);
    text(view, 'север', Math.max(ox - R - 8, 40), oy + 18, '#c9d2e8', 'right');
    text(view, 'юг', ox + R + 8, oy + 18, '#c9d2e8', 'left');
    const phi = (p.phi * Math.PI) / 180;
    const del = (p.dec * Math.PI) / 180;
    const axis: P = [-Math.cos(phi), -Math.sin(phi)];
    line(view, ox, oy, ox + axis[0] * R * 1.05, oy + axis[1] * R * 1.05, 'rgba(255,255,255,0.3)', 1, [5, 4]);
    dot(view, [ox + axis[0] * R, oy + axis[1] * R], 4, YELLOW);
    text(view, 'полюс мира', clamp(ox + axis[0] * R - 6, 82, view.w - 8), oy + axis[1] * R - 10, YELLOW, 'right');
    const perp: P = [-axis[1], axis[0]];
    const c: P = [ox + axis[0] * R * Math.sin(del), oy + axis[1] * R * Math.sin(del)];
    const half = R * Math.cos(del);
    const pts: P[] = [];
    for (let i = -20; i <= 20; i++) pts.push([c[0] + perp[0] * half * (i / 20), c[1] + perp[1] * half * (i / 20)]);
    let seg: P[] = [];
    let above = false;
    const flush = () => {
      if (seg.length > 1) stroke(view, seg, above ? YELLOW : BLUE, above ? 3 : 2, above ? [] : [4, 4]);
    };
    for (const q of pts) {
      const a = q[1] <= oy;
      if (seg.length && a !== above) {
        flush();
        seg = [seg[seg.length - 1]];
      }
      above = a;
      seg.push(q);
    }
    flush();
    hint(view, 'Жёлтая часть круга видна над горизонтом, синяя спрятана');
    finish(view, task ? 'Подбери склонение звезды' : p.dec >= 90 - p.phi ? 'Звезда не заходит' : p.dec <= p.phi - 90 ? 'Звезда не восходит' : 'Звезда восходит и заходит');
  },

  judge(p, task) {
    const ok = Math.abs(p.dec - task.target) < 0.1;
    return judged(ok, `Верно: склонение ${ru(task.target, 0)}°.`, p.dec > task.target ? 'Звезда не заходит, но можно меньше: ищи наименьшее.' : 'Звезда ещё заходит под горизонт.');
  },
};

// ——— Гравитационное замедление времени ———

const RE = 6371;
const netUs = (h: number) => {
  const r = (RE + h) * 1000;
  return 4.435e-3 * (1 / (RE * 1000) - 1.5 / r) * 86400 * 1e6;
};

export const gravTime: Scene = {
  alive: false,
  section: 'Относительность',
  nav: 'Время и гравитация',
  title: 'Часы на орбите спешат или отстают',
  subtitle: 'Спутниковые часы идут быстрее земных из-за слабой гравитации и медленнее из-за скорости. До высоты около трёх тысяч километров побеждает скорость, выше побеждает гравитация.',
  params: [{ key: 'h', label: 'Высота орбиты', unit: 'км', color: YELLOW, min: 200, max: 40000, step: 100, value: 20200 }],
  legend: [[YELLOW, 'уход часов за сутки']],

  makeTask() {
    return { text: 'На какой высоте орбиты спутниковые часы идут точно в ногу с земными, то есть суммарный уход равен нулю? Ответ с точностью до ста километров.', fixed: {}, target: (1.5 * RE) - RE, hint: `\\dfrac{GM}{c^2}\\left(\\dfrac1R-\\dfrac{3}{2r}\\right)=0` };
  },

  formulas(p, task) {
    const law = `\\dfrac{\\Delta t}{t}=\\dfrac{GM}{c^2}\\left(\\dfrac1R-\\dfrac1r\\right)-\\dfrac{GM}{2c^2r}`;
    if (task) return [law];
    return [law, `\\Delta t=${yellow(n(netUs(p.h), 1))}\\,\\text{мкс за сутки}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0b1030', '#05060f', '#7cc4ff');
    const box = fullBox(view);
    const at = plot(view, box, [{ color: YELLOW, value: netUs, width: 3 }], { xmin: 0, xmax: 40000, ymin: -25, ymax: 50, x: 'высота, км', y: 'мкс за сутки' });
    line(view, ...at(0, 0), ...at(40000, 0), 'rgba(255,255,255,0.4)', 1);
    mark(view, at(p.h, netUs(p.h)), YELLOW);
    text(view, 'GPS', at(20200, netUs(20200))[0], at(20200, netUs(20200))[1] - 14, GREEN);
    hint(view, 'Ниже нуля часы отстают, выше нуля — спешат');
    finish(view, task ? 'Подбери высоту орбиты' : `На высоте ${ru(p.h, 0)} км часы уходят на ${ru(netUs(p.h), 1)} мкс за сутки`);
  },

  judge(p, task) {
    const ok = Math.abs(p.h - task.target) <= 150;
    return judged(ok, `Верно: около ${ru(task.target, 0)} км.`, p.h > task.target ? 'Орбита слишком высока: часы уже спешат.' : 'Орбита слишком низка: часы ещё отстают.');
  },
};

// ——— Эффект Холла ———

const hall = (I: number, B: number, nn: number) => ((I * 1e-3 * (B / 1000)) / (nn * 1e20 * 1.6e-19 * 5e-4)) * 1000; // мВ

export const hallEffect: Scene = {
  alive: false,
  section: 'Электромагнетизм',
  nav: 'Эффект Холла',
  title: 'Поперечное напряжение в пластинке',
  subtitle: 'Магнитное поле отклоняет носители тока к одному краю пластинки, и между краями возникает напряжение Холла. Его знак показывает, чем несётся ток: электронами или дырками.',
  params: [
    { key: 'B', label: 'Магнитное поле', unit: 'мТл', color: BLUE, min: 50, max: 500, step: 50, value: 200 },
    { key: 'I', label: 'Ток', unit: 'мА', color: YELLOW, min: 1, max: 10, step: 1, value: 5 },
    { key: 'n', label: 'Концентрация носителей', unit: '10²⁰ м⁻³', color: GREEN, min: 1, max: 10, step: 1, value: 5 },
    { key: 'h', label: 'Носители — дырки (1 — да)', unit: '', color: RED, min: 0, max: 1, step: 1, value: 0 },
  ],
  legend: [[YELLOW, 'ток'], [BLUE, 'носители'], [RED, 'напряжение Холла']],

  makeTask() {
    const B = pick([100, 200, 300, 400]);
    return { text: `Через пластинку толщиной 0,5 мм идёт ток 5 мА, концентрация носителей 5·10²⁰ м⁻³. Напряжение Холла равно ${ru(hall(5, B, 5), 2)} мВ. Подбери магнитное поле.`, fixed: { I: 5, n: 5 }, target: B, hint: `U_H=\\dfrac{IB}{nqd}` };
  },

  formulas(p, task) {
    const law = `U_H=\\dfrac{IB}{n\\,q\\,d}`;
    if (task) return [law];
    return [law, `U_H=${red(n((p.h > 0.5 ? -1 : 1) * hall(p.I, p.B, p.n), 2))}\\,\\text{мВ}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const cx = view.w / 2;
    const cy = view.h / 2;
    const w = Math.min(300, view.w * 0.7);
    const h = Math.min(120, view.h * 0.3);
    slab(view, cx - w / 2, cy - h / 2, w, h, 'rgba(255,255,255,0.1)', 6);
    const U = hall(p.I, p.B, p.n) * (p.h > 0.5 ? -1 : 1);
    const shift = clamp(Math.abs(U) * 2, 0, 1) * (h / 2 - 14);
    for (let i = 0; i < 20; i++) {
      const x = cx - w / 2 + 12 + hash(i) * (w - 24);
      const base = cy + (hash(i + 30) - 0.5) * (h - 28) * 0.6;
      dot(view, [x, clamp(base + (p.h > 0.5 ? -1 : 1) * shift, cy - h / 2 + 8, cy + h / 2 - 8)], 4, p.h > 0.5 ? RED : BLUE);
    }
    vector(view, [cx - w / 2 - 36, cy], [cx - w / 2 - 2, cy], YELLOW, '');
    text(view, 'ток', cx - w / 2 - 36, cy - 12, YELLOW, 'left');
    text(view, `U = ${ru(U, 2)} мВ`, cx, cy + h / 2 + 34, RED);
    for (let i = 0; i < 12; i++) text(view, '×', cx - w / 2 + 8 + i * (w / 11), cy - h / 2 - 20, 'rgba(124,196,255,0.4)');
    hint(view, 'Поле направлено от нас: × — линии поля, уходящие за экран');
    finish(view, task ? 'Подбери магнитное поле' : `Напряжение Холла ${ru(U, 2)} мВ`);
  },

  judge(p, task) {
    const ok = Math.abs(p.B - task.target) < 1;
    return judged(ok, `Верно: ${ru(task.target, 0)} мТл.`, p.B > task.target ? 'Поле слишком сильное: напряжение больше.' : 'Поле слабое: напряжение меньше.');
  },
};

// ——— Геостационарная орбита ———

const GMe = 3.986e5; // км³/с²
const periodH = (h: number) => (TAU * Math.sqrt((RE + h) ** 3 / GMe)) / 3600;

export const geo: Scene = {
  alive: true,
  section: 'Космос',
  nav: 'Геостационарная орбита',
  title: 'Спутник, который «висит» над точкой',
  subtitle: 'Если период спутника равен суткам, он вращается вместе с Землёй и остаётся над одной точкой. Для этого он должен летать на высоте около 36 тысяч километров.',
  params: [{ key: 'h', label: 'Высота орбиты', unit: 'км', color: YELLOW, min: 500, max: 60000, step: 100, value: 20000 }],
  legend: [[YELLOW, 'спутник'], [RED, 'точка на Земле']],

  makeTask() {
    return { text: 'На какой высоте над Землёй спутник делает один оборот за звёздные сутки (23,93 часа) и висит над точкой? Ответ с точностью до ста километров.', fixed: {}, target: 35786, hint: `T=2\\pi\\sqrt{\\dfrac{(R+h)^3}{GM}}` };
  },

  formulas(p, task) {
    const law = `T=2\\pi\\sqrt{\\dfrac{(R+h)^3}{GM}}`;
    if (task) return [law];
    return [law, `T=${yellow(n(periodH(p.h), 1))}\\,\\text{ч}`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#0b1030', '#05060f', '#7cc4ff');
    const [pane, chart] = split(view, 0.55);
    const cx = pane.x + pane.w / 2;
    const cy = pane.y + pane.h / 2;
    const scale = (Math.min(pane.w, pane.h) / 2 - 12) / (RE + 40000);
    const rE = RE * scale;
    const rs = (RE + p.h) * scale;
    const time = (clock0(t, clock) % 24) * 1; // условные часы: 1 с = 1 ч
    const aE = (time / 23.93) * TAU;
    const aS = (time / periodH(p.h)) * TAU;
    ring(view, [cx, cy], rs, 'rgba(255,255,255,0.2)', 1);
    dot(view, [cx, cy], rE, '#2f6fb8');
    const ground: P = [cx + rE * Math.cos(aE), cy - rE * Math.sin(aE)];
    dot(view, ground, 4, RED);
    const sat: P = [cx + rs * Math.cos(aS), cy - rs * Math.sin(aS)];
    dot(view, sat, 5, YELLOW);
    line(view, cx, cy, ground[0], ground[1], 'rgba(255,107,107,0.4)', 1);
    const at = plot(view, chart, [{ color: YELLOW, value: periodH, width: 3 }], { xmin: 0, xmax: 60000, ymin: 0, ymax: 40, x: 'высота, км', y: 'период, ч' });
    line(view, ...at(0, 23.93), ...at(60000, 23.93), GREEN, 1.2, [5, 4]);
    mark(view, at(p.h, periodH(p.h)), YELLOW);
    hint(view, 'Нажми «Запустить» или смотри: красная точка и спутник совпадают на 36 000 км');
    finish(view, task ? 'Подбери высоту орбиты' : `Период ${ru(periodH(p.h), 1)} ч`);
  },

  judge(p, task) {
    const ok = Math.abs(p.h - task.target) <= 160;
    return judged(ok, `Верно: около ${ru(task.target, 0)} км.`, p.h > task.target ? 'Орбита высока: спутник отстаёт от Земли.' : 'Орбита низка: спутник обгоняет Землю.');
  },
};

// ——— Маятник Фуко ———

export const foucault: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Маятник Фуко',
  title: 'Маятник, который показывает вращение Земли',
  subtitle: 'Плоскость качаний маятника остаётся неизменной, а Земля поворачивается под ним. На полюсе оборот занимает сутки, на экваторе поворота нет совсем.',
  params: [
    { key: 'phi', label: 'Широта', unit: '°', color: BLUE, min: 0, max: 90, step: 5, value: 45 },
    { key: 'hr', label: 'Время наблюдения', unit: 'ч', color: YELLOW, min: 0, max: 24, step: 1, value: 6 },
  ],
  legend: [[YELLOW, 'плоскость качаний'], [BLUE, 'исходное направление']],

  makeTask() {
    const phi = pick([30, 40, 50, 60]);
    return { text: `За 8 часов плоскость качаний маятника Фуко повернулась на ${ru(15 * Math.sin((phi * Math.PI) / 180) * 8, 0)}°. Определи широту места.`, fixed: { hr: 8 }, target: phi, hint: `\\Delta\\alpha=15^\\circ\\cdot\\sin\\varphi\\cdot t` };
  },

  formulas(p, task) {
    const law = `\\Delta\\alpha=15^\\circ\\sin\\varphi\\cdot t_{\\text{ч}}`;
    if (task) return [law];
    return [law, `\\Delta\\alpha=15\\cdot${blue(n(Math.sin((p.phi * Math.PI) / 180), 2))}\\cdot${yellow(n(p.hr, 0))}=${yellow(n(15 * Math.sin((p.phi * Math.PI) / 180) * p.hr, 0))}^\\circ`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const cx = view.w / 2;
    const cy = view.h / 2 + 4;
    const R = Math.min(view.w, view.h) * 0.33;
    ring(view, [cx, cy], R + 14, 'rgba(255,255,255,0.25)', 1.5);
    const rot = (15 * Math.sin((p.phi * Math.PI) / 180) * p.hr * Math.PI) / 180;
    line(view, cx - R, cy, cx + R, cy, BLUE, 2, [5, 4]);
    line(view, cx - R * Math.cos(rot), cy + R * Math.sin(rot), cx + R * Math.cos(rot), cy - R * Math.sin(rot), YELLOW, 3);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      line(view, cx + (R + 14) * Math.cos(a), cy + (R + 14) * Math.sin(a), cx + (R + (i % 6 === 0 ? 24 : 20)) * Math.cos(a), cy + (R + (i % 6 === 0 ? 24 : 20)) * Math.sin(a), 'rgba(255,255,255,0.4)');
    }
    dot(view, [cx, cy], 4, '#fff');
    arc(view, cx, cy, R * 0.45, -rot, 0, GREEN, 2);
    text(view, `${ru((rot * 180) / Math.PI, 0)}°`, cx + R * 0.5, cy - 12, GREEN, 'left');
    hint(view, 'Вид сверху: пол под маятником медленно поворачивается');
    finish(view, task ? 'Подбери широту места' : `За ${ru(p.hr, 0)} ч плоскость повернулась на ${ru((rot * 180) / Math.PI, 0)}°`);
  },

  judge(p, task) {
    const ok = Math.abs(p.phi - task.target) < 0.1;
    return judged(ok, `Верно: широта ${ru(task.target, 0)}°.`, p.phi > task.target ? 'Широта велика: поворот был бы больше.' : 'Широта мала: поворот был бы меньше.');
  },
};

// ——— Связанные маятники ———

const beatT = (k: number) => 1 / (Math.sqrt(1 + 2 * k) - 1);

export const coupled: Scene = {
  alive: true,
  section: 'Механика',
  nav: 'Связанные маятники',
  title: 'Биения: энергия перетекает',
  subtitle: 'Два одинаковых маятника, соединённых пружиной, по очереди передают друг другу энергию. Чем жёстче связь, тем быстрее идёт обмен.',
  params: [{ key: 'k', label: 'Жёсткость связи', unit: '', color: YELLOW, min: 0.05, max: 0.5, step: 0.05, value: 0.2 }],
  legend: [[BLUE, 'первый маятник'], [RED, 'второй маятник']],

  makeTask() {
    const k = pick([0.1, 0.2, 0.3, 0.4]);
    return { text: `Период каждого маятника 1 с. Энергия полностью переходит от одного маятника к другому за ${ru(beatT(k) / 2, 1)} с. Подбери жёсткость связи.`, fixed: {}, target: k, hint: `T_{\\text{бит}}=\\dfrac{T_0}{\\sqrt{1+2k}-1}` };
  },

  formulas(p, task) {
    const law = `\\omega_1=\\omega_0,\\quad\\omega_2=\\omega_0\\sqrt{1+2k}`;
    if (task) return [law];
    return [law, `T_{\\text{бит}}=${yellow(n(beatT(p.k), 1))}\\,\\text{с}`];
  },

  duration: () => 12,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const [pane, chart] = split(view, 0.5);
    const now = clock0(t, clock);
    const w1 = TAU;
    const w2 = TAU * Math.sqrt(1 + 2 * p.k);
    const x1 = (s: number) => 0.5 * (Math.cos(w1 * s) + Math.cos(w2 * s));
    const x2 = (s: number) => 0.5 * (Math.cos(w1 * s) - Math.cos(w2 * s));
    const top = pane.y + 20;
    const L = Math.min(pane.h - 60, 110);
    line(view, pane.x + 20, top, pane.x + pane.w - 20, top, '#8d9ac8', 3);
    const a = pane.x + pane.w * 0.3;
    const b = pane.x + pane.w * 0.7;
    const amp = Math.min(pane.w * 0.14, 50);
    const p1: P = [a + x1(now) * amp, top + L];
    const p2: P = [b + x2(now) * amp, top + L];
    line(view, a, top, p1[0], p1[1], '#c9d2e8', 1.5);
    line(view, b, top, p2[0], p2[1], '#c9d2e8', 1.5);
    stroke(view, [[p1[0], top + L * 0.55], [p2[0], top + L * 0.55]], YELLOW, 1.5, [3, 3]);
    dot(view, p1, 10, BLUE);
    dot(view, p2, 10, RED);
    const at = plot(view, chart, [{ color: BLUE, value: (s) => x1(s), width: 2 }, { color: RED, value: (s) => x2(s), width: 2 }], { xmin: 0, xmax: 10, ymin: -1, ymax: 1, x: 'время, с', y: 'отклонение' });
    mark(view, at(now % 10, x1(now % 10)), BLUE);
    mark(view, at(now % 10, x2(now % 10)), RED);
    hint(view, 'Один маятник затихает, другой раскачивается');
    finish(view, task ? 'Подбери жёсткость связи' : `Период биений ${ru(beatT(p.k), 1)} с`);
  },

  judge(p, task) {
    const ok = Math.abs(p.k - task.target) < 0.01;
    return judged(ok, `Верно: жёсткость ${ru(task.target, 1)}.`, p.k > task.target ? 'Связь жёсткая: обмен был бы быстрее.' : 'Связь слабая: обмен был бы медленнее.');
  },
};

export const pack6Scenes: Scene[] = [network, rlc, diode, massSpec, bohrAtom, rutherford, binding, spectrum, powers, celestial, gravTime, hallEffect, geo, foucault, coupled];
void PURPLE;
void green;
