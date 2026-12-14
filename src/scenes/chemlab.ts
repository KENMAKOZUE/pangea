// Металлы в кислоте, окраска пламени, радиоактивный распад, кристаллы.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { GREEN, RED, YELLOW, curve, dot, green, rad, red, yellow, type P } from './common.ts';
import { ball, blend, flame, glow, stick, tint, vessel } from './chem-art.ts';
import { caption } from './euclid.ts';
import { noise } from './sky.ts';
import { backdrop, motes, panel } from './themes.ts';

/** [название, знак, цвет, насколько бурно реагирует с кислотой]. */
export const METALS: [string, string, string, number][] = [
  ['Магний', 'Mg', '#d8dee8', 1], ['Цинк', 'Zn', '#aab4c4', 0.45], ['Железо', 'Fe', '#7d828c', 0.18], ['Медь', 'Cu', '#d98555', 0], ['Серебро', 'Ag', '#e9edf5', 0],
];
const QUESTIONS: [string, number[]][] = [
  ['реагирует с кислотой самым бурным образом', [1]],
  ['совсем не выделяет газ', [4, 5]],
  ['реагирует, но медленнее всех реагирующих', [3]],
  ['реагирует быстрее железа, но медленнее магния', [2]],
];

export const metals: Scene = {
  alive: true,
  section: 'Реакции',
  nav: 'Металлы и кислота',
  title: 'Кто пузырится в кислоте',
  subtitle: 'Активные металлы вытесняют из кислоты водород, и шарик на колбе надувается. Медь и серебро лежат спокойно.',
  params: [
    { key: 'metal', label: 'Металл: Mg, Zn, Fe, Cu, Ag', unit: '', color: YELLOW, min: 1, max: 5, step: 1, value: 1 },
    { key: 'conc', label: 'Концентрация соляной кислоты', unit: 'М', color: GREEN, min: 0.5, max: 3, step: 0.5, value: 1.5 },
  ],
  legend: [[YELLOW, 'металл'], [GREEN, 'кислота'], ['#dfe6f2', 'пузырьки водорода']],

  makeTask() {
    const target = pick([0, 1, 2, 3]);
    return { text: `Найди металл, который ${QUESTIONS[target][0]}.`, fixed: {}, target, hint: `\\text{ряд активности: Mg}>\\text{Zn}>\\text{Fe}>(\\text{H})>\\text{Cu}>\\text{Ag}` };
  },

  formulas(p, task) {
    const law = `\\text{Me}+2\\text{HCl}\\to\\text{MeCl}_2+\\text{H}_2\\uparrow`;
    if (task) return [law];
    const [name, symbol, , power] = METALS[p.metal - 1];
    return [law, power ? `\\text{${symbol}}+2\\text{HCl}\\to\\text{${symbol}Cl}_2+${green('\\text{H}_2')}` : `\\text{${name}: реакции нет}`];
  },

  duration: () => 8,

  draw(view, p, t, _task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#08160f', '#040806', '#8ce99a');
    motes(view, clock, '#8ce99a', 18);
    const [name, symbol, color, power] = METALS[p.metal - 1];
    const speed = power * (0.45 + p.conc / 3);
    const gas = Math.min(1, speed * t / 6);
    const bw = Math.min(w * 0.55, 230);
    const bh = Math.min(h * 0.42, 210);
    const bx = w / 2 - bw / 2;
    const by = h - 84 - bh;
    const c = view.ctx;
    // стол
    panel(view, 16, h - 82, w - 32, 12, '#c9a06a', 0.35);
    vessel(view, bx, by, bw, bh, blend('#57c98a', '#1f9e63', p.conc / 3), 0.5, clock, 0.36, speed * 3 + 0.8);
    // кусочки металла на дне, понемногу растворяются
    const left = 1 - 0.55 * gas;
    for (let i = 0; i < 7; i++) {
      const x = bx + bw * (0.24 + 0.52 * noise(i + 4));
      const y = by + bh - 9 - noise(i + 9) * 10;
      const r = (7 + noise(i + 14) * 6) * left;
      glow(view, [x, y], r * 2, color, 0.3);
      ball(view, [x, y], r, color);
    }
    const bubbles = Math.round(speed * 55);
    for (let i = 0; i < bubbles; i++) {
      const k = (clock * (0.5 + noise(i + 40) * 0.6) * (0.5 + speed) + noise(i + 60)) % 1;
      const y = by + bh - 14 - k * (bh * 0.5 - 14);
      const inset = bw * 0.3 * Math.min(1, (by + bh - y) / (bh * 0.7));
      const x = bx + inset + 8 + noise(i + 80) * (bw - 2 * inset - 16) + Math.sin(clock * 6 + i) * 2;
      c.strokeStyle = 'rgba(235,255,245,0.85)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, 1.5 + noise(i) * 2.5 * (0.5 + k), 0, Math.PI * 2);
      c.stroke();
    }
    // воздушный шарик на горлышке собирает водород
    const r = 11 + 29 * Math.sqrt(gas);
    const sway = Math.sin(clock * 1.6) * r * 0.08;
    const [ox, oy] = [w / 2 + sway, by - 12 - r];
    c.fillStyle = 'rgba(255,128,116,0.85)';
    c.beginPath();
    c.arc(ox, oy, r, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(w / 2 - bw * 0.16, by - 1);
    c.quadraticCurveTo(ox - r * 0.2, by - 6, ox - r * 0.45, oy + r * 0.86);
    c.lineTo(ox + r * 0.45, oy + r * 0.86);
    c.quadraticCurveTo(ox + r * 0.2, by - 6, w / 2 + bw * 0.16, by - 1);
    c.fill();
    glow(view, [ox - r * 0.35, oy - r * 0.35], r * 0.5, '#ffffff', 0.6);
    // ряд активности
    const step = Math.min(54, (w - 40) / 5);
    METALS.forEach(([, s], i) => {
      const x = w / 2 + (i - 2) * step;
      panel(view, x - step / 2 + 3, 12, step - 6, 24, i === p.metal - 1 ? '#ffd97a' : '#8ce99a', i === p.metal - 1 ? 0.35 : 0.06);
      text(view, s, x, 28, i === p.metal - 1 ? '#fff' : '#9ab8a8');
    });
    panel(view, w / 2 - 92, 38, 184, 17, '#000000', 0.62);
    text(view, 'активнее ← → спокойнее', w / 2, 50, '#9ab8a8');
    caption(view, t === 0 ? `${name} в кислоте. Нажми «Запустить»` : power ? `${name} (${symbol}): водорода набралось ${ru(gas * 100, 0)}%` : `${name} (${symbol}): пузырьков нет`);
  },

  judge(p, task) {
    const ok = QUESTIONS[task.target][1].includes(p.metal);
    return ok ? { ok: true, message: `Верно: ${METALS[p.metal - 1][0].toLowerCase()}.` } : { ok: false, message: 'Запусти и посмотри, как он пузырится.' };
  },
};

/** [соль какого металла, цвет пламени, заметные линии спектра в нм]. */
export const SALTS: [string, string, number[]][] = [
  ['Литий', '#ff2d55', [610, 671]], ['Натрий', '#ffc21f', [589, 590]], ['Калий', '#c08cff', [404, 766, 770]], ['Кальций', '#ff7a2f', [423, 554, 622]],
  ['Стронций', '#ff3b30', [461, 606, 650, 675]], ['Медь', '#2fe0b0', [510, 515, 522]], ['Барий', '#a8e83c', [524, 554]],
];

/** Приблизительный цвет света по длине волны. */
export function light(nm: number) {
  const stops: [number, string][] = [[400, '#7a2fd0'], [450, '#2f5bff'], [490, '#1fd3e6'], [520, '#35e05a'], [575, '#f2f23a'], [600, '#ff9a22'], [650, '#ff3322'], [780, '#8a1010']];
  const i = Math.max(1, stops.findIndex((s) => s[0] >= nm) === -1 ? stops.length - 1 : stops.findIndex((s) => s[0] >= nm));
  const [a, from] = stops[i - 1];
  const [b, to] = stops[i];
  return blend(from, to, Math.min(1, Math.max(0, (nm - a) / (b - a))));
}

export const flames: Scene = {
  alive: true,
  section: 'Реакции',
  nav: 'Цвет пламени',
  title: 'Какого цвета огонь',
  subtitle: 'Внеси соль в пламя, и оно окрасится. У каждого металла свой цвет и свой набор линий в спектре.',
  params: [
    { key: 'salt', label: 'Соль: Li, Na, K, Ca, Sr, Cu, Ba', unit: '', color: YELLOW, min: 1, max: 7, step: 1, value: 2 },
    { key: 'ans', label: 'Твой ответ: 1 Li, 2 Na, 3 K, 4 Ca, 5 Sr, 6 Cu, 7 Ba', unit: '', color: GREEN, min: 1, max: 7, step: 1, value: 1, taskOnly: true },
  ],
  legend: [[YELLOW, 'соль на проволоке'], ['#7cc4ff', 'спектр: линии металла']],

  makeTask() {
    const salt = pick([1, 2, 3, 4, 5, 6, 7]);
    return { text: 'Неизвестная соль. Определи металл по цвету пламени и спектру.', fixed: { salt }, hidden: ['salt'], target: salt, hint: `\\text{Na — жёлтый, K — фиолетовый, Cu — зелёный, Li и Sr — красные: различай по линиям}` };
  },

  formulas(p, task) {
    const law = `E=h\\nu=\\dfrac{hc}{\\lambda}`;
    if (task) return [law];
    const [name, , lines] = SALTS[p.salt - 1];
    return [law, `\\text{${name}: }\\lambda=${yellow(lines.join(',\\;'))}\\,\\text{нм}`];
  },

  duration: () => 5,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#14100c', '#060504', SALTS[p.salt - 1][1]);
    const [name, color, lines] = SALTS[p.salt - 1];
    const inside = t === 0 ? 1 : Math.min(1, t / 2.2);
    const base = h - 108;
    const x = w / 2;
    const c = view.ctx;
    // горелка
    const metal = c.createLinearGradient(x - 24, 0, x + 24, 0);
    metal.addColorStop(0, '#4a4e58');
    metal.addColorStop(0.45, '#c6ccd8');
    metal.addColorStop(1, '#3a3e48');
    c.fillStyle = metal;
    c.fillRect(x - 15, base, 30, 44);
    c.beginPath();
    c.roundRect(x - 46, base + 40, 92, 14, 5);
    c.fill();
    const tall = Math.min(h * 0.36, 180);
    const tintNow = blend('#3d7bff', color, inside);
    glow(view, [x, base - tall * 0.55], tall * 1.25, tintNow, 0.45 + 0.08 * Math.sin(clock * 11));
    for (const [k, alpha, shade] of [[1, 0.55, tintNow], [0.72, 0.75, blend(tintNow, '#ffffff', 0.2)], [0.36, 0.9, '#8fd0ff']] as const) {
      const top = base - tall * k * (1 + 0.06 * Math.sin(clock * 13) + 0.04 * Math.sin(clock * 29));
      const wide = 34 * k;
      const lean = Math.sin(clock * 7) * 7 * k;
      c.fillStyle = tint(shade, alpha);
      c.beginPath();
      c.moveTo(x - 13 * k - 2, base);
      c.bezierCurveTo(x - wide, base - tall * k * 0.3, x + lean - 6, top + tall * k * 0.3, x + lean, top);
      c.bezierCurveTo(x + lean + 6, top + tall * k * 0.3, x + wide, base - tall * k * 0.3, x + 13 * k + 2, base);
      c.fill();
    }
    // искры цвета металла
    for (let i = 0; i < 22; i++) {
      const k = (clock * (0.5 + noise(i) * 0.7) + noise(i + 30)) % 1;
      glow(view, [x + Math.sin(i * 3 + clock * 2) * 26 * k, base - 20 - k * tall * 1.3], 4 * (1 - k), tintNow, 0.9 * inside * (1 - k));
    }
    // проволока с солью
    const tip: P = [x + (1 - inside) * w * 0.3, base - tall * 0.35];
    line(view, tip[0] + 6, tip[1], Math.min(w - 8, tip[0] + 130), tip[1] + 24, '#b8bfcc', 2.5);
    view.ctx.strokeStyle = '#b8bfcc';
    c.beginPath();
    c.arc(tip[0], tip[1], 6, 0, Math.PI * 2);
    c.stroke();
    ball(view, tip, 4.5, '#f0f0f0');
    // спектр
    const left = 24;
    const width = w - 48;
    const top = 26;
    panel(view, left - 6, top - 8, width + 12, 44, '#ffffff', 0.04);
    const px = (nm: number) => left + ((nm - 380) / 420) * width;
    for (let nm = 380; nm <= 800; nm += 6) line(view, px(nm), top + 22, px(nm), top + 28, tint(light(nm), 0.5), Math.max(2, width / 68));
    for (const nm of lines) {
      glow(view, [px(nm), top + 9], 9, light(nm), 0.7 * inside);
      line(view, px(nm), top - 1, px(nm), top + 20, light(nm), 2.5);
    }
    text(view, '400 нм', px(400), top + 46, '#777');
    text(view, '700 нм', px(700), top + 46, '#777');
    caption(view, task && t < 5 ? 'Какой это металл?' : `${name}: ${lines.join(', ')} нм`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: это ${SALTS[task.target - 1][0].toLowerCase()}.` }
      : { ok: false, message: 'Не тот металл. Сравни линии в спектре.' };
  },
};

/** [название, период полураспада, единицы]. */
export const ISOTOPES: [string, number, string][] = [['Углерод-14', 5730, 'лет'], ['Иод-131', 8, 'суток'], ['Цезий-137', 30, 'лет']];
const ATOMS = 400;
/** Цел ли атом i через h периодов полураспада. */
export const alive = (i: number, h: number) => (i + noise(i + 2000)) / ATOMS < 0.5 ** h;
const order = Array.from({ length: ATOMS }, (_, i) => i).sort((a, b) => noise(a + 3000) - noise(b + 3000));

export const decay: Scene = {
  alive: true,
  section: 'Атомы',
  nav: 'Распад',
  title: 'Радиоактивный распад',
  subtitle: 'Неизвестно, какой атом распадётся следующим. Но половина всегда распадается за одно и то же время.',
  params: [
    { key: 'iso', label: 'Изотоп: углерод, иод, цезий', unit: '', color: YELLOW, min: 1, max: 3, step: 1, value: 1 },
    { key: 'h', label: 'Прошло периодов полураспада', unit: '', color: GREEN, min: 0, max: 5, step: 0.5, value: 1 },
    { key: 'ans', label: 'Твой ответ: возраст', unit: 'лет', color: RED, min: 0, max: 30000, step: 10, value: 0, taskOnly: true },
  ],
  legend: [['#8ce99a', 'целые атомы'], ['#5a4a3a', 'распавшиеся'], [YELLOW, 'кривая распада']],

  makeTask() {
    const k = pick([1, 2, 3]);
    return {
      text: `В древней находке углерода-14 осталось ${ru(100 * 0.5 ** k, 1)}% от обычного. Сколько ей лет? (период полураспада 5730 лет)`,
      fixed: { iso: 1, h: k },
      hidden: ['iso', 'h'],
      target: 5730 * k,
      hint: `N=N_0\\left(\\tfrac12\\right)^{t/T},\\quad T=5730`,
    };
  },

  formulas(p, task) {
    const law = `N=N_0\\left(\\dfrac{1}{2}\\right)^{t/${yellow('T')}}`;
    if (task) return [law];
    const [name, half, unit] = ISOTOPES[p.iso - 1];
    return [law, `\\text{${name}: }${yellow('T')}=${half}\\,\\text{${unit}}`, `t=${green(n(p.h * half, 1))}\\,\\text{${unit}},\\quad N/N_0=${n(100 * 0.5 ** p.h, 1)}\\%`];
  },

  duration: () => 10,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#101407', '#050603', '#c8ff5a');
    const [name, half, unit] = ISOTOPES[p.iso - 1];
    const passed = t === 0 ? p.h : t / 2;
    const cols = 25;
    const rows = ATOMS / cols;
    const cell = Math.min((w - 36) / cols, (h * 0.55) / rows);
    const left = (w - cell * cols) / 2;
    let whole = 0;
    for (let slot = 0; slot < ATOMS; slot++) {
      const i = order[slot];
      const at: P = [left + cell * ((slot % cols) + 0.5), 16 + cell * (Math.floor(slot / cols) + 0.5)];
      if (alive(i, passed)) {
        whole++;
        const pulse = 0.5 + 0.5 * Math.sin(clock * 3 + i);
        glow(view, at, cell * (0.75 + 0.2 * pulse), '#8ce99a', 0.28);
        ball(view, at, cell * 0.3, '#8ce99a');
      } else {
        dot(view, at, cell * 0.22, '#5a4a3a');
        // вспышка только что распавшегося
        if (t > 0 && alive(i, passed - 0.12)) glow(view, at, cell * 2.2, '#ffe27a', 0.9);
      }
    }
    const top = 16 + cell * rows + 22;
    const bottom = h - 46;
    const px = (v: number) => 40 + ((w - 58) * v) / 5;
    const py = (share: number) => bottom - (bottom - top) * share;
    line(view, 40, bottom, w - 14, bottom, '#555');
    line(view, 40, bottom, 40, top, '#555');
    for (let k = 1; k <= 4; k++) {
      line(view, px(k), bottom, px(k), py(0.5 ** k), tint('#ffd97a', 0.35), 1, [3, 4]);
      text(view, `${k}T`, px(k), bottom + 14, '#888');
    }
    curve(view, Array.from({ length: 61 }, (_, i) => [px(i / 12), py(0.5 ** (i / 12))] as P), YELLOW, 2.5);
    glow(view, [px(passed), py(0.5 ** passed)], 14, '#ffd97a', 0.9);
    text(view, '100%', 34, py(1) + 4, '#888', 'right');
    text(view, '50%', 34, py(0.5) + 4, '#888', 'right');
    caption(view, task ? `Осталось ${ru((whole / ATOMS) * 100, 0)}% атомов` : `${name}: прошло ${ru(passed * half, 0)} ${unit}, осталось ${whole} из ${ATOMS}`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: около ${task.target} лет.` }
      : { ok: false, message: p.ans < task.target ? 'Находка старше.' : 'Находка моложе.' };
  },
};

