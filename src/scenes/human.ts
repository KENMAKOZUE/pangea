// Космос и человек: планеты, жизнь звезды, зрение, слух.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { GREEN, RED, YELLOW, curve, green, ring, yellow, type P } from './common.ts';
import { ball, blend, glow, tint } from './chem-art.ts';
import { callout, numbered } from './callout.ts';
import { caption } from './euclid.ts';
import { noise, planet, starfield, sun } from './sky.ts';
import { backdrop, motes, panel } from './themes.ts';

/** [название, радиус в земных, расстояние от Солнца в а. е., цвет днём, цвет ночью]. */
export const PLANETS: [string, number, number, string, string][] = [
  ['Меркурий', 0.38, 0.39, '#c9b8a6', '#3a322c'], ['Венера', 0.95, 0.72, '#f3d08a', '#5a3d18'], ['Земля', 1, 1, '#8fd3ff', '#0b2350'],
  ['Марс', 0.53, 1.52, '#ff8a5c', '#4a1c10'], ['Юпитер', 11.2, 5.2, '#e8c39a', '#4a2f1e'], ['Сатурн', 9.45, 9.57, '#f0dba4', '#4f3f1c'],
  ['Уран', 4.0, 19.2, '#a8ecec', '#134a52'], ['Нептун', 3.88, 30.2, '#6f9bff', '#0e2466'],
];
/** Сколько минут свет идёт от Солнца. */
export const lightMinutes = (au: number) => au * 8.317;

