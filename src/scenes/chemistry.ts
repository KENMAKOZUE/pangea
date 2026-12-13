// Химия: таблица Менделеева, газ в поршне, уравнивание реакций.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { ball, blend, drift, electron, flame, glow, molecule, tint } from './chem-art.ts';
import { caption, step } from './euclid.ts';
import { noise } from './sky.ts';

/** Первые 54 элемента: [знак, название, округлённая атомная масса]. */
export const ELEMENTS: [string, string, number][] = [
  ['H', 'Водород', 1.008], ['He', 'Гелий', 4.003], ['Li', 'Литий', 6.94], ['Be', 'Бериллий', 9.012], ['B', 'Бор', 10.81], ['C', 'Углерод', 12.01],
  ['N', 'Азот', 14.01], ['O', 'Кислород', 16], ['F', 'Фтор', 19], ['Ne', 'Неон', 20.18], ['Na', 'Натрий', 22.99], ['Mg', 'Магний', 24.31],
  ['Al', 'Алюминий', 26.98], ['Si', 'Кремний', 28.09], ['P', 'Фосфор', 30.97], ['S', 'Сера', 32.06], ['Cl', 'Хлор', 35.45], ['Ar', 'Аргон', 39.95],
  ['K', 'Калий', 39.1], ['Ca', 'Кальций', 40.08], ['Sc', 'Скандий', 44.96], ['Ti', 'Титан', 47.87], ['V', 'Ванадий', 50.94], ['Cr', 'Хром', 52],
  ['Mn', 'Марганец', 54.94], ['Fe', 'Железо', 55.85], ['Co', 'Кобальт', 58.93], ['Ni', 'Никель', 58.69], ['Cu', 'Медь', 63.55], ['Zn', 'Цинк', 65.38],
  ['Ga', 'Галлий', 69.72], ['Ge', 'Германий', 72.63], ['As', 'Мышьяк', 74.92], ['Se', 'Селен', 78.97], ['Br', 'Бром', 79.9], ['Kr', 'Криптон', 83.8],
  ['Rb', 'Рубидий', 85.47], ['Sr', 'Стронций', 87.62], ['Y', 'Иттрий', 88.91], ['Zr', 'Цирконий', 91.22], ['Nb', 'Ниобий', 92.91], ['Mo', 'Молибден', 95.95],
  ['Tc', 'Технеций', 98], ['Ru', 'Рутений', 101.1], ['Rh', 'Родий', 102.9], ['Pd', 'Палладий', 106.4], ['Ag', 'Серебро', 107.9], ['Cd', 'Кадмий', 112.4],
  ['In', 'Индий', 114.8], ['Sn', 'Олово', 118.7], ['Sb', 'Сурьма', 121.8], ['Te', 'Теллур', 127.6], ['I', 'Йод', 126.9], ['Xe', 'Ксенон', 131.3],
];

/** Электроны по слоям в основном состоянии. */
export function shells(z: number): number[] {
  if (z <= 18) return [Math.min(z, 2), Math.min(Math.max(z - 2, 0), 8), Math.max(z - 10, 0)].filter((k) => k > 0);
  if (z <= 20) return [2, 8, 8, z - 18];
  if (z <= 30) {
    const outer = z === 24 || z === 29 ? 1 : 2;
    return [2, 8, z - 10 - outer, outer];
  }
  if (z <= 36) return [2, 8, 18, z - 28];
  if (z <= 38) return [2, 8, 18, 8, z - 36];
  if (z <= 48) {
    const outer = z === 46 ? 0 : [41, 42, 44, 45, 47].includes(z) ? 1 : 2;
    return [2, 8, 18, z - 28 - outer, outer].filter((k) => k > 0);
  }
  return [2, 8, 18, 18, z - 46];
}

/** Место в таблице: [группа 1..18, период]. */
export function cell(z: number): [number, number] {
  if (z <= 2) return [z === 1 ? 1 : 18, 1];
  if (z <= 18) {
    const k = (z - 3) % 8;
    return [k < 2 ? k + 1 : k + 11, z <= 10 ? 2 : 3];
  }
  return [((z - 19) % 18) + 1, z <= 36 ? 4 : 5];
}

