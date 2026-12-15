// Спектры звёзд, поиск экзопланет, приливы и расширение Вселенной.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, curve, dot, green, rad, red, ring, vector, yellow, type P } from './common.ts';
import { ball, glow, tint } from './chem-art.ts';
import { fill, gradient, stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, snap, split, stage } from './kit.ts';
import { noise, starfield } from './sky.ts';
import { panel } from './themes.ts';

// ——— Спектры звёзд ———

/** Самые заметные линии в видимой части спектра, нм. */
export const GASES: [name: string, lines: number[]][] = [
  ['водород', [410.2, 434, 486.1, 656.3]],
  ['гелий', [447.1, 501.6, 587.6, 667.8]],
  ['натрий', [589, 589.6]],
  ['кальций', [393.4, 396.8, 422.7]],
];
const FROM = 380;
const TO = 720;

/** Цвет спектра на данной длине волны. */
export function hue(nm: number) {
  const stops: [number, number, number, number][] = [[380, 70, 0, 120], [440, 20, 40, 255], [490, 0, 220, 240], [530, 40, 240, 60], [580, 255, 240, 0], [620, 255, 130, 0], [670, 255, 30, 0], [720, 130, 0, 0]];
  const i = Math.max(1, stops.findIndex((s) => s[0] >= nm));
  const [a, b] = [stops[i - 1], stops[i] ?? stops[stops.length - 1]];
  const k = clamp((nm - a[0]) / (b[0] - a[0] || 1), 0, 1);
  return `rgb(${[1, 2, 3].map((j) => Math.round(a[j] + (b[j] - a[j]) * k)).join(',')})`;
}

function band(view: View, x: number, y: number, width: number, height: number, lines: number[], emission: boolean) {
  const c = view.ctx;
  const at = (nm: number) => x + ((nm - FROM) / (TO - FROM)) * width;
  c.fillStyle = '#05060c';
  c.fillRect(x, y, width, height);
  if (!emission) {
    for (let i = 0; i < width; i += 2) {
      c.fillStyle = hue(FROM + (i / width) * (TO - FROM));
      c.fillRect(x + i, y, 2.5, height);
    }
  }
  for (const nm of lines) {
    if (emission) {
      c.fillStyle = hue(nm);
      c.globalAlpha = 0.35;
      c.fillRect(at(nm) - 4, y, 8, height);
      c.globalAlpha = 1;
      c.fillRect(at(nm) - 1.5, y, 3, height);
    } else {
      c.fillStyle = 'rgba(3,4,10,0.92)';
      c.fillRect(at(nm) - 1.5, y, 3, height);
    }
  }
  c.strokeStyle = 'rgba(220,230,255,0.5)';
  c.lineWidth = 1.5;
  c.strokeRect(x, y, width, height);
}