export const planets: Scene = {
  alive: true,
  section: 'Космос',
  nav: 'Планеты',
  title: 'Насколько велика Солнечная система',
  subtitle: 'Выбери планету: внизу — её настоящее расстояние от Солнца, сверху — размер рядом с Землёй.',
  params: [
    { key: 'i', label: 'Планета по счёту от Солнца', unit: '', color: YELLOW, min: 1, max: 8, step: 1, value: 5 },
    { key: 'ans', label: 'Твой ответ: минут идёт свет', unit: 'мин', color: GREEN, min: 1, max: 260, step: 1, value: 1, taskOnly: true },
  ],
  legend: [[YELLOW, 'выбранная планета'], ['#8fd3ff', 'Земля для сравнения']],

  makeTask() {
    const i = pick([4, 5, 6, 7, 8]);
    const [name, , au] = PLANETS[i - 1];
    return {
      text: `${name}: расстояние от Солнца ${ru(au, 2)} а. е. Свет проходит 1 а. е. за 8,32 минуты. Сколько минут он идёт до этой планеты? Округли до целых.`,
      fixed: { i },
      target: Math.round(lightMinutes(au)),
      hint: `t=8{,}32\\cdot r`,
    };
  },

  formulas(p, task) {
    const law = `1\\,\\text{а. е.}=149{,}6\\,\\text{млн км}`;
    if (task) return [law];
    const [, radius, au] = PLANETS[p.i - 1];
    return [law, `R=${yellow(n(radius, 2))}\\,R_{\\oplus},\\quad r=${green(n(au, 2))}\\,\\text{а. е.}`, `t_{\\text{света}}=${n(lightMinutes(au), 1)}\\,\\text{мин}`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    view.ctx.fillStyle = '#03040c';
    view.ctx.fillRect(0, 0, w, h);
    starfield(view, clock);
    const [name, radius, au, day, night] = PLANETS[p.i - 1];
    const lamp: P = [-40, h * 0.3];
    // размеры: выбранная планета и Земля в одном масштабе
    const unit = Math.min((h * 0.26) / 11.2, (w * 0.3) / 11.2);
    const big: P = [w * 0.4, h * 0.3];
    const home: P = [w * 0.4 + Math.max(11.2 * unit, radius * unit) + 40, h * 0.3];
    planet(view, big, Math.max(3, radius * unit), [day, night], lamp, tint(day, 0.4));
    if (p.i === 6) {
      view.ctx.strokeStyle = 'rgba(240,220,170,0.75)';
      view.ctx.lineWidth = 4;
      view.ctx.beginPath();
      view.ctx.ellipse(big[0], big[1], radius * unit * 1.8, radius * unit * 0.45, -0.3, 0, Math.PI * 2);
      view.ctx.stroke();
    }
    planet(view, home, Math.max(3, unit), ['#8fd3ff', '#0b2350'], lamp, 'rgba(110,190,255,0.4)');
    text(view, name, big[0], h * 0.3 + Math.max(3, radius * unit) + 22, '#fff');
    text(view, 'Земля', home[0], home[1] + Math.max(3, unit) + 22, '#8fd3ff');
    // расстояния в настоящем масштабе
    const y = h * 0.72;
    const from = 30;
    const px = (d: number) => from + ((w - 56) * d) / 31;
    sun(view, [from, y], 10);
    line(view, from, y, w - 18, y, '#34406a', 2);
    PLANETS.forEach(([, , d, c], k) => {
      const chosen = k === p.i - 1;
      if (chosen) glow(view, [px(d), y], 20 + 3 * Math.sin(clock * 4), '#ffd97a', 0.9);
      ball(view, [px(d), y], chosen ? 6 : 3, c);
    });
    // луч света летит от Солнца к планете
    const travel = t > 0 ? Math.min(1, t / 7) : (clock * 0.2) % 1;
    const at = from + (px(au) - from) * travel;
    line(view, from, y - 14, at, y - 14, 'rgba(255,240,170,0.6)', 2);
    glow(view, [at, y - 14], 12, '#fff2b0', 1);
    text(view, '0', from, y + 26, '#778');
    text(view, '30 а. е.', px(30), y + 26, '#778');
    caption(view, task && t < 8 ? 'Сколько минут летит свет?' : `${name}: свет идёт ${ru(lightMinutes(au), 1)} мин`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: примерно ${task.target} минут.` }
      : { ok: false, message: p.ans < task.target ? 'Свет идёт дольше.' : 'Свет добирается быстрее.' };
  },
};

/** Время жизни на главной последовательности, млрд лет. */
export const lifetime = (mass: number) => 10 * mass ** -2.5;
export const STAR_END = ['белый карлик', 'нейтронная звезда', 'чёрная дыра'];
export const ending = (mass: number) => (mass < 10 ? 1 : mass < 40 ? 2 : 3);
const STAGE_NAMES = ['облако газа', 'обычная звезда', 'гигант', 'финал'];

export const starlife: Scene = {
  alive: true,
  section: 'Космос',
  nav: 'Жизнь звезды',
  title: 'Как рождается и умирает звезда',
  subtitle: 'Всё решает масса: чем тяжелее звезда, тем ярче она горит, тем меньше живёт и тем бурнее конец.',
  params: [
    { key: 'm', label: 'Масса звезды (в массах Солнца)', unit: '', color: YELLOW, min: 1, max: 50, step: 1, value: 1 },
    { key: 'stage', label: 'Этап: облако, звезда, гигант, финал', unit: '', color: GREEN, min: 1, max: 4, step: 1, value: 2 },
    { key: 'ans', label: 'Твой ответ: 1 белый карлик, 2 нейтронная звезда, 3 чёрная дыра', unit: '', color: RED, min: 1, max: 3, step: 1, value: 1, taskOnly: true },
  ],
  legend: [['#ffd97a', 'лёгкая звезда — жёлтая'], ['#9cc4ff', 'тяжёлая — голубая'], ['#ff6b4a', 'гигант']],

  makeTask() {
    const m = pick([1, 2, 5, 15, 20, 30, 50]);
    return {
      text: m === 1 ? 'Звезда массой с наше Солнце. Чем закончится её жизнь?' : `Звезда в ${m} раз${m % 10 >= 2 && m % 10 <= 4 && (m < 10 || m > 20) ? 'а' : ''} тяжелее Солнца. Чем закончится её жизнь?`,
      fixed: { m },
      target: ending(m),
      hint: `\\begin{gathered}M<10:\\ \\text{белый карлик}\\\\10\\le M<40:\\ \\text{нейтронная звезда}\\end{gathered}`,
    };
  },

  formulas(p, task) {
    const law = `\\tau\\approx 10\\,\\text{млрд лет}\\cdot M^{-2{,}5}`;
    if (task) return [law];
    const tau = lifetime(p.m);
    return [law, `M=${yellow(p.m)}:\\;\\tau\\approx ${green(tau >= 0.1 ? `${n(tau, 1)}\\,\\text{млрд лет}` : `${n(tau * 1000, 0)}\\,\\text{млн лет}`)}`];
  },

  duration: () => 12,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    view.ctx.fillStyle = '#04030c';
    view.ctx.fillRect(0, 0, w, h);
    starfield(view, clock);
    const s = t > 0 && t < 12 ? 1 + Math.floor(t / 3) : t >= 12 ? 4 : p.stage;
    const at: P = [w / 2, h * 0.43];
    const R = Math.min(w, h) * 0.13;
    const color = p.m < 3 ? '#ffd97a' : p.m < 10 ? '#fff4dc' : '#9cc4ff';
    const size = R * (0.8 + 0.5 * Math.min(1, p.m / 30));
    const hidden = task && s === 4 && t < 12;
    if (s === 1) {
      for (let i = 0; i < 90; i++) {
        const a = noise(i) * 6.283 + clock * 0.15 * (1 + noise(i + 2));
        const d = R * (0.3 + noise(i + 9) * 2.4);
        glow(view, [at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d * 0.6], 14 + noise(i + 5) * 18, i % 3 ? '#8a6ad0' : '#5a8ae0', 0.3);
      }
      glow(view, at, R, '#ffd0a0', 0.5 + 0.2 * Math.sin(clock * 3));
    } else if (s === 2 || s === 3) {
      const r = s === 2 ? size : size * 2.1;
      const fill = s === 2 ? color : '#ff6b4a';
      glow(view, at, r * 2.3 + 4 * Math.sin(clock * 3), fill, 0.5);
      ball(view, at, r, fill);
      // мягкая зернистость поверхности и тёмный край диска
      for (let i = 0; i < 16; i++) {
        const a = noise(i + 30) * 6.283 + clock * 0.06;
        const d = Math.sqrt(noise(i + 60)) * r * 0.7;
        glow(view, [at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d], r * 0.2, blend(fill, '#ffffff', i % 2 ? 0.45 : 0), 0.16);
      }
      ring(view, at, r, tint(blend(fill, '#000000', 0.5), 0.5), 2);
      // лучи-«дифракционные шипы» и планета на орбите: звезда выглядит живой
      for (let k = 0; k < 4; k++) {
        const a = k * (Math.PI / 2) + 0.4;
        const long = r * (s === 2 ? 3.2 : 4.2);
        const g = view.ctx.createLinearGradient(at[0], at[1], at[0] + Math.cos(a) * long, at[1] + Math.sin(a) * long);
        g.addColorStop(0, tint(fill, 0.55));
        g.addColorStop(1, tint(fill, 0));
        view.ctx.strokeStyle = g;
        view.ctx.lineWidth = 2;
        view.ctx.beginPath();
        view.ctx.moveTo(at[0], at[1]);
        view.ctx.lineTo(at[0] + Math.cos(a) * long, at[1] + Math.sin(a) * long);
        view.ctx.stroke();
      }
      const orbit = r * (s === 2 ? 3.3 : 5.5);
      view.ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      view.ctx.setLineDash([3, 6]);
      view.ctx.beginPath();
      view.ctx.ellipse(at[0], at[1], orbit, orbit * 0.32, 0, 0, Math.PI * 2);
      view.ctx.stroke();
      view.ctx.setLineDash([]);
      ball(view, [at[0] + Math.cos(clock * (s === 2 ? 0.5 : 0.3)) * orbit, at[1] + Math.sin(clock * (s === 2 ? 0.5 : 0.3)) * orbit * 0.32], 4.5, '#7cc4ff');
      // протуберанцы по краю
      for (let i = 0; i < 4; i++) {
        const a = clock * 0.2 + i * 1.6;
        glow(view, [at[0] + Math.cos(a) * r * 1.02, at[1] + Math.sin(a) * r * 1.02], r * 0.25, fill, 0.22 + 0.1 * Math.sin(clock * 2 + i));
      }
    } else if (hidden) {
      glow(view, at, R * 2, '#ffffff', 0.25);
      text(view, '?', at[0], at[1] + 4, '#fff');
    } else {
      const end = ending(p.m);
      // сброшенная оболочка расширяется
      for (let k = 0; k < 3; k++) ring(view, at, R * (1.2 + ((clock * 0.3 + k / 3) % 1) * 2), tint(end === 1 ? '#6ae0d0' : '#ff8a5a', 0.5 * (1 - ((clock * 0.3 + k / 3) % 1))), 4);
      if (end === 1) {
        glow(view, at, R, '#dff4ff', 0.8);
        ball(view, at, R * 0.22, '#eaf6ff');
      } else if (end === 2) {
        for (const side of [-1, 1]) {
          const a = clock * 4;
          line(view, at[0], at[1], at[0] + Math.sin(a) * R * 2.6 * side, at[1] - Math.cos(a) * R * 1.4 * side, 'rgba(160,210,255,0.55)', 5);
        }
        glow(view, at, R * 0.8, '#b8d8ff', 0.9);
        ball(view, at, R * 0.18, '#cfe6ff');
      } else {
        view.ctx.strokeStyle = 'rgba(255,170,80,0.85)';
        view.ctx.lineWidth = 6;
        view.ctx.beginPath();
        view.ctx.ellipse(at[0], at[1], R * 1.6, R * 0.45, -0.25, 0, Math.PI * 2);
        view.ctx.stroke();
        glow(view, at, R * 1.2, '#ffb060', 0.5);
        view.ctx.fillStyle = '#000000';
        view.ctx.beginPath();
        view.ctx.arc(at[0], at[1], R * 0.6, 0, Math.PI * 2);
        view.ctx.fill();
        ring(view, at, R * 0.62, '#ffd090', 2);
      }
    }
    const step = Math.min(120, (w - 20) / 4);
    STAGE_NAMES.forEach((name, i) => {
      const x = w / 2 + (i - 1.5) * step;
      panel(view, x - step / 2 + 3, h - 82, step - 6, 28, i + 1 === s ? '#ffd97a' : '#8899cc', i + 1 === s ? 0.3 : 0.06);
      // в узкие клетки названия не помещаются: там номера, а название стоит в подписи
      text(view, step < 105 ? String(i + 1) : name, x, h - 64, i + 1 === s ? '#fff' : '#8899bb');
    });
    caption(view, hidden || (task && s === 4) ? 'Что останется от звезды?' : s === 4 ? `Финал: ${STAR_END[ending(p.m) - 1]}` : STAGE_NAMES[s - 1]);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: ${STAR_END[task.target - 1]}.` }
      : { ok: false, message: 'Вспомни, что решает масса.' };
  },
};

const THINGS = ['далеко: 10 м', 'средне: 1 м', 'близко: 25 см'];
/** Расстояние до предмета, м. */
export const DISTANCE = [10, 1, 0.25];
/** Оптическая сила, которую добавляет хрусталик или очки, диоптрии. */
export const needed = (d: number) => 1 / d;

export const vision: Scene = {
  alive: true,
  section: 'Человек',
  nav: 'Зрение',
  title: 'Как мы видим',
  subtitle: 'Глаз — живой фотоаппарат. Хрусталик меняет выпуклость, чтобы картинка точно легла на сетчатку.',
  params: [
    { key: 'where', label: 'Предмет: далеко, средне, близко', unit: '', color: GREEN, min: 1, max: 3, step: 1, value: 1 },
    { key: 'acc', label: 'Хрусталик напрягается', unit: 'дптр', color: YELLOW, min: 0, max: 4, step: 1, value: 0 },
  ],
  legend: [['#ffd97a', 'лучи света'], ['#9fd8ff', 'хрусталик'], ['#ff7a7a', 'сетчатка']],

  makeTask() {
    const where = pick([1, 2, 3]);
    return { text: `Предмет ${['в 10 метрах', 'в 1 метре', 'в 25 сантиметрах'][where - 1]}. Настрой хрусталик так, чтобы картинка была резкой.`, fixed: { where }, target: Math.round(needed(DISTANCE[where - 1])), hint: `D\\approx\\dfrac{1}{d},\\; d\\text{ в метрах}` };
  },

  formulas(p, task) {
    const law = `D=\\dfrac{1}{d}`;
    if (task) return [law];
    return [law, `d=${green(n(DISTANCE[p.where - 1], 2))}\\,\\text{м}:\\;D\\approx ${yellow(n(needed(DISTANCE[p.where - 1]), 1))}\\,\\text{дптр}`];
  },

  duration: () => 5,

  draw(view, p, t, _task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#101a30', '#060912', '#9fd8ff');
    motes(view, clock, '#cfe6ff', 12);
    const miss = p.acc - Math.round(needed(DISTANCE[p.where - 1]));
    const R = Math.min(w * 0.22, h * 0.28);
    const eye: P = [w * 0.66, h * 0.42];
    const lens: P = [eye[0] - R * 0.82, eye[1]];
    const retina = eye[0] + R * 0.96;
    ball(view, eye, R, '#c9c4d8');
    view.ctx.fillStyle = 'rgba(30,14,30,0.82)';
    view.ctx.beginPath();
    view.ctx.arc(eye[0], eye[1], R * 0.93, 0, Math.PI * 2);
    view.ctx.fill();
    view.ctx.strokeStyle = '#ff7a7a';
    view.ctx.lineWidth = 4;
    view.ctx.beginPath();
    view.ctx.arc(eye[0], eye[1], R * 0.9, -0.9, 0.9);
    view.ctx.stroke();
    const thick = R * (0.09 + p.acc * 0.035);
    view.ctx.fillStyle = 'rgba(160,216,255,0.65)';
    view.ctx.beginPath();
    view.ctx.ellipse(lens[0], lens[1], thick, R * 0.34, 0, 0, Math.PI * 2);
    view.ctx.fill();
    // предмет — свеча; чем дальше, тем левее
    const x = w * [0.07, 0.17, 0.26][p.where - 1];
    line(view, x, eye[1] + 30, x, eye[1] - 8, '#e8dcc0', 7);
    glow(view, [x, eye[1] - 20], 26 + 3 * Math.sin(clock * 9), '#ffb347', 0.9);
    ball(view, [x, eye[1] - 18], 6, '#ffd97a');
    text(view, THINGS[p.where - 1], Math.max(48, x), eye[1] + 52, '#b8c8e8');
    // лучи сходятся перед сетчаткой или за ней
    const focus = retina + miss * R * 0.22;
    for (const k of [-1, 0, 1]) {
      const through: P = [lens[0], eye[1] + k * R * 0.24];
      line(view, x, eye[1] - 18, ...through, 'rgba(255,217,122,0.85)', 1.6);
      const slope = (eye[1] + 8 - through[1]) / (focus - through[0]);
      line(view, ...through, retina, through[1] + slope * (retina - through[0]), 'rgba(255,217,122,0.85)', 1.6);
      const q = (clock * 0.7 + k * 0.2) % 1;
      glow(view, [x + (through[0] - x) * Math.abs(q), eye[1] - 18 + (through[1] - eye[1] + 18) * Math.abs(q)], 6, '#fff2b0', 0.9);
    }
    // зрительный нерв и подписи частей глаза
    curve(view, [[eye[0] + R * 0.94, eye[1] + R * 0.3], [eye[0] + R * 1.12, eye[1] + R * 0.42], [eye[0] + R * 1.3, eye[1] + R * 0.46]], '#e8cf8a', Math.max(5, R * 0.13));
    const parts = [
      { name: 'хрусталик', tip: [lens[0], lens[1] - R * 0.26] as P, at: [eye[0] - R * 1.35, eye[1] - R - 14] as P },
      { name: 'сетчатка', tip: [eye[0] + Math.cos(-0.6) * R * 0.9, eye[1] + Math.sin(-0.6) * R * 0.9] as P, at: [w - 6, eye[1] - R - 14] as P, align: 'right' as const },
      { name: 'стекловидное тело', tip: [eye[0] - R * 0.25, eye[1] + R * 0.6] as P, at: [6, eye[1] + R - 4] as P, align: 'left' as const },
      { name: 'зрительный нерв', tip: [eye[0] + R * 1.2, eye[1] + R * 0.45] as P, at: [w - 6, eye[1] + R + 22] as P, align: 'right' as const },
    ];
    if (w < 470) numbered(view, parts, 14);
    else for (const label of parts) callout(view, label);
    // что видит человек
    const blur = Math.min(1, Math.abs(miss) / 3);
    const screen: P = [w * 0.5, h - 92];
    panel(view, screen[0] - 70, screen[1] - 34, 140, 68, '#9fd8ff', 0.08);
    for (let i = 0; i < (blur ? 7 : 1); i++) glow(view, [screen[0] + Math.cos(i * 2.4) * blur * 18, screen[1] - 4 + Math.sin(i * 2.4) * blur * 14], 24 + blur * 14, '#ffb347', blur ? 0.3 : 0.95);
    if (!miss) ball(view, [screen[0], screen[1] - 4], 8, '#ffe8a0');
    caption(view, t > 0 && t < 5 ? 'Свет идёт в глаз…' : miss === 0 ? 'Резко: лучи сошлись на сетчатке' : miss < 0 ? 'Мутно: хрусталик слишком плоский' : 'Мутно: хрусталик слишком выпуклый');
  },

  judge(p, task) {
    return p.acc === task.target
      ? { ok: true, message: 'Верно: картинка резкая.' }
      : { ok: false, message: p.acc < task.target ? 'Хрусталик слишком плоский.' : 'Хрусталик слишком выпуклый.' };
  },
};

/** Какое место улитки отзывается на частоту f (0 — у входа, 1 — в глубине), по формуле Гринвуда. */
export const place = (f: number) => 1 - Math.log10(f / 165.4 + 0.88) / 2.1;
export const FREQS = [100, 250, 500, 1000, 2000, 4000, 8000, 16000];
let audio: AudioContext | undefined;
function beep(f: number) {
  audio ??= new AudioContext();
  void audio.resume();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  osc.frequency.value = f;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.1, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + 1.6);
}

