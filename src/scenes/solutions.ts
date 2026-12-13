// Растворы: нейтрализация кислоты щёлочью и электролиз воды.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, curve, dot, green, red, yellow, blue, type P } from './common.ts';
import { ball, blend, glow, tint, vessel, wave } from './chem-art.ts';
import { caption } from './euclid.ts';
import { noise } from './sky.ts';

const ACID = { volume: 20, molar: 0.1 }; // 20 мл соляной кислоты 0,1 М

/** pH после добавления v мл щёлочи концентрации c. */
export function acidity(c: number, v: number) {
  const excess = ACID.molar * ACID.volume - c * v; // ммоль кислоты минус щёлочи
  const total = ACID.volume + v;
  if (Math.abs(excess) < 1e-9) return 7;
  return excess > 0 ? -Math.log10(excess / total) : 14 + Math.log10(-excess / total);
}

/** Цвет универсального индикатора. */
export function indicator(pH: number) {
  const stops: [number, string][] = [[2, '#ff4d4d'], [4, '#ff9a3d'], [6, '#ffe14d'], [7, '#4fd36b'], [8, '#35c9b8'], [10, '#3d7bff'], [13, '#8a4dff']];
  // цвет перетекает плавно от отметки к отметке
  const next = stops.findIndex((s) => s[0] >= pH);
  if (next === 0) return stops[0][1];
  if (next < 0) return stops[stops.length - 1][1];
  const [a, from] = stops[next - 1];
  const [b, to] = stops[next];
  return blend(from, to, (pH - a) / (b - a));
}