export interface Site { at: [number, number, number]; kind: 0 | 1 }

/** Кусочек решётки вокруг центрального атома (он в начале координат). */
export function lattice(type: number): Site[] {
  const sites: Site[] = [];
  const range = [-2, -1, 0, 1, 2];
  if (type === 1) { // поваренная соль: чередование в кубической сетке
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) sites.push({ at: [x, y, z], kind: ((x + y + z + 4) % 2) as 0 | 1 });
  } else if (type === 2) { // CsCl: в центре каждого куба — другой ион
    for (const x of [-2, 0, 2]) for (const y of [-2, 0, 2]) for (const z of [-2, 0, 2]) sites.push({ at: [x / 2, y / 2, z / 2], kind: 0 });
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) sites.push({ at: [x / 2, y / 2, z / 2], kind: 1 });
  } else { // алмаз: два вложенных гранецентрированных куба
    const fcc = [[0, 0, 0], [0, 2, 2], [2, 0, 2], [2, 2, 0]];
    for (const x of range) for (const y of range) for (const z of range) for (const [a, b, c] of fcc) {
      for (const shift of [0, 1]) {
        const at: [number, number, number] = [(x * 4 + a + shift) / 2.4, (y * 4 + b + shift) / 2.4, (z * 4 + c + shift) / 2.4];
        if (Math.hypot(...at) < 1.95) sites.push({ at, kind: 0 });
      }
    }
  }
  return sites;
}

