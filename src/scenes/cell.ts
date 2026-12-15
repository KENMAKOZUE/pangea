// Фотосинтез и синтез белка.
import { line, text, type View } from '../draw.ts';
import { n, pick } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, dot, green, ring, vector, yellow, type P } from './common.ts';
import { ball, glow, tint } from './chem-art.ts';
import { fill, gradient, smooth, stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, snap, split, stage } from './kit.ts';
import { panel } from './themes.ts';
import { noise } from './sky.ts';

// ——— Фотосинтез ———

/** Скорость в процентах от наибольшей: её держит то, чего не хватает. */
export const rate = (light: number, co2: number) => Math.min(100, light * 1.6, co2 * 1.25);
export const limiter = (light: number, co2: number) => (light * 1.6 >= 100 && co2 * 1.25 >= 100 ? 0 : light * 1.6 < co2 * 1.25 ? 1 : 2);

export const photosynthesis: Scene = {
  drag: true,
  alive: true,
  tap(view, p, x, y): Values {
    return { ...p, light: snap((x / view.w) * 100, 0, 100, 5), co2: snap(100 - (y / view.h) * 100, 0, 100, 5) };
  },
  section: 'Биология',
  nav: 'Фотосинтез',
  title: 'Как лист делает еду из света',
  subtitle: 'Из воды и углекислого газа на свету получается сахар, а кислород выходит наружу. Скорость держит то, чего меньше всего.',
  params: [
    { key: 'light', label: 'Свет', unit: '%', color: YELLOW, min: 0, max: 100, step: 5, value: 40 },
    { key: 'co2', label: 'Углекислый газ', unit: '%', color: PURPLE, min: 0, max: 100, step: 5, value: 70 },
    { key: 'ans', label: 'Твой ответ: 1 свет, 2 углекислый газ', unit: '', color: RED, min: 1, max: 2, step: 1, value: 1, taskOnly: true },
  ],
  legend: [[YELLOW, 'свет'], [PURPLE, 'углекислый газ'], [BLUE, 'вода'], [GREEN, 'скорость']],

  makeTask() {
    const [light, co2] = pick([[20, 90], [90, 20], [30, 60], [70, 40], [15, 50], [55, 25], [40, 100], [100, 45]]);
    return {
      text: `Свет ${light}%, углекислого газа ${co2}%. Чего листу сейчас не хватает?`,
      fixed: { light, co2 },
      target: limiter(light, co2),
      hint: `\\text{прибавь мысленно то и другое: что ускорит лист?}`,
    };
  },

  formulas(p, task) {
    const law = `6\\,\\text{CO}_2+6\\,\\text{H}_2\\text{O}\\to\\text{C}_6\\text{H}_{12}\\text{O}_6+6\\,\\text{O}_2`;
    if (task) return [law];
    return [law, `\\text{скорость }${green(n(rate(p.light, p.co2), 0))}\\%`];
  },

  duration: () => 6,

  draw(view, p, _t, task, clock = 0) {
    const [leaf, graph] = split(view, 0.6);
    stage(view, '#0b2230', '#06120c', '#8ce99a');
    const speed = rate(p.light, p.co2) / 100;
    const sun: P = [leaf.x + 34, leaf.y + 30];
    glow(view, sun, 30 + p.light * 0.9, '#ffd97a', 0.2 + p.light / 180);
    ball(view, sun, 17, '#ffd04a');
    // лист строим в своей системе координат: u вдоль средней жилки, v поперёк
    const ang = -0.42;
    const Ln = Math.min(leaf.w * 0.68, leaf.h * 0.98);
    const base: P = [leaf.x + leaf.w * 0.26, leaf.y + leaf.h * 0.68];
    const L = (u: number, v: number): P => [base[0] + Ln * (u * Math.cos(ang) - v * Math.sin(ang)), base[1] + Ln * (u * Math.sin(ang) + v * Math.cos(ang))];
    const half = (u: number) => 0.3 * Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.72)) * (1 - 0.15 * u);
    const side = (sgn: number) => Array.from({ length: 21 }, (_, i) => L(i / 20, sgn * half(i / 20)));
    const outline = smooth([...side(1), ...side(-1).reverse()], 2);
    // мягкие лучи на лист
    const top = L(0.55, half(0.55));
    for (let i = 0; i < 4; i++) {
      const target = L(0.2 + i * 0.2, half(0.2 + i * 0.2) * 0.55);
      const dx = target[0] - sun[0];
      const dy = target[1] - sun[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 16;
      const ny = (dx / len) * 16;
      fill(view, [sun, [target[0] + nx, target[1] + ny], [target[0] - nx, target[1] - ny]], `rgba(255,217,122,${0.025 + p.light / 1500})`);
      stroke(view, [sun, target], tint('#ffd97a', 0.1 + p.light / 150), 2, [8, 9], -clock * 36);
    }
    void top;
    // черешок и лист
    const stem = smooth([L(-0.2, 0.05), L(-0.1, 0.01), L(0, 0)], 6);
    stroke(view, stem, '#2c6b3a', 7);
    stroke(view, stem, '#5fb457', 3);
    fill(view, outline, gradient(view, ...L(0, -0.3), ...L(0.9, 0.3), [[0, '#2a7a3e'], [0.5, '#4fae55'], [1, '#8bd96e']]));
    stroke(view, outline, '#b6f0a0', 1.6);
    const rib = Array.from({ length: 21 }, (_, i) => L(i / 20, 0));
    // жилки
    for (const sgn of [1, -1]) {
      for (let u = 0.14; u < 0.8; u += 0.11) {
        stroke(view, smooth([L(u, 0), L(u + 0.06, sgn * half(u) * 0.55), L(u + 0.13, sgn * half(u + 0.1) * 0.92)], 6), 'rgba(225,255,205,0.42)', 1.3);
      }
    }
    stroke(view, rib, '#e9ffd8', 3);
    // устьица на нижнем крае
    const stomata = [0.25, 0.4, 0.55, 0.7].map((u) => L(u, -half(u) * 0.97));
    for (const q of stomata) {
      view.ctx.fillStyle = 'rgba(8,40,24,0.9)';
      view.ctx.beginPath();
      view.ctx.ellipse(q[0], q[1], 6, 3, ang, 0, TAU);
      view.ctx.fill();
      view.ctx.strokeStyle = '#d4f7bf';
      view.ctx.lineWidth = 1.3;
      view.ctx.stroke();
    }
    // увеличение: хлоропласт со стопками мембран
    const zoom: P = [leaf.x + leaf.w * 0.82, leaf.y + leaf.h * 0.3];
    const zr = Math.min(46, leaf.w * 0.13);
    const spot = L(0.62, half(0.62) * 0.25);
    stroke(view, [spot, [zoom[0] - zr * 0.7, zoom[1] + zr * 0.7]], 'rgba(255,255,255,0.35)', 1, [3, 3]);
    ring(view, spot, 5, 'rgba(255,255,255,0.7)', 1.2);
    view.ctx.fillStyle = 'rgba(8,24,18,0.85)';
    view.ctx.beginPath();
    view.ctx.arc(zoom[0], zoom[1], zr, 0, TAU);
    view.ctx.fill();
    ring(view, zoom, zr, '#cfeec0', 1.8);
    view.ctx.fillStyle = '#2f8a46';
    view.ctx.beginPath();
    view.ctx.ellipse(zoom[0], zoom[1], zr * 0.82, zr * 0.5, -0.25, 0, TAU);
    view.ctx.fill();
    for (const gx of [-0.42, 0, 0.42]) {
      for (let k = 0; k < 4; k++) {
        const gy = zoom[1] + (k - 1.5) * zr * 0.15 + gx * zr * 0.1;
        view.ctx.fillStyle = tint('#e1ff8a', 0.35 + speed * 0.65);
        view.ctx.beginPath();
        view.ctx.roundRect(zoom[0] + gx * zr - zr * 0.15, gy - zr * 0.05, zr * 0.3, zr * 0.1, 3);
        view.ctx.fill();
      }
    }
    text(view, 'хлоропласт', zoom[0], zoom[1] + zr + 14, '#d8f5c8');
    // вода поднимается от корня по черешку и жилке
    const wpath = [...stem, ...rib.slice(0, 15)];
    for (let i = 0; i < 7; i++) {
      const k = (clock * (0.1 + speed * 0.25) + i / 7) % 1;
      dot(view, wpath[Math.floor(k * (wpath.length - 1))], 3.6, BLUE, speed > 0 ? 1 : 0.3);
    }
    // углекислый газ плывёт к устьицам и исчезает в листе
    for (let i = 0; i < Math.round(p.co2 / 8); i++) {
      const target = stomata[i % stomata.length];
      const k = (clock * 0.18 + noise(i)) % 1;
      const from: P = [leaf.x + leaf.w - 10, target[1] + 40 + noise(i + 8) * 40];
      const q: P = [from[0] + (target[0] - from[0]) * k, from[1] + (target[1] - from[1]) * k];
      const tilt = noise(i + 2) * 0.8;
      const a2 = 1 - k * k;
      for (const sd of [-1, 0, 1]) dot(view, [q[0] + sd * 5.5 * Math.cos(tilt), q[1] + sd * 5.5 * Math.sin(tilt)], sd ? 3.3 : 3, sd ? '#d9c2ff' : '#8a8f9c', a2);
    }
    // кислород поднимается от верхней поверхности
    const bubbles = Math.round(speed * 14);
    for (let i = 0; i < bubbles; i++) {
      const k = (clock * 0.22 + i / Math.max(1, bubbles)) % 1;
      const u = 0.25 + noise(i + 20) * 0.55;
      const q0 = L(u, half(u));
      ring(view, [q0[0] + Math.sin(k * 8 + i) * 5, q0[1] - k * (q0[1] - leaf.y - 8) * 0.9], 3 + k * 3.5, tint('#bfe8ff', 1 - k * 0.6), 1.5);
    }
    // сахар уходит вниз по черешку
    for (let i = 0; i < Math.round(speed * 6); i++) {
      const k = (clock * 0.12 + i / 6) % 1;
      const out = [L(0.3, 0), L(0.1, 0), ...stem.slice().reverse(), [stem[0][0] - 18, stem[0][1] + 40] as P];
      hex(view, out[Math.floor(k * (out.length - 1))], 6, '#ffe08a');
    }
    text(view, 'углекислый газ', leaf.x + leaf.w - 8, leaf.y + leaf.h - 12, '#c9a7ff', 'right');
    text(view, 'вода из корня', stem[0][0] - 4, stem[0][1] + 18, BLUE, 'left');
    text(view, 'кислород', L(0.5, half(0.5))[0] + 60, leaf.y + 14, '#bfe8ff');
    text(view, 'сахар', stem[0][0] + 44, stem[0][1] + 44, '#ffe08a');
    const at = plot(view, graph, [{ color: GREEN, value: (l) => rate(l, p.co2), width: 2.5 }], { xmax: 100, ymax: 110, x: 'свет, %', y: 'скорость' });
    mark(view, at(p.light, rate(p.light, p.co2)), YELLOW);
    hint(view, 'Тяни мышью: вбок — свет, вверх — газ');
    const lack = limiter(p.light, p.co2);
    finish(view, task ? 'Что держит скорость?' : lack === 0 ? 'Всего хватает: лист работает в полную силу' : lack === 1 ? 'Не хватает света' : 'Не хватает углекислого газа');
  },

  judge(p, task) {
    return judged(p.ans === task.target, task.target === 1 ? 'Верно: не хватает света.' : 'Верно: не хватает углекислого газа.', 'Не то: прибавь по очереди свет и газ в режиме «Лаборатория» и посмотри, что действительно ускоряет лист.');
  },
};