export const spectra: Scene = {
  alive: true,
  tap(view, p, x, y): Values | null {
    if (y < view.h - 110) return null;
    return { ...p, gas: snap(Math.floor((x / view.w) * 4) + 1, 1, 4, 1) };
  },
  section: 'Астрономия',
  nav: 'Спектры звёзд',
  title: 'Из чего сделана звезда',
  subtitle: 'Каждый газ забирает из света свои цвета. По тёмным линиям в спектре узнают состав звезды, не долетая до неё.',
  params: [
    { key: 'gas', label: 'Газ: 1 водород, 2 гелий, 3 натрий, 4 кальций', unit: '', color: YELLOW, min: 1, max: 4, step: 1, value: 1 },
    { key: 'kind', label: 'Спектр: 1 поглощения, 2 свечения', unit: '', color: PURPLE, min: 1, max: 2, step: 1, value: 1 },
  ],
  legend: [[YELLOW, 'звезда'], [BLUE, 'облако газа'], [PURPLE, 'спектр']],

  makeTask() {
    const target = pick([1, 2, 3, 4]);
    return {
      text: 'Перед тобой спектр неизвестной звезды. Подбери газ, линии которого в нём видны.',
      fixed: { kind: 1, mystery: target },
      target,
      hint: `\\text{сравни положение тёмных линий}`,
    };
  },

  formulas(p, task) {
    const law = `E_2-E_1=h\\nu`;
    if (task) return [law];
    return [law, `\\lambda=${GASES[p.gas - 1][1].map((v) => yellow(n(v, 1))).join(';\\ ')}\\,\\text{нм}`];
  },

  duration: () => 5,

  draw(view, p, _t, task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    stage(view, '#070a1c', '#03040a', '#c9a7ff');
    starfield(view, clock);
    const [name, lines] = GASES[p.gas - 1];
    const emission = p.kind === 2;
    const y = h * 0.22;
    const star: P = [w * 0.13, y];
    const cloud: P = [w * 0.46, y];
    const prism: P = [w * 0.74, y];
    const size = Math.min(34, w * 0.07);
    if (!emission) {
      glow(view, star, size * 2.6, '#ffd97a', 0.5 + 0.05 * Math.sin(clock * 3));
      ball(view, star, size, '#ffc94a');
      for (let i = -1; i <= 1; i++) stroke(view, [[star[0] + size, y + i * 10], [prism[0] - 18, y + i * 4]], 'rgba(255,245,215,0.55)', 2.5, [14, 10], -clock * 60);
    }
    const tone = hue(lines[lines.length - 1]);
    for (let i = 0; i < 34; i++) {
      const a = noise(i) * TAU + clock * 0.15 * (i % 2 ? 1 : -1);
      const r = Math.sqrt(noise(i + 40)) * size * 1.7;
      const q: P = [cloud[0] + Math.cos(a) * r, cloud[1] + Math.sin(a) * r * 0.75];
      glow(view, q, 9, '#7cc4ff', 0.3);
      dot(view, q, 2.6, emission ? tone : '#9fd0ff');
    }
    if (emission) stroke(view, [[cloud[0] + size * 1.8, y], [prism[0] - 18, y]], tone, 3, [10, 10], -clock * 60);
    const glass: P[] = [[prism[0], y - 30], [prism[0] + 28, y + 22], [prism[0] - 28, y + 22]];
    fill(view, glass, gradient(view, prism[0] - 28, y - 30, prism[0] + 28, y + 22, [[0, 'rgba(230,245,255,0.38)'], [1, 'rgba(150,190,255,0.12)']]));
    stroke(view, [...glass, glass[0]], 'rgba(220,240,255,0.8)', 2);
    for (let i = 0; i < 7; i++) stroke(view, [[prism[0] + 14, y + 4], [w - 12, y - 26 + i * 16]], tint(['#ff3b30', '#ff8a2a', '#ffe24a', '#4fe85a', '#22d3ee', '#3b6bff', '#8a4dff'][i], 0.75), 3);
    if (!emission) text(view, 'звезда', star[0], y + size + 18, '#dfe6f4');
    text(view, emission ? 'горячий газ' : 'холодный газ', cloud[0], y + size * 1.3 + 16, '#dfe6f4');
    const left = 20;
    const width = w - 40;
    const shown = task ? GASES[task.fixed.mystery - 1][1] : lines;
    const small = h < 450;
    const first = h * (small ? 0.41 : 0.44);
    const tall = Math.min(54, h * 0.09);
    text(view, task ? 'неизвестная звезда' : emission ? 'свет самого газа' : 'свет звезды после газа', left, first - 8, '#dfe6f4', 'left');
    band(view, left, first, width, tall, shown, emission);
    const second = first + tall + (small ? 26 : 34);
    text(view, `образец: ${name}`, left, second - 8, YELLOW, 'left');
    band(view, left, second, width, tall, lines, true);
    for (let nm = 400; nm <= 700; nm += 100) text(view, `${nm} нм`, left + ((nm - FROM) / (TO - FROM)) * width, second + tall + 16, '#aab4cc');
    // кнопки выбора газа
    const row = h - (small ? 66 : 90);
    GASES.forEach(([gas], i) => {
      const x = (w / 4) * i + 6;
      panel(view, x, row, w / 4 - 12, 28, i + 1 === p.gas ? '#ffd97a' : '#7c8cff', i + 1 === p.gas ? 0.3 : 0.08);
      text(view, gas, x + w / 8 - 6, row + 18, i + 1 === p.gas ? '#ffd97a' : '#dfe6f4');
    });
    hint(view, 'Нажми на газ внизу, чтобы сменить образец');
    finish(view, task ? 'Чьи линии в спектре звезды?' : emission ? `Газ светится только своими цветами: ${name}` : `Тёмные линии выдают газ: ${name}`);
  },

  judge(p, task) {
    return judged(p.gas === task.target, `Верно: в звезде есть ${GASES[task.target - 1][0]}.`, 'Линии не совпадают, попробуй другой газ.');
  },
};

