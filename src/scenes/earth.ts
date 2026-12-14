// Земля: плиты, землетрясение, времена года, круговорот воды.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { GREEN, RED, YELLOW, curve, dot, green, rad, red, ring, vector, yellow, type P } from './common.ts';
import { ball, blend, glow, tint } from './chem-art.ts';
import { caption } from './euclid.ts';
import { cloud, conifer, fill, frame, gradient, jagged, puff, smooth, stroke, trace } from './land-art.ts';
import { tr } from '../i18n.ts';
import { earth, noise, starfield, sun } from './sky.ts';
import { backdrop, near, panel } from './themes.ts';

function poly(view: View, points: P[], fill: string | CanvasGradient) {
  const c = view.ctx;
  c.fillStyle = fill;
  c.beginPath();
  for (const q of points) c.lineTo(...q);
  c.closePath();
  c.fill();
}

function sky(view: View, top: string, bottom: string, height: number) {
  const g = view.ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  view.ctx.fillStyle = g;
  view.ctx.fillRect(0, 0, view.w, height);
}

const TAU = Math.PI * 2;

/** Вечернее небо со звёздами и дальними хребтами — как над вулканом. */
function dusk(view: View, ground: number, clock: number) {
  const { w, h } = view;
  const c = view.ctx;
  c.fillStyle = gradient(view, 0, 0, 0, ground, [[0, '#0d1430'], [0.55, '#35406e'], [1, '#e28a5e']]);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) dot(view, [noise(i) * w, noise(i + 77) * ground * 0.5], 0.8, '#ffffff', 0.3 + 0.3 * Math.sin(clock * 2 + i));
  fill(view, jagged([[0, ground], [0, ground - h * 0.11], [w * 0.14, ground - h * 0.2], [w * 0.29, ground - h * 0.07], [w * 0.45, ground - h * 0.13], [w * 0.63, ground - h * 0.06], [w * 0.83, ground - h * 0.19], [w, ground - h * 0.09], [w, ground]], h * 0.035, 5), '#2c2c4e');
}

/** Горячая мантия с двумя конвекционными кругами; turn — куда они крутятся. */
function mantle(view: View, top: number, clock: number, turn: number) {
  const { w, h } = view;
  const c = view.ctx;
  c.fillStyle = gradient(view, 0, top, 0, h, [[0, '#6e2410'], [0.45, '#b8411a'], [1, '#ffab38']]);
  c.fillRect(0, top, w, h - top);
  for (let i = 0; i < 30; i++) {
    const at: P = [noise(i + 3) * w + Math.sin(clock * 0.4 + i) * 10, top + noise(i + 5) * (h - top)];
    glow(view, at, 16 + noise(i) * 24, i % 3 ? '#ffd27a' : '#ff5a1f', 0.22);
  }
  const rx = w * 0.19;
  const ry = Math.max(8, (h - top) * 0.3);
  for (const side of [-1, 1]) {
    const centre: P = [w / 2 + side * w * 0.25, top + (h - top) * 0.5];
    const dir = side * turn;
    const loop = Array.from({ length: 41 }, (_, i): P => [centre[0] + rx * Math.cos((i / 40) * TAU), centre[1] + ry * Math.sin((i / 40) * TAU)]);
    stroke(view, loop, 'rgba(255,215,140,0.45)', 2.5, [12, 9], -clock * 16 * dir);
    for (const base of [0, Math.PI]) {
      const a = base + clock * 0.4 * dir;
      const at: P = [centre[0] + rx * Math.cos(a), centre[1] + ry * Math.sin(a)];
      const way = Math.atan2(ry * Math.cos(a) * dir, -rx * Math.sin(a) * dir);
      fill(view, [[at[0] + 8 * Math.cos(way), at[1] + 8 * Math.sin(way)], [at[0] + 6 * Math.cos(way + 2.5), at[1] + 6 * Math.sin(way + 2.5)], [at[0] + 6 * Math.cos(way - 2.5), at[1] + 6 * Math.sin(way - 2.5)]], '#ffe3a8');
    }
  }
}

/** Плита в разрезе: слои породы, изогнутые по линии bend, и светлая кромка. */
function rockSlab(view: View, points: P[], colors: [string, string], bend: (x: number) => number, from: number, deep: number) {
  const { w } = view;
  const c = view.ctx;
  const ys = points.map((q) => q[1]);
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  fill(view, points, gradient(view, 0, y0, 0, y1, [[0, colors[0]], [1, colors[1]]]));
  c.save();
  trace(view, points);
  c.clip();
  for (let i = 1; i <= 5; i++) {
    const layer = Array.from({ length: 49 }, (_, k): P => {
      const x = (k / 48) * w;
      return [x, from + (i * deep) / 5 + bend(x) + (noise(i * 40 + k) - 0.5) * 4];
    });
    stroke(view, layer, i % 2 ? 'rgba(235,190,140,0.22)' : 'rgba(20,10,6,0.35)', i % 2 ? 3 : 6);
  }
  for (let i = 0; i < 46; i++) dot(view, [noise(i + 11) * w, y0 + noise(i + 23) * (y1 - y0)], 1 + noise(i + 31) * 2, '#000000', 0.25);
  c.restore();
  stroke(view, [...points, points[0]], 'rgba(255,205,160,0.4)', 1.4);
}

function ocean(view: View, floor: P[], level: number, clock: number) {
  const from = floor[0][0];
  const till = floor[floor.length - 1][0];
  const deepest = Math.max(...floor.map((q) => q[1]));
  fill(view, [[from, level], [till, level], ...[...floor].reverse()], gradient(view, 0, level, 0, deepest, [[0, 'rgba(64,160,220,0.85)'], [1, 'rgba(10,44,90,0.95)']]));
  for (let row = 0; row < 3; row++) {
    const wave: P[] = [];
    for (let x = from; x <= till; x += 7) wave.push([x, level + row * 6 + Math.sin(x * 0.06 - clock * 2 + row * 2) * 2]);
    stroke(view, wave, `rgba(205,238,255,${0.7 - row * 0.22})`, row ? 1 : 2);
  }
}

function house(view: View, x: number, y: number, size: number, roof = '#9c4232') {
  const c = view.ctx;
  c.fillStyle = '#d8c3a0';
  c.fillRect(x - size * 0.5, y - size * 0.6, size, size * 0.6);
  fill(view, [[x - size * 0.65, y - size * 0.6], [x, y - size * 1.1], [x + size * 0.65, y - size * 0.6]], roof);
  c.fillStyle = '#ffd97a';
  c.fillRect(x - size * 0.12, y - size * 0.38, size * 0.24, size * 0.22);
}

/** Подпись на тёмной плашке. */
function tag(view: View, s: string, x: number, y: number) {
  const c = view.ctx;
  c.font = '12px ui-sans-serif, system-ui, sans-serif';
  const half = c.measureText(tr(s)).width / 2 + 8;
  c.fillStyle = 'rgba(8,10,20,0.7)';
  c.beginPath();
  c.roundRect(x - half, y - 13, half * 2, 18, 9);
  c.fill();
  text(view, s, x, y, '#f0e6d8');
}

export const BOUNDARIES = ['расхождение', 'столкновение', 'погружение', 'скольжение'];