export function neighbours(sites: Site[]) {
  const far = (s: Site) => Math.hypot(...s.at);
  const nearest = Math.min(...sites.map(far).filter((d) => d > 0.01));
  return sites.filter((s) => Math.abs(far(s) - nearest) < 0.01);
}

const CRYSTALS: [string, number, [string, string]][] = [['Поваренная соль NaCl', 6, ['#c9a7ff', '#8ce99a']], ['Хлорид цезия CsCl', 8, ['#ffd97a', '#8ce99a']], ['Алмаз', 4, ['#bfe9ff', '#bfe9ff']]];

export const crystals: Scene = {
  alive: true,
  section: 'Атомы',
  nav: 'Кристаллы',
  title: 'Порядок внутри кристалла',
  subtitle: 'Атомы в кристалле стоят рядами. Покрути решётку и посчитай, сколько ближайших соседей у центрального атома.',
  params: [
    { key: 'type', label: 'Кристалл: соль, хлорид цезия, алмаз', unit: '', color: YELLOW, min: 1, max: 3, step: 1, value: 1 },
    { key: 'turn', label: 'Повернуть', unit: '°', color: GREEN, min: 0, max: 360, step: 5, value: 25 },
    { key: 'ans', label: 'Твой ответ: сколько соседей', unit: '', color: RED, min: 1, max: 12, step: 1, value: 1, taskOnly: true },
  ],
  legend: [['#c9a7ff', 'первый сорт ионов'], ['#8ce99a', 'второй сорт'], [YELLOW, 'связи с ближайшими соседями']],

  makeTask() {
    const type = pick([1, 2, 3]);
    return { text: `${CRYSTALS[type - 1][0]}: сколько ближайших соседей у центрального атома?`, fixed: { type }, target: CRYSTALS[type - 1][1], hint: `\\text{считай жёлтые связи, поворачивая решётку}` };
  },

  formulas(p, task) {
    const law = [`\\text{координационное число —}`, `\\text{сколько у атома ближайших соседей}`];
    if (task) return law;
    return [...law, `\\text{здесь оно равно }${yellow(CRYSTALS[p.type - 1][1])}`];
  },

  duration: () => 6,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#0d0b1c', '#05040b', '#c9a7ff');
    motes(view, clock, '#c9a7ff', 16);
    const [name, count, colors] = CRYSTALS[p.type - 1];
    const sites = lattice(p.type);
    const around = new Set(neighbours(sites));
    const yaw = rad(p.turn) + clock * 0.25;
    const unit = Math.min(w, h - 60) / 4.4;
    const project = ([x, y, z]: [number, number, number]) => {
      const rx = x * Math.cos(yaw) + z * Math.sin(yaw);
      const rz = -x * Math.sin(yaw) + z * Math.cos(yaw);
      const ry = y * Math.cos(0.42) - rz * Math.sin(0.42);
      const depth = y * Math.sin(0.42) + rz * Math.cos(0.42);
      const k = 1 + depth * 0.12;
      return { xy: [w / 2 + rx * unit * k, (h - 40) / 2 + 6 - ry * unit * k] as P, depth, k };
    };
    // при запуске решётка растёт от центра
    const radius = t === 0 ? 9 : t * 0.75;
    const shown = sites.filter((s) => Math.hypot(...s.at) <= radius + 0.01).map((s) => ({ s, ...project(s.at) })).sort((a, b) => a.depth - b.depth);
    const near = Math.min(...sites.map((s) => Math.hypot(...s.at)).filter((d) => d > 0.01));
    for (const a of shown) {
      for (const b of shown) {
        if (a.depth < b.depth && Math.abs(Math.hypot(a.s.at[0] - b.s.at[0], a.s.at[1] - b.s.at[1], a.s.at[2] - b.s.at[2]) - near) < 0.02) line(view, ...a.xy, ...b.xy, 'rgba(180,170,220,0.22)', 1.5);
      }
    }
    const centre = project([0, 0, 0]).xy;
    for (const q of shown) {
      const main = Math.hypot(...q.s.at) < 0.01;
      if (around.has(q.s)) stick(view, centre, q.xy, 1, 3.5);
      if (around.has(q.s)) line(view, ...centre, ...q.xy, YELLOW, 2);
      if (main) glow(view, q.xy, 36 + 4 * Math.sin(clock * 4), '#ffd97a', 0.7);
      else if (around.has(q.s)) glow(view, q.xy, 24, '#ffd97a', 0.35);
      ball(view, q.xy, (q.s.kind ? 10 : 13) * q.k * Math.min(1.3, unit / 80), main ? '#ffd97a' : colors[q.s.kind]);
    }
    caption(view, task && t < 6 ? name : `${name}: ${count} ближайших соседей`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: ${task.target} соседей.` }
      : { ok: false, message: 'Посчитай жёлтые связи ещё раз.' };
  },
};