// ——— Поиск экзопланет ———

const SUN_EARTHS = 109; // радиус Солнца в радиусах Земли
/** Доля света звезды, которую закрывает планета, в процентах. */
export const depth = (radius: number) => (radius / SUN_EARTHS) ** 2 * 100;
/** Яркость звезды, когда центр планеты смещён на x радиусов звезды. */
export function brightness(x: number, radius: number) {
  const r = radius / SUN_EARTHS;
  const d = Math.abs(x);
  if (d >= 1 + r) return 1;
  if (d <= 1 - r) return 1 - r * r;
  const part = (1 + r - d) / (2 * r);
  return 1 - r * r * part;
}

export const exoplanets: Scene = {
  drag: true,
  tap(view, p, _x, y, first): Values {
    if (first !== false) return { ...p, gy: y, gr: p.r };
    return { ...p, r: snap(p.gr + (p.gy - y) / 8, 1, 16, 1) };
  },
  section: 'Астрономия',
  nav: 'Поиск экзопланет',
  title: 'Планету выдаёт тень',
  subtitle: 'Саму планету у чужой звезды не разглядеть, но когда она проходит перед звездой, свет чуть слабеет. Так нашли тысячи миров.',
  params: [
    { key: 'r', label: 'Радиус планеты, в радиусах Земли', unit: '', color: BLUE, min: 1, max: 16, step: 1, value: 11 },
    { key: 'tilt', label: 'Высота пути по диску', unit: '%', color: PURPLE, min: 0, max: 90, step: 5, value: 20 },
  ],
  legend: [[YELLOW, 'звезда как Солнце'], [BLUE, 'планета'], [GREEN, 'яркость']],

  makeTask() {
    const r = pick([4, 6, 8, 9, 11, 13, 15]);
    return {
      text: `Свет звезды размером с Солнце ослаб на ${ru(depth(r), 2)}%. Какого радиуса планета (в радиусах Земли)?`,
      fixed: { tilt: 0 },
      target: r,
      hint: `\\dfrac{\\Delta F}{F}=\\left(\\dfrac{r}{R}\\right)^2,\\ R\\approx 109`,
    };
  },

  formulas(p, task) {
    const law = `\\dfrac{\\Delta F}{F}=\\left(\\dfrac{r}{R}\\right)^2`;
    if (task) return [law];
    const centre = `\\left(\\dfrac{${p.r}}{109}\\right)^2\\approx ${green(n(depth(p.r), 3))}\\%`;
    return p.tilt > 0 ? [law, centre, `\\text{при высоте пути }${p.tilt}\\%:\\ ${green(n((1 - brightness(p.tilt / 100, p.r)) * 100, 3))}\\%`] : [law, centre];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    stage(view, '#080b1a', '#03040a', '#ffd97a');
    starfield(view, clock);
    const sky = h * 0.55;
    const star: P = [w / 2, 30 + (sky - 30) / 2];
    const R = Math.min(w * 0.22, (sky - 46) / 2);
    const phase = t > 0 ? t / 8 : 0.5;
    const x = (phase - 0.5) * 3.2;
    const shift = p.tilt / 100;
    glow(view, star, R * 2.1, '#ffb13d', 0.35);
    ball(view, star, R, '#ffc94a');
    // мягкая зернистость и потемнение к краю диска вместо резких пятен
    for (let i = 0; i < 22; i++) {
      const a = noise(i) * TAU + clock * 0.02;
      const r = Math.sqrt(noise(i + 5)) * R * 0.8;
      glow(view, [star[0] + Math.cos(a) * r, star[1] + Math.sin(a) * r], R * (0.1 + noise(i + 9) * 0.1), i % 2 ? '#e08a1c' : '#fff0a8', 0.18);
    }
    ring(view, star, R, 'rgba(160,80,10,0.55)', 3);
    // корона и вспышки по краю
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + clock * 0.05;
      glow(view, [star[0] + Math.cos(a) * R * 1.02, star[1] + Math.sin(a) * R * 1.02], R * 0.22, '#ffdf8a', 0.25 + 0.12 * Math.sin(clock * 1.7 + i));
    }
    line(view, star[0] - R * 1.6, star[1] + shift * R, star[0] + R * 1.6, star[1] + shift * R, 'rgba(255,255,255,0.22)', 1, [4, 6]);
    const at: P = [star[0] + x * R, star[1] + shift * R];
    const radius = Math.max(2, (p.r / SUN_EARTHS) * R);
    glow(view, at, radius * 2.1, '#7cc4ff', 0.18);
    dot(view, at, radius, '#0a0d18');
    ring(view, at, radius + 1, '#7cc4ff', 1.5);
    const light = (q: number) => brightness(Math.hypot(q, shift), p.r);
    const low = 1 - Math.max(0.0004, depth(p.r) / 100) * 1.4;
    const box = { x: 12, y: sky + 6, w: w - 24, h: h - sky - 40 };
    const graph = plot(view, box, [{ color: GREEN, value: light, width: 2.5 }], { xmin: -1.6, xmax: 1.6, ymin: low, ymax: 1 + (1 - low) * 0.25, x: 'время', y: 'яркость', till: t > 0 ? x : 1.6 });
    mark(view, graph(x, light(x)), YELLOW);
    // подпись показывает самый глубокий провал именно этого графика; на экзамене число видно только после запуска
    const drop = (1 - light(0)) * 100;
    if (!(task?.exam && t < 8)) text(view, `${ru(drop, drop < 0.1 ? 3 : 2)}%`, box.x + box.w - 12, box.y + 16, GREEN, 'right');
    hint(view, 'Тяни вверх и вниз: меняется размер планеты');
    finish(view, 'Чем больше планета, тем глубже провал яркости');
  },

  judge(p, task) {
    return judged(p.r === task.target, `Верно: радиус ${task.target} земных.`, p.r > task.target ? 'Такая планета закрыла бы больше света.' : 'Такая планета закрыла бы меньше света.');
  },
};