/** Семейство элемента и цвет его клетки. */
export function family(z: number): [name: string, color: string] {
  const [group] = cell(z);
  if (group === 18) return ['благородный газ', '#4b3a78'];
  if (z === 1) return ['неметалл', '#2f5d3a'];
  if (group === 1) return ['щелочной металл', '#7a3030'];
  if (group === 2) return ['щёлочноземельный металл', '#7a5326'];
  if (group === 17) return ['галоген', '#1f5a66'];
  if (group >= 3 && group <= 12) return ['переходный металл', '#3b4560'];
  if ([5, 14, 32, 33, 51, 52].includes(z)) return ['полуметалл', '#5c5a2c'];
  if ([6, 7, 8, 15, 16, 34].includes(z)) return ['неметалл', '#2f5d3a'];
  return ['металл', '#4a4a50'];
}

/** Размер клетки и отступ таблицы на данном холсте. */
function grid({ w, h }: View) {
  const size = Math.min((w - 16) / 18, (h * 0.34) / 5);
  return { size, left: (w - size * 18) / 2 };
}

export const table: Scene = {
  alive: true,
  tap(view, _p, x, y) {
    const { size, left } = grid(view);
    for (let z = 1; z <= ELEMENTS.length; z++) {
      const [column, period] = cell(z);
      const cx = left + (column - 1) * size;
      const cy = 8 + (period - 1) * size;
      if (x >= cx && x < cx + size && y >= cy && y < cy + size) return { z };
    }
    return null;
  },
  section: 'Атомы',
  nav: 'Таблица Менделеева',
  title: 'Таблица Менделеева и атом',
  subtitle: 'Нажми на клетку. Номер элемента — число протонов и электронов; в одном столбце снаружи электронов поровну.',
  params: [{ key: 'z', label: 'Номер элемента', unit: '', color: YELLOW, min: 1, max: 54, step: 1, value: 11 }],
  legend: [['#a84444', 'щелочные'], ['#b07a3a', 'щёлочноземельные'], ['#56648c', 'переходные металлы'], ['#44804f', 'неметаллы'], ['#2f8494', 'галогены'], ['#6c55ad', 'благородные газы'], [YELLOW, 'выбранный']],

  makeTask() {
    const z = pick([6, 8, 10, 11, 17, 20, 26, 29, 47]);
    const by = shells(z);
    return {
      text: `Найди элемент, у которого электроны по слоям: ${by.join(', ')}.`,
      fixed: {},
      target: z,
      hint: `\\text{номер элемента}=\\text{сумме электронов по слоям}`,
    };
  },

  formulas(p, task) {
    const law = `\\text{номер }${yellow('Z')}=\\text{протоны}=\\text{электроны}`;
    if (task) return [law];
    const [symbol, , mass] = ELEMENTS[p.z - 1];
    return [law, `\\text{${symbol}}:\\;${yellow('Z')}=${yellow(p.z)},\\quad \\text{масса}\\approx ${n(mass, 2)}`, `\\text{слои: }${blue(shells(p.z).join(',\\;'))}`];
  },

  duration: () => 6,


  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const { size, left } = grid(view);
    const [group] = cell(p.z);
    const c = view.ctx;
    const tile = (z: number, grow: number) => {
      const [column, period] = cell(z);
      const x = left + (column - 1) * size + 1 - grow;
      const y = 8 + (period - 1) * size + 1 - grow;
      const side = size - 2 + grow * 2;
      c.fillStyle = z === p.z ? YELLOW : family(z)[1];
      c.beginPath();
      c.roundRect(x, y, side, side, Math.min(5, size * 0.2));
      c.fill();
      if (column === group && z !== p.z) { // тот же столбец обведён
        c.strokeStyle = 'rgba(255,255,255,0.7)';
        c.lineWidth = 1;
        c.stroke();
      }
      if (size >= 15) text(view, ELEMENTS[z - 1][0], x + side / 2, y + side / 2 + 4, z === p.z ? '#000' : '#e4e4ea');
    };
    for (let z = 1; z <= ELEMENTS.length; z++) if (z !== p.z) tile(z, 0);
    const [column, period] = cell(p.z);
    glow(view, [left + (column - 0.5) * size, 8 + (period - 0.5) * size], size * 1.8, '#ffd97a', 0.5);
    tile(p.z, size * 0.14 + Math.sin(clock * 4) * size * 0.04);
    // атом: ядро и электроны на слоях
    const by = shells(p.z);
    const top = 8 + size * 5 + 6;
    const mid: P = [w / 2, (top + h - 30) / 2];
    const radius = Math.min(w / 2 - 14, (h - 30 - top) / 2 - 6);
    glow(view, mid, radius, family(p.z)[1], 0.35);
    glow(view, mid, radius * 0.4, '#ff8a7a', 0.3);
    for (let i = 0; i < p.z; i++) {
      const r = Math.sqrt((i + 0.5) / p.z) * Math.min(radius * 0.17, 8 + p.z * 0.35);
      const jitter = Math.sin(clock * 7 + i * 3) * 0.7;
      ball(view, [mid[0] + r * Math.cos(i * 2.4) + jitter, mid[1] + r * Math.sin(i * 2.4) - jitter], 3.6, i % 2 ? '#9aa0ad' : '#ff8a7a');
    }
    by.forEach((count, k) => {
      const r = radius * (0.3 + (0.7 * (k + 1)) / by.length);
      const outer = k === by.length - 1;
      ring(view, mid, r, outer ? 'rgba(140,233,154,0.25)' : 'rgba(160,170,210,0.18)', 1);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + clock * (0.9 / (k + 1)) + k;
        // короткий хвост показывает направление движения
        for (let j = 3; j > 0; j--) dot(view, [mid[0] + r * Math.cos(a - j * 0.07), mid[1] + r * Math.sin(a - j * 0.07)], 3.2 - j * 0.5, outer ? '#8ce99a' : '#7cc4ff', 0.3 - j * 0.07);
        electron(view, [mid[0] + r * Math.cos(a), mid[1] + r * Math.sin(a)], 3.4, outer ? '#8ce99a' : '#7cc4ff');
      }
    });
    const [symbol, name] = ELEMENTS[p.z - 1];
    caption(view, task && t < 6 ? `Слои: ${by.join(', ')}` : `${p.z}. ${symbol} — ${name}, ${family(p.z)[0]}. Слои: ${by.join(', ')}`);
  },

  judge(p, task) {
    return p.z === task.target
      ? { ok: true, message: `Верно: это ${ELEMENTS[p.z - 1][1].toLowerCase()}.` }
      : { ok: false, message: `Это ${ELEMENTS[p.z - 1][1].toLowerCase()}, слои: ${shells(p.z).join(', ')}.` };
  },
};