function hex(view: View, [x, y]: P, r: number, color: string) {
  const points = Array.from({ length: 7 }, (_, i): P => [x + r * Math.cos((i / 6) * TAU), y + r * Math.sin((i / 6) * TAU)]);
  fill(view, points, tint(color, 0.35));
  stroke(view, points, color, 1.8);
}

// ——— Синтез белка ———

/** Часть таблицы генетического кода: триплет мРНК → аминокислота, null — стоп. */
export const CODONS: Record<string, string | null> = {
  AUG: 'Мет', GCU: 'Ала', UUU: 'Фен', GGA: 'Гли', AAA: 'Лиз', CAC: 'Гис', UGG: 'Трп', CGA: 'Арг', GAA: 'Глу', UCA: 'Сер',
  CAA: 'Глн', UAC: 'Тир', AAG: 'Лиз', UAA: null, UAG: null, UGA: null,
};
export const GENES = ['AUGGCUCGAGGAUUUUGGUAA', 'AUGAAACAAGAAUCACACUAA', 'AUGUACAAGGCUGAAUUUUAA'];
const PAIR: Record<string, string> = { A: 'T', U: 'A', G: 'C', C: 'G' };

/** Замена одной буквы: триплет spot (начиная со 2-го) превращается в стоп, если это возможно одной буквой. */
export function mutate(gene: string, spot: number) {
  if (spot < 2) return gene;
  const from = (spot - 1) * 3;
  const codon = gene.slice(from, from + 3);
  const stop = ['UAA', 'UAG', 'UGA'].find((s) => [...s].filter((c, i) => c !== codon[i]).length === 1);
  return stop ? gene.slice(0, from) + stop + gene.slice(from + 3) : gene;
}