// ——— Приливы ———

const SUN_TIDE = 0.46; // приливная сила Солнца относительно лунной
export const LUNATION = 29.5;
/** Высота прилива в долях лунного при данном возрасте Луны. */
export const tideRange = (day: number) => Math.hypot(1 + SUN_TIDE * Math.cos((2 * TAU * day) / LUNATION), SUN_TIDE * Math.sin((2 * TAU * day) / LUNATION));

/** Уровень воды у наблюдателя через hour часов после солнечного полудня. */
export function level(day: number, hour: number) {
  const sun = (hour / 24) * TAU; // угол наблюдателя от направления на Солнце
  const moon = sun - (day / LUNATION) * TAU;
  return Math.cos(2 * moon) + SUN_TIDE * Math.cos(2 * sun);
}

export const tides: Scene = {
  drag: true,
  alive: true,
  tap(view, p, x, y): Values {
    const box = split(view, 0.64)[0];
    const angle = Math.atan2(-(y - (box.y + box.h / 2)), x - (box.x + box.w / 2));
    // Солнце слева: новолуние — это Луна слева
    const day = (((angle - Math.PI) / TAU) * LUNATION + LUNATION * 2) % LUNATION;
    return { ...p, day: snap(day, 0, 29, 1) };
  },
  section: 'Астрономия',
  nav: 'Приливы',
  title: 'Почему море поднимается дважды в сутки',
  subtitle: 'Луна тянет ближнюю воду сильнее, чем Землю, а Землю сильнее, чем дальнюю воду. Получаются два горба, и планета поворачивается сквозь них.',
  params: [{ key: 'day', label: 'Возраст Луны', unit: 'сут', color: PURPLE, min: 0, max: 29, step: 1, value: 3 }],
  legend: [[BLUE, 'вода'], [PURPLE, 'Луна'], [YELLOW, 'Солнце']],

  makeTask() {
    const weak = pick([true, false]);
    return {
      text: weak ? 'Поставь Луну так, чтобы прилив был самым слабым.' : 'Поставь Луну так, чтобы прилив был самым сильным.',
      fixed: {},
      target: weak ? 0 : 1,
      hint: `\\text{Солнце тоже поднимает воду: горбы складываются или мешают}`,
    };
  },

  formulas(p, task) {
    const law = `F_{\\text{прил}}\\sim\\dfrac{M}{d^3}`;
    if (task) return [law];
    return [law, `\\dfrac{F_{\\text{Солнца}}}{F_{\\text{Луны}}}\\approx 0{,}46`, `h=${green(n(tideRange(p.day), 2))}\\,h_{\\text{Луны}}`];
  },

  duration: () => 6,

  draw(view, p, _t, _task, clock = 0) {
    const [sky, graph] = split(view, 0.64);
    const c = view.ctx;
    stage(view, '#081228', '#03050c', '#7cc4ff');
    starfield(view, clock);
    const mid: P = [sky.x + sky.w / 2, sky.y + sky.h / 2];
    const R = Math.min(sky.w, sky.h) * 0.19;
    const orbit = Math.min(sky.w * 0.44, sky.h * 0.44);
    // Солнце слева за краем
    glow(view, [sky.x - 10, mid[1]], sky.h * 0.4, '#ffd97a', 0.55);
    for (let i = -2; i <= 2; i++) vector(view, [sky.x + 8, mid[1] + i * 26], [sky.x + 34, mid[1] + i * 26], 'rgba(255,217,122,0.6)');
    const moonAngle = Math.PI + (p.day / LUNATION) * TAU;
    c.setLineDash([3, 7]);
    ring(view, mid, orbit, 'rgba(201,167,255,0.35)', 1);
    c.setLineDash([]);
    // водная оболочка: лунный и солнечный горбы вместе
    const water: P[] = [];
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * TAU;
      const height = Math.cos(2 * (a - moonAngle)) + SUN_TIDE * Math.cos(2 * (a - Math.PI));
      const r = R * (1.22 + 0.13 * height);
      water.push([mid[0] + Math.cos(a) * r, mid[1] - Math.sin(a) * r]);
    }
    fill(view, water, gradient(view, mid[0] - R, mid[1] - R, mid[0] + R, mid[1] + R, [[0, 'rgba(110,200,255,0.75)'], [1, 'rgba(30,90,180,0.75)']]));
    stroke(view, water, '#a9e0ff', 1.5);
    ball(view, mid, R, '#2a6f9e');
    // материки плывут по диску: Земля вращается
    c.save();
    c.beginPath();
    c.arc(mid[0], mid[1], R - 0.5, 0, TAU);
    c.clip();
    for (let i = 0; i < 7; i++) {
      const a = noise(i) * TAU + clock * 0.5;
      const r = Math.sqrt(noise(i + 20)) * R * 0.8;
      const size = R * (0.18 + noise(i + 30) * 0.22);
      c.fillStyle = i % 3 ? '#4fa86f' : '#8fb560';
      c.beginPath();
      c.ellipse(mid[0] + Math.cos(a) * r, mid[1] - Math.sin(a) * r, size, size * 0.62, a, 0, TAU);
      c.fill();
    }
    // ночная сторона: Солнце слева, значит тень справа
    const night = c.createLinearGradient(mid[0] - R * 0.2, 0, mid[0] + R, 0);
    night.addColorStop(0, 'rgba(0,0,10,0)');
    night.addColorStop(1, 'rgba(0,0,12,0.6)');
    c.fillStyle = night;
    c.fillRect(mid[0] - R, mid[1] - R, R * 2, R * 2);
    c.restore();
    ring(view, mid, R, 'rgba(140,210,255,0.5)', 1.5);
    const hour = (clock * 3) % 24;
    const watcher = Math.PI + (hour / 24) * TAU;
    const spot: P = [mid[0] + Math.cos(watcher) * R, mid[1] - Math.sin(watcher) * R];
    line(view, ...spot, mid[0] + Math.cos(watcher) * R * 1.55, mid[1] - Math.sin(watcher) * R * 1.55, '#ff8a7a', 2.5);
    dot(view, [mid[0] + Math.cos(watcher) * R * 1.55, mid[1] - Math.sin(watcher) * R * 1.55], 5, RED);
    const moon: P = [mid[0] + Math.cos(moonAngle) * orbit, mid[1] - Math.sin(moonAngle) * orbit];
    glow(view, moon, 30, '#c9a7ff', 0.35);
    // приливные силы: к Луне тянет ближнюю воду сильнее, дальнюю слабее
    const toMoon: P = [Math.cos(moonAngle), -Math.sin(moonAngle)];
    for (const [side, len] of [[1, 24], [-1, 17]] as const) {
      const base: P = [mid[0] + toMoon[0] * R * 1.34 * side, mid[1] + toMoon[1] * R * 1.34 * side];
      vector(view, base, [base[0] + toMoon[0] * len, base[1] + toMoon[1] * len], 'rgba(201,167,255,0.9)');
    }
    ball(view, moon, R * 0.3, '#c8c9d4');
    for (const [dx, dy, k] of [[-0.35, -0.2, 0.22], [0.3, 0.15, 0.16], [-0.05, 0.4, 0.12]]) dot(view, [moon[0] + dx * R * 0.3, moon[1] + dy * R * 0.3], R * 0.3 * k, '#9a9cab', 0.6);
    text(view, 'Луна', moon[0], moon[1] + R * 0.3 + 15, '#d9c4ff');
    text(view, 'Солнце', sky.x + 8, mid[1] + 72, '#ffd97a', 'left');
    const at = plot(view, graph, [{ color: BLUE, value: (q) => level(p.day, q), width: 2.5 }], { xmax: 24, ymin: -1.7, ymax: 1.7, x: 'часы', y: 'вода у красной метки' });
    mark(view, at(hour, level(p.day, hour)), RED);
    hint(view, 'Тяни Луну по кругу');
    const range = tideRange(p.day);
    finish(view, range > 1.3 ? 'Луна и Солнце в одну линию: прилив самый сильный' : range < 0.7 ? 'Луна под прямым углом: прилив самый слабый' : `Высота прилива: ${ru(range, 2)} лунной`);
  },

  judge(p, task) {
    const range = tideRange(p.day);
    const ok = task.target === 0 ? range < 0.6 : range > 1.42;
    return judged(ok, task.target === 0 ? 'Верно: Луна в четверти, горбы мешают друг другу.' : 'Верно: новолуние или полнолуние, горбы складываются.', 'Это ещё не крайний случай. Посмотри, где Луна относительно Солнца.');
  },
};