/** Давление идеального газа в кПа: nRT/V, V в литрах. */
export const pressure = (p: Values) => (p.mol * 8.314 * p.T) / p.V;

/** Отражение от стенок: положение в отрезке 0..1. */
const bounce = (x: number) => 1 - Math.abs((((x % 2) + 2) % 2) - 1);

export const gas: Scene = {
  alive: true,
  section: 'Вещества',
  nav: 'Газ в поршне',
  title: 'Почему газ давит',
  subtitle: 'Молекулы бьются о стенки. Меньше объём или выше температура — удары чаще и сильнее.',
  params: [
    { key: 'T', label: 'Температура', unit: 'К', color: RED, min: 100, max: 600, step: 50, value: 300 },
    { key: 'V', label: 'Объём', unit: 'л', color: BLUE, min: 5, max: 50, step: 1, value: 25 },
    { key: 'mol', label: 'Количество газа', unit: 'моль', color: GREEN, min: 0.5, max: 3, step: 0.5, value: 1 },
  ],
  legend: [[RED, 'быстрота молекул — температура'], [BLUE, 'объём'], [GREEN, 'число молекул'], [YELLOW, 'давление']],

  makeTask() {
    const [T, mol, V] = pick([[300, 1, 10], [400, 1, 20], [300, 2, 40], [500, 1.5, 25], [200, 1, 8]]);
    const target = Math.round(pressure({ T, mol, V }));
    return {
      text: `Подбери объём так, чтобы давление было ${target} кПа.`,
      fixed: { T, mol },
      target,
      hint: `${yellow('p')}=\\dfrac{${green('\\nu')}R${red('T')}}{${blue('V')}},\\quad R=8{,}314`,
    };
  },

  formulas(p, task) {
    const law = `${yellow('p')}${blue('V')}=${green('\\nu')}R${red('T')}`;
    if (task) return [law];
    return [law, `${yellow('p')}=${yellow(n(pressure(p), 0))}\\,\\text{кПа}\\approx ${n(pressure(p) / 101.3, 2)}\\,\\text{атм}`];
  },

  duration: () => 8,


  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const left = 24;
    const top = 50;
    const bottom = h - 88;
    const full = w - 130;
    // при запуске поршень плавно едет от 25 литров к выбранному объёму
    const volume = t > 0 ? 25 + (p.V - 25) * step(t, 0, 2.6) : p.V;
    const now = pressure({ ...p, V: volume });
    const right = left + (full * volume) / 50;
    const c = view.ctx;
    const heat = (p.T - 100) / 500;
    const air = c.createLinearGradient(0, top, 0, bottom);
    air.addColorStop(0, `rgba(${Math.round(70 + 170 * heat)},70,${Math.round(220 - 160 * heat)},0.08)`);
    air.addColorStop(1, `rgba(${Math.round(70 + 170 * heat)},70,${Math.round(220 - 160 * heat)},0.24)`);
    c.fillStyle = air;
    c.fillRect(left, top, right - left, bottom - top);
    for (const y of [top, bottom]) line(view, left, y, left + full + 8, y, 'rgba(215,232,255,0.6)', 3);
    line(view, left, top, left, bottom, 'rgba(215,232,255,0.6)', 3);
    const fly = drift('gas-box', clock, Math.sqrt(p.T / 300) * 120);
    const count = Math.round(p.mol * 40);
    const color = blend('#7cc4ff', '#ff8a7a', heat);
    for (let i = 0; i < count; i++) {
      const a = noise(i + 60) * Math.PI * 2;
      const own = 0.6 + 0.8 * noise(i + 160);
      const place = (path: number): P => [
        left + 8 + bounce(noise(i + 260) + (Math.cos(a) * path * own) / (right - left - 16)) * (right - left - 16),
        top + 8 + bounce(noise(i + 360) + (Math.sin(a) * path * own) / (bottom - top - 16)) * (bottom - top - 16),
      ];
      const at = place(fly);
      const before = place(fly - 6 - heat * 14);
      c.lineCap = 'round';
      if (Math.hypot(at[0] - before[0], at[1] - before[1]) < 34) line(view, ...before, ...at, tint(color, 0.35), 5);
      c.lineCap = 'butt';
      ball(view, at, 5, color);
      // искра там, где молекула ударилась о стенку
      if (at[0] > right - 13 || at[0] < left + 13 || at[1] < top + 13 || at[1] > bottom - 13) glow(view, at, 14, '#ffe79a', 0.55);
    }
    // поршень со штоком
    const metal = c.createLinearGradient(right - 7, 0, right + 9, 0);
    metal.addColorStop(0, '#6a7080');
    metal.addColorStop(0.4, '#e3e8f2');
    metal.addColorStop(1, '#585e6c');
    c.fillStyle = metal;
    c.beginPath();
    c.roundRect(right - 6, top + 2, 14, bottom - top - 4, 5);
    c.fill();
    const axis = (top + bottom) / 2;
    c.fillRect(right + 8, axis - 4, left + full + 20 - right - 8, 8);
    ball(view, [left + full + 22, axis], 9, '#9aa0ad');
    for (let i = 1; i <= 3; i++) flame(view, left + ((right - left) * i) / 4, bottom + 46, heat, clock + i);
    // манометр
    const dial: P = [w - 52, 52];
    glow(view, dial, 58, '#ffd97a', 0.12);
    ring(view, dial, 34, '#8b8f9c', 3);
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (0.75 + 0.15 * i);
      line(view, dial[0] + 26 * Math.cos(a), dial[1] + 26 * Math.sin(a), dial[0] + 31 * Math.cos(a), dial[1] + 31 * Math.sin(a), '#666', 1.5);
    }
    const angle = Math.PI * (0.75 + 1.5 * Math.min(1, now / 1500)) + Math.sin(clock * 31) * 0.012;
    vector(view, dial, [dial[0] + 27 * Math.cos(angle), dial[1] + 27 * Math.sin(angle)], YELLOW);
    dot(view, dial, 3.5, '#ddd');
    text(view, `${ru(now, 0)} кПа`, dial[0], dial[1] + 52, YELLOW);
    caption(view, `${ru(volume, 0)} л, ${p.T} К, ${ru(p.mol)} моль`);
  },

  judge(p, task) {
    const got = pressure(p);
    return Math.abs(got - task.target) < 1
      ? { ok: true, message: `Верно: ${ru(got, 0)} кПа.` }
      : { ok: false, message: `Получилось ${ru(got, 0)} кПа: ${got > task.target ? 'слишком тесно' : 'слишком просторно'}.` };
  },
};