export const acids: Scene = {
  alive: true,
  section: 'Реакции',
  nav: 'Кислота и щёлочь',
  title: 'Нейтрализация',
  subtitle: 'В стакане 20 мл соляной кислоты 0,1 М. Добавляй щёлочь по каплям и следи за цветом индикатора.',
  params: [
    { key: 'v', label: 'Добавить щёлочи NaOH', unit: 'мл', color: BLUE, min: 0, max: 40, step: 0.5, value: 10 },
    { key: 'c', label: 'Концентрация щёлочи', unit: 'М', color: GREEN, min: 0.05, max: 0.2, step: 0.05, value: 0.1 },
  ],
  legend: [[RED, 'ионы H⁺ (кислота)'], [BLUE, 'ионы OH⁻ (щёлочь)'], [GREEN, 'нейтрально'], [YELLOW, 'кривая pH']],

  makeTask() {
    const c = pick([0.05, 0.1, 0.2]);
    return {
      text: `Щёлочь ${ru(c, 2)} М. Сколько миллилитров нужно добавить, чтобы раствор стал точно нейтральным?`,
      fixed: { c },
      target: (ACID.volume * ACID.molar) / c,
      hint: `${red('c_{к}')}\\,${red('V_{к}')}=${blue('c_{щ}')}\\,${blue('V_{щ}')}`,
    };
  },

  formulas(p, task) {
    const law = `\\text{HCl}+\\text{NaOH}\\to\\text{NaCl}+\\text{H}_2\\text{O}`;
    const ions = `\\text{pH}=-\\lg[\\text{H}^+]`;
    if (task) return [law, ions];
    return [law, ions, `\\text{pH}=${green(n(acidity(p.c, p.v), 2))}`];
  },

  duration: () => 6,


  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    // до запуска в лаборатории сразу виден итог, в задаче — исходная колба
    const added = t === 0 ? (task ? 0 : p.v) : p.v * Math.min(1, t / 5);
    const pH = acidity(p.c, added);
    const color = indicator(pH);
    const dripping = t > 0 && t < 5 && p.v > 0;
    const bw = Math.min(w * 0.4, 200);
    const bh = Math.min(h * 0.46, 230);
    const bx = w * 0.05 + 6;
    const by = h - 56 - bh;
    const level = 0.3 + (added / 40) * 0.34;
    const surface = by + bh - bh * level;
    // бюретка со щёлочью
    const nozzle = bx + bw / 2;
    const tube = by - 30;
    c.fillStyle = 'rgba(215,232,255,0.08)';
    c.beginPath();
    c.roundRect(nozzle - 9, 8, 18, tube - 8, 6);
    c.fill();
    c.strokeStyle = 'rgba(215,232,255,0.5)';
    c.lineWidth = 1.5;
    c.stroke();
    line(view, nozzle, tube - (tube - 14) * (1 - added / 45), nozzle, tube - 2, 'rgba(124,196,255,0.7)', 12);
    for (let y = 18; y < tube - 6; y += 12) line(view, nozzle + 4, y, nozzle + 9, y, 'rgba(215,232,255,0.5)', 1);
    line(view, nozzle, tube, nozzle, tube + 12, '#9aa0ad', 4);
    line(view, nozzle - 10, tube + 5, nozzle + 10, tube + 5, '#9aa0ad', 4);
    glow(view, [nozzle, by + bh * 0.7], bw * 0.85, color, 0.22);
    vessel(view, bx, by, bw, bh, color, level, clock, 0.42, dripping ? 3.5 : 1.8);
    if (dripping) {
      for (let i = 0; i < 2; i++) {
        const k = (t * 2.2 + i / 2) % 1;
        const y = tube + 16 + k * k * (surface - tube - 16);
        c.fillStyle = '#9cc8ff';
        c.beginPath();
        c.moveTo(nozzle, y - 9);
        c.quadraticCurveTo(nozzle + 5, y, nozzle, y + 3);
        c.quadraticCurveTo(nozzle - 5, y, nozzle, y - 9);
        c.fill();
        // круги на поверхности от упавшей капли
        const spread = (k + 0.15) % 1;
        c.strokeStyle = `rgba(255,255,255,${0.55 * (1 - spread)})`;
        c.lineWidth = 1.5;
        c.beginPath();
        c.ellipse(nozzle, surface + wave(nozzle, clock, 2), 6 + spread * bw * 0.22, 2 + spread * 5, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
    // лишние ионы плавают в растворе
    const excess = ACID.molar * ACID.volume - p.c * added;
    const ions = Math.round(Math.min(26, Math.abs(excess) * 13));
    const liquid = bh * level - 22;
    for (let i = 0; i < ions; i++) {
      const depth = noise(i + 170);
      const y = by + bh - 11 - depth * liquid + Math.cos(clock * 1.1 + i * 2) * 4;
      const inset = 0.29 * bw * Math.min(1, (by + bh - y) / (bh * 0.7));
      const x = bx + inset + 9 + noise(i + 70) * (bw - 2 * inset - 18) + Math.sin(clock * 0.8 + i) * 5;
      ball(view, [x, y], 6, excess > 0 ? '#ff8a7a' : '#7cc4ff');
      text(view, excess > 0 ? '+' : '−', x, y + 4, '#000');
    }
    // кривая титрования
    const left = bx + bw + 40;
    const right = w - 14;
    const top = 40;
    const bottom = h - 56;
    const px = (v: number) => left + ((right - left) * v) / 40;
    const py = (value: number) => bottom - ((bottom - top) * value) / 14;
    for (let value = 0; value <= 14; value += 7) {
      line(view, left, py(value), right, py(value), value === 7 ? 'rgba(140,233,154,0.45)' : '#232328');
      text(view, String(value), left - 8, py(value) + 4, undefined, 'right');
    }
    text(view, 'pH', left, top - 12, YELLOW, 'left');
    text(view, 'мл щёлочи', right, bottom + 16, undefined, 'right');
    const points: P[] = [];
    for (let v = 0; v <= added + 1e-9; v += 0.25) points.push([px(v), py(acidity(p.c, v))]);
    if (points.length > 1) {
      curve(view, points, tint('#ffd97a', 0.25), 7);
      curve(view, points, YELLOW, 2.5);
    }
    glow(view, [px(added), py(pH)], 14 + 2 * Math.sin(clock * 4), color, 0.8);
    dot(view, [px(added), py(pH)], 5, color);
    const kind = pH < 6.5 ? 'кислая среда' : pH > 7.5 ? 'щелочная среда' : 'нейтрально';
    caption(view, task && t < 6 ? `Добавлено ${ru(added)} мл: ${kind}` : `Добавлено ${ru(added)} мл, pH ${ru(pH, 2)}: ${kind}`);
  },

  judge(p, task) {
    if (Math.abs(p.v - task.target) < 1e-9) return { ok: true, message: `Точно: ${ru(task.target)} мл, получилась солёная вода.` };
    return { ok: false, message: p.v < task.target ? 'Кислота ещё осталась.' : 'Перелил: теперь раствор щелочной.' };
  },
};

const FARADAY = 96485;
const MOLAR = 24450; // мл газа в одном моле при 25 °C

/** Миллилитры водорода и кислорода за minutes минут при токе I. */
export function gases(p: Values) {
  const mole = (p.I * p.minutes * 60) / (2 * FARADAY);
  return { hydrogen: mole * MOLAR, oxygen: (mole / 2) * MOLAR };
}

export const electrolysis: Scene = {
  alive: true,
  section: 'Реакции',
  nav: 'Электролиз воды',
  title: 'Разложить воду током',
  subtitle: 'Ток разбирает воду на газы. Водорода всегда выходит вдвое больше, чем кислорода, — отсюда H₂O.',
  params: [
    { key: 'I', label: 'Сила тока', unit: 'А', color: YELLOW, min: 0.5, max: 3, step: 0.5, value: 1.5 },
    { key: 'minutes', label: 'Время', unit: 'мин', color: GREEN, min: 1, max: 30, step: 1, value: 15 },
  ],
  legend: [[BLUE, 'водород у «минуса»'], [RED, 'кислород у «плюса»'], [YELLOW, 'ток']],

  makeTask() {
    const I = pick([0.5, 1, 1.5, 2, 2.5]);
    const target = pick([5, 8, 10, 12, 15, 20, 25]);
    return {
      text: `Ток ${ru(I)} А. Сколько минут нужно, чтобы получить ${ru(gases({ I, minutes: target }).hydrogen, 0)} мл водорода?`,
      fixed: { I },
      target,
      hint: `\\nu(\\text{H}_2)=\\dfrac{${yellow('I')}\\,t}{2F},\\quad F=96485,\\quad V=\\nu\\cdot 24{,}45\\,\\text{л}`,
    };
  },

  formulas(p, task) {
    const law = `2\\text{H}_2\\text{O}\\to 2\\text{H}_2+\\text{O}_2,\\qquad \\nu=\\dfrac{${yellow('I')}\\,${green('t')}}{zF}`;
    if (task) return [law];
    const { hydrogen, oxygen } = gases(p);
    return [law, `V(\\text{H}_2)=${blue(n(hydrogen, 0))}\\,\\text{мл},\\quad V(\\text{O}_2)=${red(n(oxygen, 0))}\\,\\text{мл}`];
  },

  duration: () => 8,


  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    const part = t === 0 ? (task ? 0 : 1) : Math.min(1, t / 8);
    const { hydrogen, oxygen } = gases(p);
    const bw = Math.min(w - 40, 420);
    const bx = (w - bw) / 2;
    const bh = Math.min(h * 0.42, 220);
    const by = h - 84 - bh;
    vessel(view, bx, by, bw, bh, '#2f86e0', 0.86, clock);
    const full = gases({ I: 3, minutes: 30 }).hydrogen;
    const tubeTop = 22;
    const tubeBottom = by + bh - 46;
    const tw = Math.min(64, bw * 0.17);
    for (const [at, volume, color, label] of [[0.28, hydrogen, BLUE, 'H₂'], [0.72, oxygen, RED, 'O₂']] as const) {
      const x = bx + bw * at;
      // пробирка: сверху копится газ и вытесняет воду
      const gas = (tubeBottom - tubeTop - 20) * (volume / full) * part;
      const level = tubeTop + 8 + gas;
      const water = c.createLinearGradient(0, level, 0, tubeBottom);
      water.addColorStop(0, 'rgba(110,190,255,0.5)');
      water.addColorStop(1, 'rgba(47,134,224,0.3)');
      c.fillStyle = water;
      c.beginPath();
      for (let i = 0; i <= 10; i++) c.lineTo(x - tw / 2 + (tw * i) / 10, level + wave(x + i * 9, clock, 1.6));
      c.lineTo(x + tw / 2, tubeBottom);
      c.lineTo(x - tw / 2, tubeBottom);
      c.fill();
      glow(view, [x, (tubeTop + level) / 2], Math.max(8, gas * 0.6), color, 0.22);
      // электрод: металлический стержень
      const metal = c.createLinearGradient(x - 4, 0, x + 4, 0);
      metal.addColorStop(0, '#5c6068');
      metal.addColorStop(0.45, '#d6dae2');
      metal.addColorStop(1, '#4a4e56');
      c.fillStyle = metal;
      c.fillRect(x - 4, tubeBottom - 16, 8, by + bh + 16 - tubeBottom + 16);
      // пузырьки идут всегда, пока есть ток
      const bubbles = Math.round(p.I * (label === 'H₂' ? 9 : 4.5));
      for (let i = 0; i < bubbles; i++) {
        const k = (clock * (0.35 + noise(i + 3) * 0.3) + noise(i + 9)) % 1;
        const y = tubeBottom - 16 - k * Math.max(0, tubeBottom - 16 - level);
        const bx0 = x + (noise(i + 15) - 0.5) * tw * 0.65 * Math.min(1, k * 3) + Math.sin(clock * 5 + i) * 2;
        const size = 1.5 + 2.5 * k * (0.5 + noise(i + 21));
        c.strokeStyle = 'rgba(234,246,255,0.85)';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(bx0, y, size, 0, Math.PI * 2);
        c.stroke();
        dot(view, [bx0 - size * 0.3, y - size * 0.3], size * 0.3, '#ffffff');
      }
      c.strokeStyle = 'rgba(215,232,255,0.75)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x - tw / 2, tubeBottom);
      c.lineTo(x - tw / 2, tubeTop + 12);
      c.quadraticCurveTo(x - tw / 2, tubeTop - 4, x, tubeTop - 4);
      c.quadraticCurveTo(x + tw / 2, tubeTop - 4, x + tw / 2, tubeTop + 12);
      c.lineTo(x + tw / 2, tubeBottom);
      c.stroke();
      line(view, x - tw / 2 + 7, tubeTop + 16, x - tw / 2 + 7, tubeBottom - 12, 'rgba(255,255,255,0.13)', 5);
      line(view, x - tw / 2, level, x + tw / 2, level, color, 2);
      text(view, `${label} ${ru(volume * part, 0)} мл`, x + tw / 2 + 6, Math.max(tubeTop + 16, level - 6), color, 'left');
    }
    // батарея и провода, по которым бегут заряды
    const wire = by + bh + 16;
    c.setLineDash([5, 6]);
    c.lineDashOffset = -clock * p.I * 14;
    line(view, bx + bw * 0.28, wire, bx + bw * 0.5 - 24, wire, YELLOW, 2.5, [5, 6]);
    line(view, bx + bw * 0.5 + 24, wire, bx + bw * 0.72, wire, YELLOW, 2.5, [5, 6]);
    c.setLineDash([]);
    c.lineDashOffset = 0;
    c.fillStyle = '#2b2b33';
    c.beginPath();
    c.roundRect(bx + bw * 0.5 - 24, wire - 12, 48, 24, 6);
    c.fill();
    text(view, '−  +', bx + bw * 0.5, wire + 4, YELLOW);
    caption(view, `${ru(p.minutes * part)} мин при ${ru(p.I)} А`);
  },

  judge(p, task) {
    return p.minutes === task.target
      ? { ok: true, message: `Верно: за ${task.target} минут выйдет ${ru(gases(p).hydrogen, 0)} мл водорода.` }
      : { ok: false, message: `За ${p.minutes} мин получится ${ru(gases(p).hydrogen, 0)} мл.` };
  },
};