// ——— Расширение Вселенной ———

/** Скорость удаления, км/с: H в км/с на мегапарсек, d в мегапарсеках. */
export const recession = (H: number, d: number) => H * d;

const GALAXIES = Array.from({ length: 34 }, (_, i): P => {
  // разложены по спирали равных площадей, чтобы не слипались
  const r = Math.sqrt((i + 0.5) / 34);
  const a = i * 2.39996;
  return [Math.cos(a) * r, Math.sin(a) * r];
});

function galaxy(view: View, at: P, size: number, seed: number) {
  const c = view.ctx;
  const color = ['#9ac8ff', '#ffd9a0', '#d9b8ff'][seed % 3];
  glow(view, at, size * 2.2, color, 0.3);
  c.save();
  c.translate(...at);
  c.rotate(noise(seed) * TAU);
  c.scale(1, 0.45 + noise(seed + 3) * 0.4);
  for (let arm = 0; arm < 2; arm++) {
    const points: P[] = Array.from({ length: 14 }, (_, i) => {
      const a = arm * Math.PI + i * 0.33;
      return [Math.cos(a) * size * (i / 13), Math.sin(a) * size * (i / 13)];
    });
    curve(view, points, color, 1.6);
  }
  dot(view, [0, 0], size * 0.24, '#ffffff');
  c.restore();
}