type Molecule = Record<string, number>;
/** Реакции: два вещества слева, до двух справа; answer — наименьшие целые коэффициенты. */
export const REACTIONS: { left: [string, Molecule][]; right: [string, Molecule][]; answer: number[] }[] = [
  { left: [['H₂', { H: 2 }], ['O₂', { O: 2 }]], right: [['H₂O', { H: 2, O: 1 }]], answer: [2, 1, 2] },
  { left: [['N₂', { N: 2 }], ['H₂', { H: 2 }]], right: [['NH₃', { N: 1, H: 3 }]], answer: [1, 3, 2] },
  { left: [['CH₄', { C: 1, H: 4 }], ['O₂', { O: 2 }]], right: [['CO₂', { C: 1, O: 2 }], ['H₂O', { H: 2, O: 1 }]], answer: [1, 2, 1, 2] },
  { left: [['Fe', { Fe: 1 }], ['O₂', { O: 2 }]], right: [['Fe₂O₃', { Fe: 2, O: 3 }]], answer: [4, 3, 2] },
  { left: [['C₃H₈', { C: 3, H: 8 }], ['O₂', { O: 2 }]], right: [['CO₂', { C: 1, O: 2 }], ['H₂O', { H: 2, O: 1 }]], answer: [1, 5, 3, 4] },
];