export const hearing: Scene = {
  alive: true,
  section: 'Человек',
  nav: 'Слух',
  title: 'Как мы слышим',
  subtitle: 'Звук качает барабанную перепонку, три косточки передают дрожь в улитку. Разные ноты будят разные места улитки.',
  params: [{ key: 'f', label: 'Высота звука: от 1 (низкий) до 8 (высокий)', unit: '', color: YELLOW, min: 1, max: 8, step: 1, value: 4 }],
  legend: [['#7cc4ff', 'звуковая волна'], ['#ffd97a', 'место в улитке, которое отзывается']],
  sound: (p) => beep(FREQS[p.f - 1]),

  makeTask() {
    const target = pick([1, 2, 3, 4, 5, 6, 7, 8]);
    return {
      text: `Подбери звук, на который улитка отзывается на расстоянии ${ru(place(FREQS[target - 1]) * 100, 0)}% пути от входа.`,
      fixed: {},
      target,
      hint: `\\begin{gathered}\\text{высокие звуки — у входа}\\\\\\text{низкие — в глубине}\\end{gathered}`,
    };
  },

  formulas(p, task) {
    const law = [`\\text{высокий звук — у входа}`, `\\text{низкий — в глубине}`];
    if (task) return law;
    return [...law, `f=${yellow(FREQS[p.f - 1])}\\,\\text{Гц}`];
  },

  duration: () => 4,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#24101c', '#0c0509', '#ff9ab0');
    const f = FREQS[p.f - 1];
    const mid = h * 0.4;
    const drum = w * 0.3;
    const shake = Math.sin(clock * (6 + p.f * 3)) * 4;
    const waves = 2 + p.f;
    for (let k = 0; k < 3; k++) {
      curve(view, Array.from({ length: 80 }, (_, i) => {
        const x = (i / 79) * (drum - 14) + 4;
        return [x, mid + (k - 1) * 22 + Math.sin((x / drum) * waves * 6.283 - clock * 8) * 9] as P;
      }), tint('#7cc4ff', 0.75), 2);
    }
    // перепонка и косточки
    curve(view, [[drum, mid - 44], [drum + shake, mid], [drum, mid + 44]], '#f0b8a0', 5);
    const bones: P[] = [[drum + shake, mid], [drum + 26 + shake * 0.6, mid - 18], [drum + 48 - shake * 0.3, mid + 2], [drum + 72 + shake * 0.5, mid - 4]];
    curve(view, bones, '#efe4cc', 6);
    for (const q of bones) ball(view, q, 6, '#efe4cc');
    // улитка — спираль, высокие частоты снаружи
    const centre: P = [w * 0.72, mid];
    const R = Math.min(w * 0.22, h * 0.27);
    const spiral = (k: number): P => {
      const a = Math.PI + k * Math.PI * 4.6;
      const r = R * (1 - 0.82 * k);
      return [centre[0] + Math.cos(a) * r, centre[1] + Math.sin(a) * r];
    };
    const points = Array.from({ length: 160 }, (_, i) => spiral(i / 159));
    curve(view, points, '#7a3048', 24);
    curve(view, points, '#c8607c', 14);
    const k = place(f);
    const lit = !task || t >= 4;
    const spot = spiral(Math.min(1, Math.max(0, k)));
    if (lit) {
      glow(view, spot, 30 + 6 * Math.sin(clock * 10), '#ffd97a', 0.95);
      ball(view, spot, 7, '#ffd97a');
    }
    if (task) {
      const goal = spiral(place(FREQS[task.target - 1]));
      ring(view, goal, 15 + Math.sin(clock * 4) * 2, GREEN, 2.5);
    }
    // подписи частей уха
    const parts = [
      { name: 'слуховой проход', tip: [drum * 0.45, mid - 22] as P, at: [6, mid - 76] as P, align: 'left' as const },
      { name: 'барабанная перепонка', tip: [drum + 2, mid + 30] as P, at: [6, mid + 78] as P, align: 'left' as const },
      { name: 'молоточек', tip: [drum + 14, mid - 10] as P, at: [drum + 4, mid - 108] as P },
      { name: 'наковальня', tip: [drum + 38, mid - 8] as P, at: [drum + 56, mid - 82] as P },
      { name: 'стремечко', tip: [drum + 62, mid - 1] as P, at: [drum + 90, mid + 56] as P },
      { name: 'улитка', tip: [centre[0] + R * 0.7, centre[1] - R * 0.7] as P, at: [w - 6, mid - R - 14] as P, align: 'right' as const },
    ];
    if (w < 470) numbered(view, parts, 14);
    else for (const label of parts) callout(view, label);
    // клавиши высоты
    const step = Math.min(56, (w - 24) / 8);
    for (let i = 0; i < 8; i++) {
      const x = w / 2 + (i - 3.5) * step;
      panel(view, x - step / 2 + 2, h - 84, step - 4, 34, i === p.f - 1 ? '#ffd97a' : '#ff9ab0', i === p.f - 1 ? 0.35 : 0.08);
      text(view, String(i + 1), x, h - 62, '#fff');
    }
    caption(view, task && t < 4 ? `Звук ${p.f}: нажми «Запустить» и послушай` : `${f} Гц отзывается на ${ru(k * 100, 0)}% пути`);
  },

  judge(p, task) {
    return p.f === task.target
      ? { ok: true, message: `Верно: это ${FREQS[task.target - 1]} Гц.` }
      : { ok: false, message: p.f < task.target ? 'Нужен звук повыше.' : 'Нужен звук пониже.' };
  },
};