export const expansion: Scene = {
  alive: true,
  tap(view, p, x, y): Values | null {
    const sky = split(view, 0.64)[0];
    const places = positions(sky, p);
    const found = places.findIndex((q) => Math.hypot(q[0] - x, q[1] - y) < 16);
    return found < 0 ? null : { ...p, home: found + 1 };
  },
  section: 'Астрономия',
  nav: 'Расширение Вселенной',
  title: 'Все галактики разбегаются друг от друга',
  subtitle: 'Растягивается само пространство: чем дальше галактика, тем быстрее она удаляется. Из какой ни смотри, картина одна и та же.',
  params: [
    { key: 'H', label: 'Постоянная Хаббла, км/с на Мпк', unit: '', color: YELLOW, min: 50, max: 90, step: 1, value: 70 },
    { key: 'd', label: 'Расстояние до галактики', unit: 'Мпк', color: BLUE, min: 50, max: 400, step: 10, value: 200 },
  ],
  legend: [[GREEN, 'твоя галактика'], [RED, 'скорости'], [YELLOW, 'закон Хаббла']],

  makeTask() {
    const H = pick([55, 62, 67, 70, 74, 80]);
    const d = pick([100, 200, 300]);
    return {
      text: `Галактика на расстоянии ${d} Мпк удаляется со скоростью ${recession(H, d)} км/с. Чему равна постоянная Хаббла?`,
      fixed: { d },
      target: H,
      hint: `v=H_0d`,
    };
  },

  formulas(p, task) {
    const law = `v=H_0d`;
    if (task) return [law];
    return [law, `v=${yellow(p.H)}\\cdot ${p.d}=${green(recession(p.H, p.d))}\\,\\text{км/с}`];
  },

  duration: () => 6,

  draw(view, p, t, task, clock = 0) {
    const [sky, graph] = split(view, 0.64);
    stage(view, '#0a0a22', '#030309', '#9a7cff');
    starfield(view, 0);
    const places = positions(sky, p, t > 0 ? t : (clock * 0.7) % 6);
    const home = Math.min(places.length, p.home ?? 1) - 1;
    places.forEach((q, i) => {
      if (q[0] < sky.x || q[0] > sky.x + sky.w || q[1] < sky.y || q[1] > sky.y + sky.h) return;
      if (i !== home && i % 2 === 0) {
        const dx = q[0] - places[home][0];
        const dy = q[1] - places[home][1];
        const k = 0.1 * (p.H / 70);
        vector(view, q, [q[0] + dx * k, q[1] + dy * k], tint('#ff8a7a', 0.8));
      }
      galaxy(view, q, i === home ? 11 : 8, i);
    });
    // кольца расстояний вокруг выбранной галактики: видно, что дальше — быстрее
    for (const k of [1, 2, 3]) {
      view.ctx.setLineDash([3, 6]);
      ring(view, places[home], Math.min(sky.w, sky.h) * 0.17 * k, 'rgba(156,200,255,0.18)', 1);
      view.ctx.setLineDash([]);
    }
    ring(view, places[home], 17, GREEN, 2);
    const top = 90 * 400 * 1.05;
    const at = plot(view, graph, [{ color: YELLOW, value: (d) => recession(p.H, d), width: 2.5 }], { xmax: 400, ymax: top, x: 'расстояние, Мпк', y: 'скорость, км/с' });
    if (!task) {
      for (let i = 0; i < 16; i++) {
        const d = 25 + noise(i) * 370;
        dot(view, at(d, clamp(recession(p.H, d) + (noise(i + 8) - 0.5) * 3000, 0, top)), 2.6, '#9ac8ff');
      }
    }
    mark(view, at(p.d, recession(p.H, p.d)), RED);
    hint(view, 'Нажми на другую галактику и переселись в неё');
    finish(view, task ? `Расстояние ${p.d} Мпк` : `Скорость на ${p.d} Мпк: ${recession(p.H, p.d)} км/с`);
  },

  judge(p, task) {
    return judged(p.H === task.target, `Верно: ${task.target} км/с на мегапарсек.`, p.H > task.target ? 'С таким H галактика летела бы быстрее.' : 'С таким H галактика летела бы медленнее.');
  },
};

function positions(sky: { x: number; y: number; w: number; h: number }, p: Values, time = 0): P[] {
  const mid: P = [sky.x + sky.w / 2, sky.y + sky.h / 2];
  const grow = 0.8 + 0.2 * (time / 6) * (p.H / 70);
  const home = GALAXIES[Math.min(GALAXIES.length, p.home ?? 1) - 1];
  // смотрим из своей галактики: она остаётся на месте
  return GALAXIES.map(([x, y]) => [
    mid[0] + (home[0] * 0.8 + (x - home[0]) * grow) * sky.w * 0.47,
    mid[1] + (home[1] * 0.8 + (y - home[1]) * grow) * sky.h * 0.47,
  ]);
}