/** Сколько атомов каждого сорта слева и справа. */
export function count(p: Values) {
  const reaction = REACTIONS[p.r - 1];
  const coef = [p.a, p.b, p.c, p.d];
  const total = (side: [string, Molecule][], from: number) => {
    const sum: Molecule = {};
    side.forEach(([, atoms], i) => {
      for (const [name, k] of Object.entries(atoms)) sum[name] = (sum[name] ?? 0) + k * coef[from + i];
    });
    return sum;
  };
  const left = total(reaction.left, 0);
  const right = total(reaction.right, 2);
  return { left, right, balanced: Object.keys(left).every((k) => left[k] === right[k]) };
}

export const balance: Scene = {
  alive: true,
  section: 'Реакции',
  nav: 'Уравнять реакцию',
  title: 'Атомы не исчезают',
  subtitle: 'Подбери коэффициенты так, чтобы атомов каждого сорта слева и справа было поровну.',
  params: [
    { key: 'r', label: 'Реакция', unit: '', color: YELLOW, min: 1, max: 5, step: 1, value: 1 },
    { key: 'a', label: 'Первое вещество слева', unit: '×', color: GREEN, min: 1, max: 8, step: 1, value: 1 },
    { key: 'b', label: 'Второе вещество слева', unit: '×', color: GREEN, min: 1, max: 8, step: 1, value: 1 },
    { key: 'c', label: 'Первое вещество справа', unit: '×', color: BLUE, min: 1, max: 8, step: 1, value: 1 },
    { key: 'd', label: 'Второе вещество справа (если есть)', unit: '×', color: BLUE, min: 1, max: 8, step: 1, value: 1 },
  ],
  legend: [['#e8e8e8', 'водород'], [RED, 'кислород'], [BLUE, 'азот'], ['#666', 'углерод'], [PURPLE, 'железо']],

  makeTask() {
    const r = pick([1, 2, 3, 4, 5]);
    const { left, right } = REACTIONS[r - 1];
    const side = (list: [string, Molecule][]) => list.map(([name]) => name).join(' + ');
    return {
      text: `Уравняй: ${side(left)} → ${side(right)}. Нужны наименьшие целые числа.`,
      fixed: (right.length === 1 ? { r, d: 1 } : { r }) as Values,
      hidden: right.length === 1 ? ['r', 'd'] : ['r'],
      target: r,
      hint: `\\text{начни с элемента, который есть только в одном веществе с каждой стороны}`,
    };
  },

  formulas(p) {
    const { left, right } = count(p);
    return [`\\text{атомы только перегруппировываются}`,
      ...Object.keys(left).map((k) => `\\text{${k}}:\\;${green(left[k])}${left[k] === right[k] ? '=' : '\\neq'}${blue(right[k])}`)];
  },

  duration: () => 3,


  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const { left: l, right: r, balanced } = count(p);
    const reaction = REACTIONS[p.r - 1];
    const sum = (m: Molecule) => Object.values(m).reduce((a, b) => a + b, 0);
    const c = view.ctx;
    // весы: перекос в сторону, где атомов больше; после запуска качаются и успокаиваются
    const tilt = balanced ? 0 : Math.max(-0.15, Math.min(0.15, (sum(r) - sum(l)) * 0.02 || 0.05));
    const swing = tilt * (t === 0 ? 1 : 1 + Math.cos(t * 7) * Math.exp(-t * 2)) + Math.sin(clock * 1.6) * (balanced ? 0.006 : 0.012);
    const mid: P = [w / 2, h * 0.56];
    const arm = w * 0.27;
    const dy = Math.sin(swing) * arm;
    if (balanced) glow(view, mid, w * 0.45, '#8ce99a', 0.14 + 0.04 * Math.sin(clock * 3));
    c.fillStyle = '#3a3d47';
    c.beginPath();
    c.moveTo(mid[0], mid[1]);
    c.lineTo(mid[0] - 26, h - 46);
    c.lineTo(mid[0] + 26, h - 46);
    c.fill();
    c.lineCap = 'round';
    line(view, mid[0] - arm, mid[1] - dy, mid[0] + arm, mid[1] + dy, balanced ? GREEN : '#c3c7d2', 6);
    c.lineCap = 'butt';
    ball(view, mid, 9, '#ffd97a');
    for (const [sign, side, from] of [[-1, reaction.left, 0], [1, reaction.right, 2]] as const) {
      const x = mid[0] + sign * arm;
      const end = mid[1] + sign * dy;
      const half = w * 0.2;
      const pan = end - 26; // чаша стоит над коромыслом, молекулы его не перекрывают
      line(view, x, end, x, pan, '#8b8f9c', 4);
      c.fillStyle = '#6a6f7d';
      c.beginPath();
      c.ellipse(x, pan, half, 9, 0, 0, Math.PI);
      c.fill();
      line(view, x - half, pan, x + half, pan, '#cfd3de', 2);
      ball(view, [x, end], 5, '#9aa0ad');
      const coef = [p.a, p.b, p.c, p.d];
      // каждое вещество — своя стопка молекул на чаше
      side.forEach(([name], i) => {
        const wide = (half * 1.9) / side.length;
        const cx = x - half * 0.95 + wide * (i + 0.5);
        const number = coef[from + i];
        const perRow = number > 4 ? 2 : 1;
        const scale = Math.min(1.35, wide / (perRow * 52), (pan - 30) / (Math.ceil(number / perRow) * 40));
        for (let k = 0; k < number; k++) {
          const column = perRow === 2 ? (k % 2 ? 1 : -1) * wide * 0.24 : 0;
          const bob = Math.sin(clock * 1.7 + k * 1.3 + i * 2 + sign) * 2.5;
          const turn = Math.sin(clock * 0.9 + k + i * 3) * 0.16;
          molecule(view, name, [cx + column, pan - 24 * scale - Math.floor(k / perRow) * 40 * scale + bob], scale, turn);
        }
        text(view, `${number} ${name}`, cx, end + 26, sign < 0 ? GREEN : BLUE);
      });
    }
    text(view, '→', mid[0], mid[1] - 60, '#fff');
    caption(view, balanced ? 'Атомы сошлись: реакция уравнена' : 'Атомов не поровну');
  },

  judge(p, task) {
    const { answer } = REACTIONS[task.target - 1];
    const got = [p.a, p.b, p.c, p.d].slice(0, answer.length);
    if (got.join() === answer.join()) return { ok: true, message: 'Уравнено наименьшими числами.' };
    return { ok: false, message: count(p).balanced ? 'Уравнено, но все числа можно сократить.' : 'Атомов слева и справа не поровну.' };
  },
};