export const plates: Scene = {
  alive: true,
  section: 'Земля',
  nav: 'Плиты',
  title: 'Материки не стоят на месте',
  subtitle: 'Кора Земли разбита на плиты. Они ползут на несколько сантиметров в год: раздвигаются, сталкиваются, уходят друг под друга.',
  params: [
    { key: 'kind', label: 'Граница: расхождение, столкновение, погружение, скольжение', unit: '', color: YELLOW, min: 1, max: 4, step: 1, value: 1 },
    { key: 'v', label: 'Скорость плит', unit: 'см/год', color: GREEN, min: 1, max: 10, step: 1, value: 4 },
    { key: 'my', label: 'Прошло', unit: 'млн лет', color: RED, min: 0, max: 50, step: 1, value: 10 },
  ],
  legend: [['#8a6a4a', 'кора'], ['#ff7a2f', 'горячая мантия'], ['#3f8fd0', 'океан']],

  makeTask() {
    const v = pick([2, 4, 5]);
    const my = pick([10, 20, 30, 40]);
    return {
      text: `Два берега расходятся со скоростью ${v} см в год. Через сколько миллионов лет между ними станет на ${v * my * 10} км больше?`,
      fixed: { kind: 1, v },
      target: my,
      hint: `1\\,\\text{см/год}=10\\,\\text{км за 1 млн лет}`,
    };
  },

  formulas(p, task) {
    const law = `s=${green('v')}\\cdot ${red('t')}`;
    if (task) return [law];
    return [law, `s=${green(p.v)}\\,\\text{см/год}\\cdot ${red(p.my)}\\,\\text{млн лет}=${yellow(p.v * p.my * 10)}\\,\\text{км}`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    const passed = t > 0 ? (t / 8) * p.my : p.my;
    const km = p.v * passed * 10;
    const shift = Math.min(1, km / 5000);
    const ground = h * 0.5;
    const mid = w / 2;
    const crust = h * 0.13;
    const pace = clock * (0.3 + p.v * 0.07);
    const xs = (from: number, till: number, n = 40) => Array.from({ length: n + 1 }, (_, i) => from + ((till - from) * i) / n);
    frame(view);
    if (p.kind === 4) {
      // вид сверху: поля, река и дорога разорваны разломом
      const move = shift * h * 0.3;
      for (const side of [-1, 1]) {
        c.save();
        c.beginPath();
        c.rect(side < 0 ? 0 : mid, 0, mid, h);
        c.clip();
        c.translate(0, side * move);
        const COLORS = ['#4f7a3c', '#6d8f42', '#a89446', '#3f6a38', '#8a7a3e', '#5d8a4c'];
        const size = 74;
        for (let row = -Math.ceil(h / size); row < (h * 2) / size; row++) {
          for (let col = 0; col < 5; col++) {
            const x = (side < 0 ? 0 : mid) + (col * mid) / 5;
            const y = row * size;
            const kind = Math.floor(noise(row * 13 + col * 7 + side * 3 + 50) * COLORS.length);
            c.fillStyle = COLORS[kind];
            c.fillRect(x, y, mid / 5 + 1, size + 1);
            for (let k = 8; k < size; k += 11) line(view, x + 4, y + k, x + mid / 5 - 4, y + k, 'rgba(0,0,0,0.12)', 2);
          }
        }
        const from = side < 0 ? 0 : mid;
        const river = xs(from, from + mid, 24).map((x): P => [x, h * 0.68 + Math.sin((x - mid) * 0.025) * 16]);
        stroke(view, river, '#d8c58a', 17);
        stroke(view, river, '#3f8fd0', 11);
        stroke(view, river, 'rgba(225,246,255,0.7)', 1.5, [6, 14], -clock * 20);
        line(view, from, h * 0.36, from + mid, h * 0.36, '#2f2f34', 18);
        line(view, from, h * 0.36, from + mid, h * 0.36, '#ffe27a', 2, [10, 8]);
        for (let i = 0; i < 46; i++) {
          const x = from + noise(i + side * 100 + 400) * mid;
          const y = noise(i + side * 100 + 500) * h * 2 - h * 0.5;
          if (Math.abs(y - h * 0.36) < 18 || Math.abs(y - h * 0.68) < 30) continue;
          dot(view, [x + 4, y + 4], 7, '#000000', 0.28);
          ball(view, [x, y], 6 + noise(i) * 3, i % 4 ? '#2f7a40' : '#4a9a4a');
        }
        for (const [fx, fy] of [[0.3, 0.27], [0.55, 0.27], [0.72, 0.47], [0.4, 0.82]]) house(view, from + fx * mid, fy * h, 20, side < 0 ? '#9c4232' : '#43688f');
        c.restore();
      }
      const fault = Array.from({ length: 25 }, (_, i): P => [mid + (noise(i + 70) - 0.5) * 9, (i / 24) * h]);
      for (let i = 2; i < 23; i += 3) {
        const dir = i % 2 ? 1 : -1;
        stroke(view, jagged([fault[i], [mid + dir * (20 + noise(i) * 26), fault[i][1] + (noise(i + 2) - 0.5) * 40]], 8, i, 4), 'rgba(30,14,8,0.8)', 1.5);
      }
      stroke(view, fault, 'rgba(255,120,40,0.28)', 22);
      stroke(view, fault, '#22100a', 7);
      for (const side of [-1, 1]) vector(view, [mid + side * 62, h * 0.53 - side * 30], [mid + side * 62, h * 0.53 + side * 30], YELLOW);
      tag(view, 'разлом', mid, h * 0.2);
    } else {
      dusk(view, ground, clock);
      mantle(view, ground + crust * 0.6, pace, p.kind === 1 ? 1 : -1);
      if (p.kind === 1) {
        // берега расходятся, между ними растёт молодое дно с хребтом
        const coast = w * 0.14 + shift * w * 0.26;
        const bed = (x: number) => {
          const d = Math.abs(x - mid);
          if (d > coast + 26) return ground - 14;
          if (d > coast) return ground - 14 + ((coast + 26 - d) / 26) * (h * 0.09 + 14);
          return ground + h * 0.09 - h * 0.075 * Math.exp(-((d / (w * 0.07)) ** 2)) + (d < 9 ? h * 0.04 : 0);
        };
        for (const side of [-1, 1]) {
          const line0 = xs(mid + side * 4, side < 0 ? 0 : w, 70).map((x): P => [x, bed(x)]);
          const top = side < 0 ? [...line0].reverse() : line0;
          ocean(view, side < 0 ? top.filter(([x]) => x >= mid - coast - 22) : top.filter(([x]) => x <= mid + coast + 22), ground, clock);
          rockSlab(view, [...top, [side < 0 ? mid - 4 : w, ground + crust], [side < 0 ? 0 : mid + 4, ground + crust]], ['#7a5a3e', '#33231a'], () => 0, ground - 10, crust);
          stroke(view, top.filter(([x]) => Math.abs(x - mid) > coast + 14), '#6f9a46', 4);
          // полосы дна одного возраста по обе стороны от разлома
          for (let i = 0; i < 6; i++) {
            const stripe = xs(mid + side * (5 + (coast * i) / 6), mid + side * (5 + (coast * (i + 0.8)) / 6), 6).map((x): P => [x, bed(x) + 5]);
            stroke(view, stripe, blend('#ff6a1f', '#3a3040', Math.min(1, i / 4)), 6);
          }
          for (let i = 0; i < 7; i++) {
            const x = mid + side * (coast + 34 + noise(i + side * 9) * Math.max(0, mid - coast - 44));
            if (x > 8 && x < w - 8) conifer(view, x, bed(x) + 2, 13 + noise(i + 2) * 13, '#2a5a3a');
          }
          house(view, mid + side * (coast + 44), ground - 13, 17);
          vector(view, [mid + side * 34, ground + crust + 14], [mid + side * 92, ground + crust + 14], YELLOW);
        }
        // магма поднимается в разлом
        const rise = xs(0, 1, 12).map((k): P => [mid + Math.sin(k * 9 + clock) * 3, h - 8 - k * (h - 8 - bed(mid))]);
        stroke(view, rise, 'rgba(255,110,30,0.45)', 24);
        stroke(view, rise, '#ff7a1f', 11);
        stroke(view, rise, '#ffd24a', 4, [9, 8], -clock * 26);
        glow(view, [mid, bed(mid)], 34 + 4 * Math.sin(clock * 5), '#ff7a2f', 0.9);
        for (let i = 0; i < 9; i++) {
          const k = (clock * 0.3 + noise(i)) % 1;
          ring(view, [mid + (noise(i + 4) - 0.5) * 30, bed(mid) - k * (bed(mid) - ground - 6)], 1.5 + k * 2.5, `rgba(220,245,255,${0.8 * (1 - k)})`, 1);
        }
        tag(view, 'хребет', mid, ground - 18);
      } else if (p.kind === 2) {
        // две материковые плиты сминаются в горы
        const high = 16 + shift * h * 0.26;
        const hump = (x: number) => Math.exp(-(((x - mid) / (w * 0.15)) ** 2));
        const peak = (x: number) => ground - high * hump(x) * (0.82 + 0.3 * Math.abs(Math.sin((x - mid) * 0.055)) + 0.12 * noise(Math.floor(x / 14)));
        const fold = (x: number) => -high * 0.55 * hump(x) * (1 + 0.45 * Math.sin((x - mid) * 0.07));
        for (const side of [-1, 1]) {
          const surface = xs(side < 0 ? 0 : mid, side < 0 ? mid : w, 44).map((x): P => [x, peak(x)]);
          const root = xs(side < 0 ? mid : w, side < 0 ? 0 : mid, 20).map((x): P => [x, ground + crust + high * 0.55 * hump(x)]);
          rockSlab(view, [...surface, ...root], side < 0 ? ['#8a6a48', '#38261a'] : ['#7a5c4c', '#2e2022'], fold, ground - high * 0.45, crust + high * 0.7);
          stroke(view, surface.filter(([x]) => hump(x) < 0.3), '#6f9a46', 4);
          for (let i = 0; i < 16; i++) {
            const x = mid + side * (w * 0.1 + noise(i + side * 20 + 40) * w * 0.38);
            conifer(view, x, peak(x) + 3, 11 + noise(i + 5) * 12, hump(x) > 0.25 ? '#25503a' : '#2f6b3c');
          }
          house(view, mid + side * w * 0.38, peak(mid + side * w * 0.38) + 1, 18);
          vector(view, [mid + side * 118, ground + crust + 16], [mid + side * 60, ground + crust + 16], YELLOW);
        }
        if (high > 36) {
          const cap = xs(mid - w * 0.09, mid + w * 0.09, 30).map((x): P => [x, peak(x)]).filter(([, y]) => y < ground - high * 0.66);
          if (cap.length > 2) fill(view, [...cap, ...[...cap].reverse().map(([x, y], i): P => [x, Math.min(ground - high * 0.6, y + 13 + (i % 3) * 5)])], '#eef4ff');
          cloud(view, mid - w * 0.14 + Math.sin(clock * 0.3) * 6, ground - high - 8, 11, '#ffffff', '#b9c9e4');
        }
        stroke(view, jagged([[mid, peak(mid)], [mid + 14, ground], [mid - 4, ground + crust + high * 0.55]], 8, 3, 7), 'rgba(20,8,4,0.8)', 2.5);
        tag(view, 'горы', mid, Math.max(46, ground - high * 1.25 - 16));
      } else {
        // океанская плита уходит под материк
        const trench = mid - w * 0.04;
        const bed = ground + h * 0.085;
        const deep = h * 0.1 + shift * h * 0.24;
        const reach = deep * 1.25 + w * 0.08;
        const floor = xs(0, trench, 40).map((x): P => [x, bed + (x > trench - 40 ? ((x - trench + 40) / 40) ** 2 * 18 : 0)]);
        const sink = (k: number): P => [trench + reach * k, bed + 18 + deep * k ** 1.25];
        const downward = xs(0, 1, 16).map(sink);
        ocean(view, [...floor, [trench + 34, bed + 18]], ground, clock);
        const under = [...downward].reverse().map(([x, y]): P => [x - 18, y + crust * 0.62]);
        rockSlab(view, [...floor, ...downward, ...under, [trench - 30, bed + crust * 0.8], [0, bed + crust * 0.8]], ['#5c4a44', '#2a1c1c'], (x) => Math.max(0, x - trench) * (deep / reach), bed, crust * 0.8);
        stroke(view, [...floor, ...downward], 'rgba(255,170,110,0.5)', 2);
        const vx = Math.min(w - 90, mid + w * 0.22);
        const cone = 34 + shift * h * 0.14;
        const land = ground - 14;
        const top = land - cone;
        const shore: P[] = [[trench + 4, bed + 14], [trench + 24, ground - 2], [trench + 46, land], [w, land]];
        rockSlab(view, [...shore, [w, ground + crust], [trench + reach * 0.45, ground + crust], sink(0.18)], ['#86664a', '#33231a'], () => 0, land, crust + 14);
        stroke(view, shore.slice(2), '#6f9a46', 4);
        fill(view, [[vx - cone * 1.35, land + 1], ...jagged([[vx - cone * 1.35, land], [vx - 9, top], [vx + 9, top]], 5, 9, 6), ...jagged([[vx + 9, top], [vx + cone * 1.35, land + 1]], 5, 19, 8)], gradient(view, 0, top, 0, land, [[0, '#3d2a26'], [1, '#5a4434']]));
        // расплав поднимается от уходящей плиты к вулкану
        const from = sink(0.75);
        const path: P[] = [from, [from[0] + (vx - from[0]) * 0.5 + 8, (from[1] + land) / 2 + 8], [vx, land + 8], [vx, top + 6]];
        stroke(view, smooth(path, 10), 'rgba(255,110,30,0.35)', 12);
        stroke(view, smooth(path, 10), '#ff7a1f', 4, [10, 9], -clock * 18);
        glow(view, [vx, land + crust * 0.55], 26, '#ff6a1f', 0.85);
        glow(view, [vx, top], 24 + 5 * Math.sin(clock * 7), '#ff5a1f', 0.95);
        for (let i = 0; i < 16; i++) {
          const k = (clock * 0.14 + i / 16) % 1;
          puff(view, [vx + k * 40 + Math.sin(i * 5) * 7 * k, top - 8 - k * h * 0.22], 6 + k * 17, '#b8aeb0', '#4e464c', 0.75 * (1 - k));
        }
        for (let i = 0; i < 16; i++) {
          const k = (clock * (0.5 + noise(i) * 0.4) + noise(i + 9)) % 1;
          dot(view, [vx + (noise(i + 3) - 0.5) * 60 * k, top - 4 - (30 + noise(i) * 20) * 4 * k * (1 - k)], 2.2 * (1 - k * 0.5), '#ffd24a');
        }
        for (let i = 0; i < 12; i++) {
          const x = trench + 60 + noise(i + 60) * (w - trench - 66);
          if (Math.abs(x - vx) > cone * 1.35) conifer(view, x, land + 2, 12 + noise(i + 61) * 14, '#2a5a3a');
        }
        house(view, w - 30, land + 1, 18);
        house(view, w - 58, land + 1, 14, '#43688f');
        vector(view, [w * 0.08, bed + crust * 0.4], [w * 0.08 + 56, bed + crust * 0.4], YELLOW);
        vector(view, [w - 24, ground + crust + 16], [w - 80, ground + crust + 16], YELLOW);
        tag(view, 'жёлоб', trench - 4, ground + h * 0.05);
        tag(view, 'вулкан', vx - cone * 1.35 - 4, top + 8);
      }
    }
    panel(view, 10, 10, 190, 26, '#000000', 0.45);
    text(view, `прошло ${ru(passed, 0)} млн лет`, 105, 27, '#fff');
    // подложка, чтобы подпись читалась на яркой мантии
    c.fillStyle = 'rgba(10,6,4,0.55)';
    c.fillRect(0, h - 34, w, 34);
    c.restore();
    caption(view, task && t < 8 ? 'Плиты расходятся' : `${BOUNDARIES[p.kind - 1][0].toUpperCase()}${BOUNDARIES[p.kind - 1].slice(1)}: смещение ${ru(km, 0)} км`);
  },

  judge(p, task) {
    return p.my === task.target
      ? { ok: true, message: `Верно: ${task.target} млн лет.` }
      : { ok: false, message: `За ${p.my} млн лет выходит ${p.v * p.my * 10} км.` };
  },
};

export const VP = 6;
export const VS = 3.5;
/** Насколько секунд поперечная волна отстаёт от продольной на расстоянии d км. */
export const lag = (d: number) => d / VS - d / VP;

export const quake: Scene = {
  alive: true,
  section: 'Земля',
  nav: 'Землетрясение',
  title: 'Как узнают, где тряхнуло',
  subtitle: 'От очага бегут две волны: быстрая продольная P и медленная поперечная S. По разнице их прихода находят расстояние.',
  params: [
    { key: 'd', label: 'Расстояние до очага', unit: 'км', color: YELLOW, min: 50, max: 600, step: 10, value: 300 },
    { key: 'ans', label: 'Твой ответ: расстояние', unit: 'км', color: GREEN, min: 50, max: 600, step: 10, value: 50, taskOnly: true },
  ],
  legend: [['#7cc4ff', 'волна P, 6 км/с'], ['#ff8a7a', 'волна S, 3,5 км/с'], [YELLOW, 'очаг']],

  makeTask() {
    const d = pick([120, 180, 240, 330, 420, 510]);
    return {
      text: `Сейсмограф записал волну S на ${ru(lag(d), 1)} с позже волны P. Как далеко очаг?`,
      fixed: { d },
      hidden: ['d'],
      target: d,
      hint: `\\Delta t=\\dfrac{d}{3{,}5}-\\dfrac{d}{6}\\approx\\dfrac{d}{8{,}4}`,
    };
  },

  formulas(p, task) {
    const law = `\\Delta t=\\dfrac{d}{v_S}-\\dfrac{d}{v_P}`;
    if (task) return [law];
    return [law, `\\Delta t=\\dfrac{${yellow(p.d)}}{3{,}5}-\\dfrac{${yellow(p.d)}}{6}=${n(lag(p.d), 1)}\\,\\text{с}`];
  },

  duration: () => 9,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    const ground = h * 0.34;
    const bottom = h * 0.58;
    const show = !task || t >= 9;
    const focus: P = [w * 0.1, ground + (bottom - ground) * 0.6];
    const station: P = [w * 0.9, ground];
    const d = task && !show ? 0.8 : p.d / 600;
    const reach = station[0] - focus[0];
    // время в записи: 180 секунд записи за 9 секунд показа
    const seconds = t > 0 ? (t / 9) * 180 : 180;
    const radius = (speed: number) => ((t > 0 ? seconds * speed : (clock * 90 + (speed === VS ? 40 : 0)) % 600) / 600) * reach;
    /** Дрожь в точке x: сильнее, когда уже дошла поперечная волна. */
    const shake = (x: number) => {
      const far = Math.abs(x - focus[0]);
      const force = radius(VS) > far && radius(VS) < far + 90 ? 3.5 : radius(VP) > far && radius(VP) < far + 60 ? 1.4 : 0;
      return Math.sin(clock * 38 + x) * force;
    };
    frame(view);
    dusk(view, ground, clock);
    // город на поверхности
    for (let i = 0; i < 22; i++) {
      const x = w * 0.18 + (i / 22) * w * 0.64 + noise(i + 4) * 8;
      const tall = h * (0.035 + noise(i + 8) * 0.085);
      const wide = 10 + noise(i + 2) * 12;
      const dx = shake(x);
      if (i % 5 === 4) {
        conifer(view, x, ground + 2, 14 + noise(i) * 10, '#1f3d2c');
        continue;
      }
      c.fillStyle = i % 2 ? '#1b2440' : '#232e4e';
      c.fillRect(x + dx, ground - tall, wide, tall);
      for (let y = ground - tall + 4; y < ground - 5; y += 7) {
        for (let k = 3; k < wide - 3; k += 6) {
          c.fillStyle = noise(i * 9 + y + k) > 0.45 ? 'rgba(255,217,122,0.85)' : 'rgba(120,140,190,0.3)';
          c.fillRect(x + dx + k, y, 2.5, 3.5);
        }
      }
    }
    // сейсмостанция с антенной
    const jolt = shake(station[0]);
    house(view, station[0] + jolt, ground + 1, 28, '#8a3b2c');
    line(view, station[0] + 9 + jolt, ground - 26, station[0] + 9 + jolt * 2, ground - 46, '#cfd8ff', 1.5);
    dot(view, [station[0] + 9 + jolt * 2, ground - 47], 2.5 + Math.sin(clock * 4), '#ff8a7a');
    tag(view, 'сейсмограф', Math.min(w - 46, station[0] - 6), ground - 62);

    // земля в разрезе
    c.fillStyle = gradient(view, 0, ground, 0, h, [[0, '#4a382a'], [0.3, '#33241c'], [1, '#160f0d']]);
    c.fillRect(0, ground, w, h - ground);
    for (let i = 0; i < 4; i++) stroke(view, jagged([[0, ground + 9 + i * (bottom - ground) * 0.25], [w * 0.5, ground + 16 + i * (bottom - ground) * 0.27], [w, ground + 6 + i * (bottom - ground) * 0.25]], 9, i * 31, 14), i % 2 ? 'rgba(150,108,74,0.4)' : 'rgba(0,0,0,0.4)', 4);
    stroke(view, [[0, ground], [w, ground]], '#5f7a3e', 3);
    // разлом, на котором сидит очаг
    stroke(view, jagged([[focus[0] - 26, bottom], [focus[0], focus[1]], [focus[0] + 34, ground]], 9, 5, 9), '#0c0705', 3.5);
    c.save();
    c.beginPath();
    c.rect(0, ground, w, bottom - ground);
    c.clip();
    for (const [speed, color] of [[VP, '#7cc4ff'], [VS, '#ff8a7a']] as const) {
      const r = radius(speed);
      ring(view, focus, r, tint(color, 0.25), 10);
      ring(view, focus, r, tint(color, 0.95), 2.5);
      ring(view, focus, r - 9, tint(color, 0.4), 4);
      ring(view, focus, r - 17, tint(color, 0.18), 3);
    }
    c.restore();
    glow(view, focus, 30 + 8 * Math.sin(clock * 6), '#ffd97a', 0.95);
    ball(view, focus, 6, '#ffd97a');
    tag(view, 'очаг', focus[0] + 6, focus[1] + 26);

    // бумажная лента самописца
    const top = h * 0.61;
    const tall = h * 0.25;
    c.fillStyle = 'rgba(0,0,0,0.4)';
    c.beginPath();
    c.roundRect(14, top + 4, w - 24, tall, 8);
    c.fill();
    c.fillStyle = gradient(view, 0, top, 0, top + tall, [[0, '#f6eeda'], [1, '#e4d7b8']]);
    c.beginPath();
    c.roundRect(12, top, w - 24, tall, 8);
    c.fill();
    const px = (s: number) => 24 + ((w - 48) * s) / 180;
    for (let y = top + 10; y < top + tall - 18; y += 10) line(view, 16, y, w - 16, y, 'rgba(180,90,60,0.13)');
    for (let s = 0; s <= 180; s += 30) {
      line(view, px(s), top + 6, px(s), top + tall - 16, 'rgba(120,80,40,0.25)');
      text(view, `${s} с`, Math.min(px(s), w - 34), top + tall - 4, '#8a7450');
    }
    const tp = (d * 600) / VP;
    const ts = (d * 600) / VS;
    const middle = top + tall / 2 - 5;
    const points: P[] = [];
    for (let i = 0; i <= 500; i++) {
      const s = (i / 500) * Math.min(seconds, 180);
      let a = (noise(i) - 0.5) * 2;
      if (s >= tp) a += Math.sin(s * 2.1) * 14 * Math.exp(-(s - tp) / 28);
      if (s >= ts) a += Math.sin(s * 1.3) * tall * 0.3 * Math.exp(-(s - ts) / 34);
      points.push([px(s), middle + a]);
    }
    curve(view, points, '#2b2018', 1.3);
    // перо самописца
    dot(view, points[points.length - 1], 3, '#c8402a');
    for (const [at, name, color] of [[tp, 'P', '#2a6fd0'], [ts, 'S', '#c8402a']] as const) {
      if (at > seconds) continue;
      line(view, px(at), top + 6, px(at), top + tall - 16, color, 1.5, [4, 3]);
      text(view, name, px(at) + 8, top + 16, color);
    }
    c.restore();
    caption(view, show ? `S отстаёт от P на ${ru(lag(p.d), 1)} с` : 'Измерь разницу между P и S');
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: ${task.target} км.` }
      : { ok: false, message: p.ans < task.target ? 'Очаг дальше.' : 'Очаг ближе.' };
  },
};

export const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
/** Склонение Солнца (градусы) 21-го числа месяца. */
export const declination = (month: number) => 23.44 * Math.sin((2 * Math.PI * (month - 3)) / 12);
/** Высота Солнца в полдень: не больше 90°, дальше оно уже с другой стороны неба. */
export const noon = (lat: number, month: number) => 90 - Math.abs(lat - declination(month));
/** Длина дня в часах. */
export function daylight(lat: number, month: number) {
  const x = -Math.tan(rad(lat)) * Math.tan(rad(declination(month)));
  return (2 * Math.acos(Math.max(-1, Math.min(1, x))) * 12) / Math.PI;
}

export const seasons: Scene = {
  alive: true,
  section: 'Земля',
  nav: 'Времена года',
  title: 'Почему летом тепло',
  subtitle: 'Дело не в расстоянии до Солнца, а в наклоне земной оси: летом Солнце выше и день длиннее.',
  params: [
    { key: 'month', label: 'Месяц (21-е число)', unit: '', color: YELLOW, min: 1, max: 12, step: 1, value: 6 },
    { key: 'lat', label: 'Северная широта', unit: '°', color: GREEN, min: 0, max: 65, step: 5, value: 55 },
  ],
  legend: [[YELLOW, 'Солнце'], ['#7cc4ff', 'земная ось, наклон 23,4°']],

  makeTask() {
    const [words, target] = pick<[string, number]>([['самый длинный день', 6], ['самый короткий день', 12], ['день весной равен ночи', 3], ['день осенью равен ночи', 9]]);
    return { text: `Широта 55°. Найди месяц, когда ${words}.`, fixed: { lat: 55 }, target, hint: `\\text{смотри, куда наклонено северное полушарие}` };
  },

  formulas(p, task) {
    const law = `\\text{высота Солнца в полдень}=90^\\circ-|\\varphi-\\delta|`;
    if (task) return [law];
    return [law, `\\delta=${n(declination(p.month), 1)}^\\circ,\\quad h=${yellow(n(noon(p.lat, p.month), 1))}^\\circ`, `\\text{день длится }${green(n(daylight(p.lat, p.month), 1))}\\,\\text{ч}`];
  },

  duration: () => 12,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    view.ctx.fillStyle = '#03040c';
    view.ctx.fillRect(0, 0, w, h);
    starfield(view, clock);
    const month = t > 0 && t < 12 ? p.month + t : p.month;
    const centre: P = [w / 2, h * 0.28];
    const rx = w * 0.38;
    const ry = h * 0.15;
    view.ctx.strokeStyle = 'rgba(150,170,230,0.3)';
    view.ctx.lineWidth = 1;
    view.ctx.beginPath();
    view.ctx.ellipse(centre[0], centre[1], rx, ry, 0, 0, Math.PI * 2);
    view.ctx.stroke();
    // июнь слева: ось наклонена к Солнцу
    const at = (m: number): P => {
      const a = Math.PI + (2 * Math.PI * (m - 6)) / 12;
      return [centre[0] + rx * Math.cos(a), centre[1] + ry * Math.sin(a)];
    };
    const spot = at(month);
    const R = Math.min(30, w * 0.06);
    const globe = () => {
      earth(view, spot, R, centre, clock * 0.05);
      const tilt = rad(23.44);
      const [dx, dy] = [Math.sin(tilt) * R * 1.6, -Math.cos(tilt) * R * 1.6];
      line(view, spot[0] - dx, spot[1] - dy, spot[0] + dx, spot[1] + dy, '#7cc4ff', 2);
      text(view, 'N', spot[0] + dx, spot[1] + dy - 6, '#7cc4ff');
    };
    if (spot[1] < centre[1]) globe();
    sun(view, centre, Math.min(22, w * 0.045));
    if (spot[1] >= centre[1]) globe();
    // названия поверх шара: сверху и снизу орбиты — сбоку, по краям — под ним
    for (const m of [3, 6, 9, 12]) {
      const side = m === 3 || m === 9;
      const [x, y] = [at(m)[0] + (side ? R + 30 : 0), at(m)[1] + (side ? 4 : R * 1.6 + 14)];
      if (Math.abs(x - spot[0]) < R + 26 && Math.abs(y - 4 - spot[1]) < R + 6) continue;
      text(view, MONTHS[m - 1], x, y, '#8890a6');
    }
    // пейзаж: что видно с этой широты
    const top = h * 0.53;
    const bottom = h - 34;
    const tall0 = bottom - top;
    const height = noon(p.lat, month);
    const warm = Math.max(0, Math.min(1, (height - 12) / 55));
    const num = ((Math.round(month) - 1) % 12 + 12) % 12 + 1;
    const frost = height < 22;
    const temperate = p.lat >= 30;
    const look = frost || (temperate && (num === 12 || num <= 2)) ? 'bare'
      : temperate && num >= 9 ? 'autumn' : temperate && num <= 5 ? 'spring' : 'summer';
    const c = view.ctx;
    c.save();
    c.beginPath();
    c.roundRect(8, top, w - 16, tall0, 14);
    c.clip();
    c.fillStyle = gradient(view, 0, top, 0, bottom, [[0, blend('#1c2c58', '#2874d0', warm)], [0.7, blend('#8a93b8', '#bfe4ff', warm)], [1, blend('#e0a070', '#e8f4ff', warm)]]);
    c.fillRect(8, top, w - 16, tall0);
    const horizon = bottom - tall0 * 0.36;
    // путь Солнца за день: чем длиннее день, тем шире дуга
    const rise = (horizon - top - 24) * Math.min(1, height / 85);
    const half = (w - 40) * 0.5 * Math.min(1, daylight(p.lat, month) / 18);
    const sunAt: P = [w / 2, horizon - rise];
    const arc = Array.from({ length: 41 }, (_, i): P => [w / 2 + half * (i / 20 - 1), horizon - rise * Math.sin((i / 40) * Math.PI)]);
    stroke(view, arc, 'rgba(255,235,170,0.55)', 1.5, [5, 6]);
    sun(view, sunAt, 12);
    text(view, `${ru(height, 0)}°`, sunAt[0] + 30, sunAt[1] + 4, '#fff');
    for (const [fx, fy, size] of [[0.14, 0.2, 9], [0.83, 0.28, 11]]) cloud(view, ((fx * w + clock * 4) % (w + 80)) - 40, top + fy * tall0, size, '#ffffff', blend('#8894b4', '#c4d8f0', warm));
    // горы, холмы и луг
    const peaks = jagged([[0, horizon], [w * 0.12, horizon - tall0 * 0.26], [w * 0.27, horizon - tall0 * 0.08], [w * 0.68, horizon - tall0 * 0.05], [w * 0.84, horizon - tall0 * 0.3], [w, horizon - tall0 * 0.1]], 8, 4, 8);
    fill(view, [...peaks, [w, horizon], [0, horizon]], blend('#3c4670', '#5a7aa8', warm));
    for (const [x, y] of [[w * 0.12, horizon - tall0 * 0.26], [w * 0.84, horizon - tall0 * 0.3]]) {
      if (frost || height < 40) fill(view, [[x - 17, y + 12], [x, y - 1], [x + 17, y + 12], [x + 7, y + 8], [x, y + 14], [x - 7, y + 8]], '#f2f6ff');
    }
    const GROUND = { bare: frost ? ['#f2f6fc', '#c4d2e8'] : ['#8a7a50', '#5c5034'], autumn: ['#b8963c', '#70561e'], spring: ['#7cc05a', '#3f7a34'], summer: ['#5cac4a', '#2f6a2c'] } as const;
    const [near0, far0] = GROUND[look];
    fill(view, [...smooth([[0, horizon - 8], [w * 0.22, horizon - 18], [w * 0.45, horizon - 4], [w * 0.72, horizon - 16], [w, horizon - 6]], 10), [w, bottom], [0, bottom]], blend(near0, far0, 0.45));
    fill(view, [...smooth([[0, horizon + 8], [w * 0.3, horizon + 2], [w * 0.55, horizon + 16], [w, horizon + 4]], 10), [w, bottom], [0, bottom]], gradient(view, 0, horizon, 0, bottom, [[0, near0], [1, far0]]));
    // пруд: зимой подо льдом
    c.fillStyle = frost ? '#b8d4ee' : '#3f8fd0';
    c.beginPath();
    c.ellipse(w * 0.6, bottom - tall0 * 0.12, w * 0.12, tall0 * 0.055, 0, 0, Math.PI * 2);
    c.fill();
    if (!frost) for (let i = 0; i < 3; i++) line(view, w * 0.55 + i * 16, bottom - tall0 * (0.13 - i * 0.015), w * 0.55 + i * 16 + 14, bottom - tall0 * (0.13 - i * 0.015), 'rgba(235,248,255,0.7)', 1.2);
    for (let i = 0; i < 9; i++) {
      const x = w * (0.34 + noise(i + 200) * 0.2 + (i % 2) * 0.34);
      conifer(view, x, horizon + 2 + noise(i + 210) * 12, 16 + noise(i + 220) * 12, frost ? '#3a5a52' : '#27593a');
    }
    // дом: зимой топится печь
    const hx = w * 0.79;
    const hy = horizon + tall0 * 0.16;
    house(view, hx, hy, 40);
    if (frost) {
      fill(view, [[hx - 27, hy - 24], [hx, hy - 45], [hx + 27, hy - 24], [hx + 17, hy - 24], [hx, hy - 38], [hx - 17, hy - 24]], '#f4f8ff');
      for (let i = 0; i < 6; i++) {
        const k = (clock * 0.16 + i / 6) % 1;
        puff(view, [hx + 12 + k * 26, hy - 40 - k * 40], 4 + k * 10, '#e4e8f0', '#8a90a4', 0.6 * (1 - k));
      }
    }
    // большое дерево меняется по сезону
    const tx = w * 0.22;
    const ty = horizon + tall0 * 0.19;
    const size = tall0 * 0.2;
    stroke(view, [[tx, ty], [tx, ty - size]], '#5a3b26', 8);
    for (const [dx, dy] of [[-0.55, -1.55], [0.55, -1.5], [0, -1.85], [-0.75, -1.05], [0.75, -1.1]]) stroke(view, [[tx, ty - size * 0.8], [tx + dx * size * 0.55, ty + dy * size * 0.8], [tx + dx * size, ty + dy * size]], '#5a3b26', 3);
    if (look !== 'bare') {
      const LEAVES = { autumn: ['#ffb347', '#b8541e'], spring: ['#c4ec96', '#5a9a4a'], summer: ['#7ed060', '#2c6e34'] } as const;
      const [light, dark] = LEAVES[look];
      for (const [dx, dy, r] of [[-0.7, -1.2, 0.62], [0.7, -1.25, 0.6], [-0.35, -1.75, 0.66], [0.35, -1.75, 0.64], [0, -1.3, 0.8]]) puff(view, [tx + dx * size, ty + dy * size], r * size, light, dark);
      if (look === 'spring') for (let i = 0; i < 24; i++) dot(view, [tx + (noise(i) - 0.5) * size * 2.2, ty - size * (0.9 + noise(i + 3) * 1.3)], 2.4, i % 3 ? '#ffffff' : '#ffc0d4');
      if (look === 'summer') for (let i = 0; i < 26; i++) {
        const x = w * noise(i + 300);
        dot(view, [x, bottom - 4 - noise(i + 310) * tall0 * 0.14], 2.2, ['#ffffff', '#ffd97a', '#ff9ac2'][i % 3]);
      }
    } else if (frost) for (const [dx, dy] of [[-0.75, -1.05], [0, -1.85], [0.75, -1.1]]) stroke(view, [[tx + dx * size * 0.45, ty + dy * size * 0.8], [tx + dx * size, ty + dy * size - 2]], '#f4f8ff', 2.5);
    // в воздухе: снег, листья или ничего
    const falling = frost ? 60 : look === 'autumn' ? 18 : 0;
    for (let i = 0; i < falling; i++) {
      const k = (noise(i) + clock * (frost ? 0.08 : 0.11) * (0.6 + noise(i + 5))) % 1;
      if (frost) dot(view, [12 + noise(i + 70) * (w - 24) + Math.sin(clock + i) * 5, top + k * tall0], 1 + noise(i + 2) * 1.4, '#ffffff', 0.95);
      else dot(view, [tx + (noise(i + 70) - 0.4) * size * 3 + Math.sin(clock * 2 + i) * 8, ty - size * 1.6 + k * size * 1.8], 3, i % 2 ? '#e0832f' : '#c8502a');
    }
    c.restore();
    const shown = MONTHS[((Math.round(month) - 1) % 12 + 12) % 12];
    caption(view, task && t < 12 ? `Сейчас: ${shown}` : `${shown}: день ${ru(daylight(p.lat, month), 1)} ч, Солнце на ${ru(height, 0)}°`);
  },

  judge(p, task) {
    return p.month === task.target
      ? { ok: true, message: `Верно: ${MONTHS[task.target - 1]}.` }
      : { ok: false, message: `${MONTHS[p.month - 1]}: день ${ru(daylight(p.lat, p.month), 1)} ч. Ищи дальше.` };
  },
};

export const PHASES = ['испарение', 'конденсация', 'осадки', 'сток'];
/** Где на картинке идёт каждый процесс (доли ширины и высоты). */
const SPOTS: P[] = [[0.17, 0.52], [0.42, 0.14], [0.68, 0.29], [0.57, 0.6]];
/** Поверхность суши и морского дна, доли ширины и высоты. */
const LAND: P[] = [[0, 0.9], [0.14, 0.86], [0.28, 0.76], [0.38, 0.668], [0.45, 0.645], [0.54, 0.6], [0.62, 0.52], [0.69, 0.42], [0.75, 0.31], [0.8, 0.21], [0.85, 0.32], [0.89, 0.37], [0.94, 0.31], [1.02, 0.43]];
/** От снежника на вершине до самого моря. */
const RIVER: P[] = [[0.797, 0.262], [0.775, 0.34], [0.755, 0.43], [0.695, 0.485], [0.665, 0.56], [0.57, 0.605], [0.49, 0.655], [0.425, 0.668], [0.37, 0.682], [0.31, 0.684]];

export const water: Scene = {
  alive: true,
  section: 'Земля',
  nav: 'Круговорот воды',
  title: 'Одна и та же вода по кругу',
  subtitle: 'Солнце испаряет океан, пар остывает в облака, из них идёт дождь или снег, и реки несут воду обратно. Нажми на любое место.',
  params: [
    { key: 'sun', label: 'Сила Солнца', unit: '', color: YELLOW, min: 1, max: 5, step: 1, value: 3 },
    { key: 'air', label: 'Воздух над горами', unit: '°C', color: '#7cc4ff', min: -10, max: 20, step: 5, value: 10 },
    { key: 'ans', label: 'Твой ответ: 1 испарение, 2 конденсация, 3 осадки, 4 сток', unit: '', color: GREEN, min: 1, max: 4, step: 1, value: 1, taskOnly: true },
  ],
  legend: [['#bfe4ff', 'пар'], ['#e8eef8', 'облака и снег'], ['#3f8fd0', 'жидкая вода']],

  makeTask() {
    const target = pick([1, 2, 3, 4]);
    const about = ['жидкая вода превращается в пар', 'пар остывает и превращается в капельки', 'вода падает из облаков', 'вода возвращается в океан по земле'][target - 1];
    return { text: `Нажми на место, где ${about}.`, fixed: {}, target, hint: `\\text{иди по кругу: океан — небо — горы — река}` };
  },

  formulas(p, task) {
    const law = `\\text{сколько испарилось, столько же и выпадет}`;
    if (task) return [law];
    return [law, p.pick ? `\\text{здесь: ${PHASES[p.pick - 1]}}` : `\\text{над горами идёт }${yellow(p.air < 0 ? '\\text{снег}' : '\\text{дождь}')}`];
  },

  duration: () => 6,

  drag: true,
  tap(view, p, x, y, first): Values | null {
    if (first !== false && near([view.w * 0.09, view.h * 0.13], x, y, 40)) return { grab: 1, gy: y, gs: p.sun };
    if (first === false) return p.grab === 1 ? { sun: Math.max(1, Math.min(5, p.gs + Math.round((p.gy - y) / 22))) } : null;
    if (p.grab) p.grab = 0;
    const i = SPOTS.findIndex(([fx, fy]) => near([fx * view.w, fy * view.h], x, y, 46));
    return i < 0 ? null : { pick: i + 1, ans: i + 1 };
  },

  draw(view, p, _t, task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    const at = ([fx, fy]: P): P => [fx * w, fy * h];
    const heat = (p.sun - 1) / 4;
    const sea = h * 0.67;
    const unit = Math.min(w, h);
    frame(view);
    c.fillStyle = gradient(view, 0, 0, 0, sea, [[0, blend('#17264a', '#1f5fae', heat)], [0.6, blend('#4a6a9a', '#6fb0ea', heat)], [1, blend('#c9b7b0', '#ffe2b8', heat)]]);
    c.fillRect(0, 0, w, h);
    const sunAt: P = [w * 0.09, h * 0.13];
    for (let i = 0; i < 7; i++) {
      // лучи, падающие на океан
      const x = w * (0.02 + i * 0.055);
      fill(view, [sunAt, [x, sea], [x + w * 0.018, sea]], `rgba(255,224,150,${0.02 + heat * 0.05})`);
    }
    sun(view, sunAt, unit * (0.035 + p.sun * 0.008));

    // дальние хребты в дымке
    fill(view, jagged([at([0.3, 0.67]), at([0.47, 0.46]), at([0.56, 0.55]), at([0.66, 0.38]), at([0.82, 0.52]), at([0.92, 0.27]), at([1.02, 0.4]), at([1.02, 0.67])], h * 0.03, 3), 'rgba(92,116,160,0.55)');
    fill(view, jagged([at([0.4, 0.67]), at([0.58, 0.5]), at([0.7, 0.58]), at([0.9, 0.44]), at([1.02, 0.55]), at([1.02, 0.67])], h * 0.025, 9), 'rgba(62,92,120,0.7)');

    // океан
    c.fillStyle = gradient(view, 0, sea, 0, h, [[0, '#2f86c4'], [0.4, '#155a93'], [1, '#07233f']]);
    c.fillRect(0, sea, w * 0.46, h - sea);
    for (let row = 0; row < 5; row++) {
      const y = sea + row * row * h * 0.008 + 2;
      const wave: P[] = [];
      for (let x = 0; x <= w * 0.42; x += 6) wave.push([x, y + Math.sin(x * 0.07 - clock * (2 - row * 0.25) + row * 2) * (2.2 - row * 0.3)]);
      stroke(view, wave, `rgba(200,235,255,${0.55 - row * 0.09})`, row ? 1 : 2);
    }
    for (let i = 0; i < 26; i++) {
      // солнечная дорожка на воде
      const y = sea + 4 + noise(i) * h * 0.1;
      const x = w * 0.09 + (noise(i + 5) - 0.5) * (y - sea + 20) * 1.6;
      line(view, x, y, x + 6 + noise(i + 2) * 8, y, `rgba(255,226,150,${(0.1 + heat * 0.5) * (0.5 + 0.5 * Math.sin(clock * 3 + i))})`, 1.5);
    }

    // суша в разрезе
    const top = smooth(LAND.map(at), 8);
    const land: P[] = [...top, [w * 1.02, h], [0, h]];
    fill(view, land, gradient(view, 0, h * 0.2, 0, h, [[0, '#8a8f86'], [0.3, '#5f7a4a'], [0.62, '#3f6a38'], [0.75, '#5a4630'], [1, '#2a1f18']]));
    c.save();
    trace(view, land);
    c.clip();
    // освещённые и теневые склоны
    fill(view, [at([0.8, 0.21]), at([0.88, 0.5]), at([0.84, 0.67]), at([1.02, 0.67]), at([1.02, 0.2])], 'rgba(0,10,20,0.28)');
    fill(view, [at([0.94, 0.31]), at([0.97, 0.55]), at([1.02, 0.6]), at([1.02, 0.4])], 'rgba(0,10,20,0.2)');
    fill(view, [at([0.8, 0.21]), at([0.7, 0.45]), at([0.73, 0.55]), at([0.79, 0.37])], 'rgba(255,240,200,0.12)');
    // почва, водоносный слой и порода
    const layer = (from: number, color: string) => fill(view, [...smooth([at([0, from + 0.14]), at([0.3, from + 0.04]), at([0.55, from]), at([0.8, from + 0.02]), at([1.02, from - 0.01])], 10), [w * 1.02, h], [0, h]], color);
    layer(0.74, '#6b5138');
    layer(0.8, '#35566b');
    layer(0.87, '#3b2d23');
    for (let i = 0; i < 70; i++) dot(view, [w * noise(i + 300), h * (0.77 + noise(i + 400) * 0.22)], 1 + noise(i + 500) * 2, '#000000', 0.22);
    // подземные воды медленно текут к морю
    for (const fy of [0.822, 0.846]) {
      const under = smooth([at([0.92, fy + 0.012]), at([0.7, fy + 0.006]), at([0.55, fy - 0.004]), at([0.34, fy + 0.03]), at([0.2, fy + 0.085])], 10);
      stroke(view, under, 'rgba(150,215,255,0.65)', 1.6, [6, 12], clock * 14);
    }
    c.restore();
    stroke(view, top.filter(([x]) => x > w * 0.38 && x < w * 0.72), '#8fbf5a', 2);
    stroke(view, smooth([at([0.372, 0.677]), at([0.41, 0.655]), at([0.45, 0.645])], 10), '#e8d29a', 5);

    // снежная шапка
    if (p.air < 8) {
      const low = p.air < 0 ? 0.42 : 0.31;
      const ridge = top.filter(([x, y]) => x > w * 0.68 && x < w * 0.9 && y < h * low);
      const first = ridge[0];
      const last = ridge[ridge.length - 1];
      const edge = jagged([last, [w * 0.815, h * (low - 0.01)], [w * 0.785, h * (low - 0.06)], [w * 0.755, h * (low + 0.005)], first], h * 0.035, 21, 5);
      fill(view, [...ridge, ...edge], gradient(view, w * 0.7, 0, w * 0.9, 0, [[0, '#ffffff'], [0.55, '#eef5ff'], [1, '#a9bedb']]));
    }

    // лес
    for (let i = 0; i < 46; i++) {
      const fx = 0.47 + noise(i + 600) * 0.53;
      const surface = top.reduce((best, q) => (Math.abs(q[0] - fx * w) < Math.abs(best[0] - fx * w) ? q : best))[1];
      const y = surface + 10 + noise(i + 700) * Math.max(0, sea - surface - 6);
      const river = RIVER.map(at).some(([x, ry]) => Math.abs(x - fx * w) < w * 0.045 && Math.abs(ry - y) < h * 0.06);
      if (!river && y < h * 0.69 && y > h * 0.4) conifer(view, fx * w, y, unit * (0.028 + noise(i + 800) * 0.022), i % 3 ? '#27593a' : '#356f3c');
    }

    // река расширяется к устью
    const path = smooth(RIVER.map(at), 10);
    const wide = (i: number) => 1.2 + (i / path.length) * unit * 0.018;
    fill(view, [...path.map(([x, y], i): P => [x, y - wide(i)]), ...path.map(([x, y], i): P => [x, y + wide(i)]).reverse()], gradient(view, w * 0.31, 0, w * 0.43, 0, [[0, 'rgba(74,166,220,0)'], [1, '#4aa6dc']]));
    // у устья река растворяется в море, поэтому блики туда не доходят
    stroke(view, path.filter(([x]) => x > w * 0.38), 'rgba(225,246,255,0.85)', 1.6, [5, 14], -clock * (10 + p.sun * 6));

    glow(view, at([0.36, 0.683]), unit * 0.05, '#8fd0ff', 0.6);

    // пар: струйки над океаном
    for (let i = 0; i < 3 + p.sun * 2; i++) {
      const x = w * (0.05 + (i / (3 + p.sun * 2)) * 0.3);
      const wisp: P[] = [];
      for (let k = 0; k <= 16; k++) wisp.push([x + Math.sin(k * 0.7 - clock * 2 + i * 2) * (3 + k * 0.5) + k * k * w * 0.00045, sea - 4 - (k / 16) * h * 0.4]);
      stroke(view, wisp, 'rgba(225,244,255,0.16)', 6);
      stroke(view, wisp, 'rgba(240,250,255,0.5)', 1.4, [7, 13], -clock * (12 + p.sun * 5) - i * 9);
    }

    // облака: белое над морем и тяжёлое над горами
    const drift = Math.sin(clock * 0.3) * 6;
    const size = unit * (0.036 + p.sun * 0.005);
    cloud(view, w * 0.42 + drift, h * 0.17, size, '#ffffff', '#b9c9e4');
    cloud(view, w * 0.7 - drift, h * 0.13, size * 1.15, '#e3e9f4', '#66759a');
    const snow = p.air < 0;
    for (let i = 0; i < p.sun * 16; i++) {
      const k = (clock * (snow ? 0.22 : 0.85) + noise(i + 40)) % 1;
      const x = w * (0.64 + noise(i + 60) * 0.14) - drift + k * w * 0.025;
      const y = h * 0.16 + k * h * 0.22;
      if (snow) dot(view, [x + Math.sin(clock * 3 + i) * 4, y], 1 + noise(i) * 1.5, '#ffffff', 0.95);
      else line(view, x, y, x + 1.5, y + 9, 'rgba(190,230,255,0.85)', 1.4);
    }

    // круговые стрелки
    const arrow = (points: P[]) => {
      const bend = smooth(points.map(at), 14);
      stroke(view, bend, 'rgba(255,255,255,0.55)', 2, [2, 8], -clock * 18);
      const [x, y] = bend[bend.length - 1];
      const [px, py] = bend[bend.length - 5];
      const a = Math.atan2(y - py, x - px);
      fill(view, [[x, y], [x - 10 * Math.cos(a - 0.5), y - 10 * Math.sin(a - 0.5)], [x - 10 * Math.cos(a + 0.5), y - 10 * Math.sin(a + 0.5)]], 'rgba(255,255,255,0.8)');
    };
    arrow([[0.2, 0.43], [0.25, 0.27], [0.33, 0.19]]);
    arrow([[0.5, 0.09], [0.55, 0.065], [0.61, 0.08]]);
    // сток идёт вдоль реки вниз, к морю
    arrow([[0.67, 0.44], [0.6, 0.535], [0.48, 0.595]]);
    arrow([[0.52, 0.72], [0.44, 0.745], [0.33, 0.72]]);

    // кружки, в лаборатории — с названиями
    SPOTS.forEach((spot, i) => {
      const [x, y] = at(spot);
      const chosen = p.pick === i + 1;
      if (chosen) glow(view, [x, y], 40, '#ffd97a', 0.9);
      const pulse = 13 + Math.sin(clock * 3 + i) * 1.5;
      dot(view, [x, y], pulse, '#08121f', 0.72);
      ring(view, [x, y], pulse, chosen ? YELLOW : '#ffffff', 2);
      text(view, String(i + 1), x, y + 4, '#fff');
      if (task || w < 300) return;
      const name = PHASES[i];
      const half = c.measureText(tr(name)).width / 2 + 7;
      c.fillStyle = 'rgba(6,14,28,0.7)';
      c.beginPath();
      c.roundRect(x - half, y + 18, half * 2, 18, 9);
      c.fill();
      text(view, name, x, y + 31, chosen ? YELLOW : '#eaf4ff');
    });
    if (!task && w >= 470) text(view, 'Потяни солнце вверх', w * 0.09 + 30, h * 0.27, 'rgba(255,255,255,0.7)');
    c.restore();
    caption(view, p.pick && !task ? `${p.pick}. ${PHASES[p.pick - 1]}` : 'Нажми на кружок');
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: это ${PHASES[task.target - 1]}.` }
      : { ok: false, message: `Это ${PHASES[p.ans - 1]}. Нужно другое место.` };
  },
};