export function translate(rna: string) {
  const chain: string[] = [];
  for (let i = 0; i + 3 <= rna.length; i += 3) {
    const acid = CODONS[rna.slice(i, i + 3)];
    if (!acid) break;
    chain.push(acid);
  }
  return chain;
}

/** Буквы на экране — как в русском учебнике: урацил пишется «У». */
const LETTER: Record<string, string> = { A: 'А', U: 'У', T: 'Т', G: 'Г', C: 'Ц' };
const BASE: Record<string, string> = { A: '#ff8a7a', U: '#ffd97a', T: '#ffd97a', G: '#8ce99a', C: '#7cc4ff' };
const ACID = ['#ffb86b', '#7cc4ff', '#8ce99a', '#c9a7ff', '#ff9ac2', '#ffd97a', '#6ee7e0'];

/** Глинистая «глыба» из перекрывающихся шаров с бликом: так рисуют ферменты и рибосому на 3D-анимациях. */
function lump(view: View, x: number, y: number, rx: number, ry: number, seed: number, alpha = 0.9) {
  const c = view.ctx;
  c.save();
  c.globalAlpha = alpha;
  const base = Math.min(rx, ry);
  // сначала цельное тело, затем неровности поверх: получается одна глыба, а не гроздь шаров
  const body = c.createRadialGradient(x - rx * 0.3, y - ry * 0.4, base * 0.1, x, y, Math.max(rx, ry));
  body.addColorStop(0, '#dcc08a');
  body.addColorStop(0.6, '#a07b46');
  body.addColorStop(1, '#4f3a20');
  c.fillStyle = body;
  c.beginPath();
  c.ellipse(x, y, rx * 0.92, ry * 0.92, 0, 0, TAU);
  c.fill();
  for (let i = 0; i < 12; i++) {
    const a = noise(seed + i) * TAU;
    const px = x + Math.cos(a) * rx * (0.5 + noise(seed + i + 20) * 0.3);
    const py = y + Math.sin(a) * ry * (0.5 + noise(seed + i + 20) * 0.3);
    const r = base * (0.38 + noise(seed + i + 40) * 0.22);
    const g = c.createRadialGradient(px - r * 0.3, py - r * 0.35, r * 0.05, px, py, r);
    g.addColorStop(0, 'rgba(240,222,176,0.55)');
    g.addColorStop(0.6, 'rgba(160,125,70,0.25)');
    g.addColorStop(1, 'rgba(70,50,28,0.0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(px, py, r, 0, TAU);
    c.fill();
  }
  c.restore();
}

export const protein: Scene = {
  alive: true,
  tap(view, p, x): Values | null {
    const spot = Math.floor((x - 12) / ((view.w - 24) / 7)) + 1;
    if (spot < 2 || spot > 6) return null;
    return { ...p, spot: p.spot === spot ? 1 : spot };
  },
  section: 'Биология',
  nav: 'Синтез белка',
  title: 'От гена к белку',
  subtitle: 'С ДНК снимают копию — РНК. Рибосома читает её по три буквы и на каждую тройку приставляет свою аминокислоту.',
  params: [
    { key: 'gene', label: 'Ген', unit: '', color: BLUE, min: 1, max: 3, step: 1, value: 1 },
    { key: 'spot', label: 'Поломка в тройке (1 — без поломки)', unit: '', color: RED, min: 1, max: 6, step: 1, value: 1 },
  ],
  legend: [[BLUE, 'ДНК и РНК'], [PURPLE, 'рибосома'], [YELLOW, 'цепь аминокислот']],

  makeTask() {
    const gene = pick([1, 2, 3]);
    // тройки, которые одной заменой превращаются в стоп
    const spots = [2, 3, 4, 5, 6].filter((s) => mutate(GENES[gene - 1], s) !== GENES[gene - 1]);
    const spot = pick(spots);
    return {
      text: `Сломай одну тройку так, чтобы белок получился длиной ${spot - 1} (аминокислот).`,
      fixed: { gene },
      target: spot - 1,
      hint: `\\text{стоп-тройка обрывает цепь}`,
    };
  },

  formulas(p, task) {
    const law = `\\text{ДНК}\\to\\text{РНК}\\to\\text{белок}`;
    if (task) return [law];
    return [law, `\\text{три буквы — одна аминокислота, в цепи их }${yellow(translate(mutate(GENES[p.gene - 1], p.spot)).length)}`];
  },

  duration: () => 9,

  draw(view, p, t, _task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    stage(view, '#4a52b0', '#1b1a55', '#c9a7ff');
    // дрейфующие в цитоплазме пузырьки света создают глубину
    for (let i = 0; i < 14; i++) glow(view, [((noise(i) + clock * 0.004 * (1 + (i % 3))) % 1) * w, noise(i + 40) * h + Math.sin(clock * 0.5 + i) * 8], 20 + (i % 4) * 9, i % 2 ? '#9fb4ff' : '#d8c4ff', 0.12);
    const rna = mutate(GENES[p.gene - 1], p.spot);
    const chain = translate(rna);
    const phase = t > 0 ? t : clock % 11;
    const copied = clamp(phase / 3, 0, 1) * rna.length;
    const read = clamp((phase - 3.2) / 4.5, 0, 1) * (chain.length + 1);
    const step = (w - 24) / rna.length;
    const x = (i: number) => 12 + step * (i + 0.5);
    const size = Math.min(13, step * 0.46);
    // нуклеотид — цветная палочка с буквой, как на 3D-анимациях
    const letter = (s: string, at: P, alpha = 1, tall = 25) => {
      c.globalAlpha = alpha;
      const bw = Math.max(8, size * 1.45);
      c.fillStyle = BASE[s];
      c.beginPath();
      c.roundRect(at[0] - bw / 2, at[1] - tall / 2, bw, tall, 4);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.38)';
      c.fillRect(at[0] - bw / 2 + 1.5, at[1] - tall / 2 + 3, 2, tall - 6);
      if (size > 6) text(view, LETTER[s], at[0], at[1] + 4, '#10131f');
      c.globalAlpha = 1;
    };
    // ДНК: матричная нить и её пара
    const dna = h * 0.14;
    text(view, 'ДНК', 14, dna - 22, '#9fc4ff', 'left');
    const wave = (i: number) => Math.sin(i * 0.7 + clock) * 4;
    const openAt = (i: number) => (i < copied && copied < rna.length + 0.01 && phase < 3.2 ? 8 : 0);
    const upper = Array.from({ length: rna.length }, (_, i): P => [x(i), dna + wave(i) - openAt(i) - 14]);
    const lower = Array.from({ length: rna.length }, (_, i): P => [x(i), dna + 26 + wave(i) + openAt(i) + 14]);
    const polyX = x(Math.min(rna.length - 1, copied));
    const poly = phase < 3.2 && copied > 0;
    if (poly) lump(view, polyX, dna + 13, step * 2.8, 40, 3, 0.9);
    for (const strand of [upper, lower]) {
      stroke(view, smooth(strand, 4), '#8d93d8', 8);
      stroke(view, smooth(strand, 4), '#dfe2ff', 3);
    }
    for (let i = 0; i < rna.length; i++) {
      const template = PAIR[rna[i]];
      const other = ({ A: 'T', T: 'A', G: 'C', C: 'G' } as Record<string, string>)[template];
      const open = i < copied && copied < rna.length + 0.01 && phase < 3.2 ? 8 : 0;
      letter(other, [x(i), dna + wave(i) - open]);
      letter(template, [x(i), dna + 26 + wave(i) + open]);
    }
    // РНК-полимераза раскрывает спираль там, где идёт копирование
    if (poly) {
      const px = polyX;
      const side = px > w * 0.55 ? -1 : 1;
      line(view, px + side * step * 1.4, dna - 8, px + side * step * 3.2, dna - 30, 'rgba(255,255,255,0.7)', 1);
      text(view, 'РНК-полимераза', px + side * step * 3.3, dna - 30, '#ffffff', side > 0 ? 'left' : 'right');
    }
    // РНК растёт, потом по ней идёт рибосома
    const m = h * 0.4;
    text(view, 'РНК', 14, m - 20, '#ffd9a0', 'left');
    const ribbon: P[] = [[x(0), m], [x(Math.max(0, Math.ceil(copied) - 1)), m]];
    stroke(view, ribbon, '#d9d4f5', 5);
    const broken = rna !== GENES[p.gene - 1] ? (p.spot - 1) * 3 : -10;
    for (let i = 0; i < Math.floor(copied); i++) letter(rna[i], [x(i), m]);
    for (let k = 0; k < 7; k++) {
      const hit = k * 3 === broken;
      const left = x(k * 3) - step * 0.45;
      view.ctx.strokeStyle = hit ? RED : 'rgba(255,255,255,0.2)';
      view.ctx.lineWidth = hit ? 2.5 : 1;
      view.ctx.beginPath();
      view.ctx.roundRect(left, m - size - 5, step * 2.9, size * 2 + 10, 8);
      view.ctx.stroke();
      const acid = CODONS[rna.slice(k * 3, k * 3 + 3)];
      text(view, acid ?? 'стоп', x(k * 3 + 1), m + size + 20, acid ? 'rgba(255,255,255,0.65)' : '#ff8a7a');
    }
    const at = Math.min(chain.length, Math.floor(read));
    if (read > 0) {
      const rx = x(Math.min(6, Math.min(read, chain.length)) * 3 + 1);
      glow(view, [rx, m], step * 4.5, '#c9a7ff', 0.3);
      // рибосома из двух частей: большая сверху, малая снизу
      lump(view, rx, m - size - 16, step * 2.3, size + 14, 11, 0.78);
      lump(view, rx, m + size + 6, step * 1.7, size * 0.9, 29, 0.78);
      const sd = rx > w * 0.6 ? -1 : 1;
      line(view, rx + sd * step * 2.2, m - size - 22, rx + sd * step * 3.4, m - size - 38, 'rgba(255,255,255,0.7)', 1);
      text(view, 'рибосома', rx + sd * step * 3.5, m - size - 36, '#ffffff', sd > 0 ? 'left' : 'right');
    }
    // цепь складывается под рибосомой
    const count = read >= chain.length + 1 ? chain.length : at;
    const r = Math.min(22, w / 20);
    // готовая цепь сворачивается в клубок
    const fold = clamp((phase - 7.8) / 1.2, 0, 1);
    const done = read >= chain.length + 1;
    const bead = (i: number): P => {
      const open: P = [w / 2 + (i - (chain.length - 1) / 2) * r * 2.3, h * 0.68 + Math.sin(i * 1.7) * 12];
      const a = i * 1.25 + clock * 0.4 * fold;
      const rad = r * (0.8 + i * 0.38);
      const coil: P = [w / 2 + Math.cos(a) * rad * 1.15, h * 0.7 + Math.sin(a) * rad * 0.8];
      const f = done ? fold * fold * (3 - 2 * fold) : 0;
      return [open[0] + (coil[0] - open[0]) * f, open[1] + (coil[1] - open[1]) * f];
    };
    // пустые места под будущие аминокислоты
    for (let i = count; i < chain.length; i++) {
      c.strokeStyle = 'rgba(255,255,255,0.18)';
      c.setLineDash([3, 4]);
      c.beginPath();
      c.arc(...bead(i), r, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    for (let i = 1; i < count; i++) line(view, ...bead(i - 1), ...bead(i), '#e8e3ff', 4);
    for (let i = 0; i < count; i++) {
      ball(view, bead(i), r, ACID[i % ACID.length]);
      text(view, chain[i], bead(i)[0], bead(i)[1] + 4, '#10131f');
    }
    // тРНК: антикодон спаривается с кодоном, на другом конце висит аминокислота
    if (read > 0 && read < chain.length + 1) {
      const rx = x(Math.min(6, Math.min(read, chain.length)) * 3 + 1);
      const bob = Math.sin(clock * 3) * 2;
      const k = Math.min(6, Math.floor(read));
      const codon = rna.slice(k * 3, k * 3 + 3);
      const anti: Record<string, string> = { A: 'U', U: 'A', G: 'C', C: 'G' };
      const y0 = m + size + 24 + bob;
      stroke(view, [[rx - step, y0 + 12], [rx + step, y0 + 12]], '#ff9ac2', 4);
      stroke(view, [[rx, y0 + 12], [rx, y0 + 52]], '#ff9ac2', 5);
      for (const sd of [-1, 1]) {
        stroke(view, smooth([[rx, y0 + 26], [rx + sd * 12, y0 + 22], [rx + sd * 15, y0 + 32], [rx + sd * 6, y0 + 36], [rx, y0 + 34]], 5), '#ff9ac2', 3);
      }
      [...codon].forEach((ch, j) => letter(anti[ch] ?? ch, [rx + (j - 1) * step, y0 + 2], 0.95, 18));
      ball(view, [rx, y0 + 62], 9, ACID[Math.min(chain.length - 1, at) % ACID.length]);
    }
    text(view, 'белок', w / 2, h * 0.68 + r + 32, '#dfe6f4');
    hint(view, 'Нажми на тройку, чтобы сломать её');
    finish(view, phase < 3.2 ? 'Транскрипция: с ДНК снимают копию' : read < chain.length + 1 ? 'Трансляция: рибосома собирает белок' : `Готова цепь из ${chain.length} аминокислот`);
  },

  judge(p, task) {
    const length = translate(mutate(GENES[p.gene - 1], p.spot)).length;
    return judged(length === task.target, 'Верно: цепь оборвалась там, где нужно.', length > task.target ? 'Цепь длиннее нужной.' : 'Цепь короче нужной.');
  },
};
