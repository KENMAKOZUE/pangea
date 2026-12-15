// Тело человека: иммунитет, дыхание, мышцы, пищеварение и почки.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { ball, glow, tint } from './chem-art.ts';
import { callout, numbered } from './callout.ts';
import { fill, gradient, smooth, stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, snap, split, stage } from './kit.ts';
import { panel } from './themes.ts';
import { noise } from './sky.ts';

// ——— Иммунитет ———

export const DAYS = 21;
/** Ход болезни: вирус растёт сам и гибнет от антител. memory — организм уже знаком с вирусом. */
export function illness(memory: boolean) {
  const step = 0.05;
  const virus: number[] = [];
  const antibody: number[] = [];
  let v = 1;
  let a = memory ? 2 : 0;
  for (let day = 0; day <= DAYS + 1e-9; day += step) {
    virus.push(v);
    antibody.push(a);
    const started = day >= (memory ? 2 : 4);
    const make = started ? (memory ? 1.3 : 0.7) * (a + 1) * (1 - a / (memory ? 1000 : 120)) : 0;
    const grow = v * (0.7 - 0.04 * a);
    v = clamp(v + grow * step, 0, 1000);
    if (v < 0.5) v = 0;
    a = Math.max(0, a + (make - (day > 14 ? 0.05 * a : 0)) * step);
  }
  const at = (list: number[], day: number) => list[clamp(Math.round(day / step), 0, list.length - 1)];
  const peak = virus.indexOf(Math.max(...virus)) * step;
  return { virus: (day: number) => at(virus, day), antibody: (day: number) => at(antibody, day), peak };
}

function antibodyShape(view: View, [x, y]: P, size: number, angle: number, color: string) {
  const to = (dx: number, dy: number): P => [x + (dx * Math.cos(angle) - dy * Math.sin(angle)) * size, y + (dx * Math.sin(angle) + dy * Math.cos(angle)) * size];
  stroke(view, [to(0, 1), to(0, 0), to(-0.8, -0.8)], color, 2.4);
  stroke(view, [to(0, 0), to(0.8, -0.8)], color, 2.4);
}

function virusShape(view: View, at: P, r: number) {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    const tip: P = [at[0] + Math.cos(a) * r * 1.6, at[1] + Math.sin(a) * r * 1.6];
    line(view, ...at, ...tip, '#ff8a7a', 1.5);
    dot(view, tip, r * 0.22, '#ffb3a8');
  }
  ball(view, at, r, '#e0493c');
}

export const immunity: Scene = {
  drag: true,
  alive: true,
  tap(view, p, x): Values {
    return { ...p, day: snap(((x - 26) / (view.w - 52)) * DAYS, 0, DAYS, 0.5) };
  },
  section: 'Человек',
  nav: 'Иммунитет',
  title: 'Почему второй раз болеют легче',
  subtitle: 'В первый раз организм неделю подбирает антитела. Потом клетки памяти хранят образец и отвечают за пару дней. На этом держатся прививки.',
  params: [
    { key: 'memory', label: 'Встреча: 1 первая, 2 после прививки или болезни', unit: '', color: PURPLE, min: 1, max: 2, step: 1, value: 1 },
    { key: 'day', label: 'День', unit: '', color: YELLOW, min: 0, max: DAYS, step: 0.5, value: 7 },
  ],
  legend: [[RED, 'вирус'], [BLUE, 'антитела'], [YELLOW, 'клетка, делающая антитела']],

  makeTask() {
    const memory = pick([1, 2]);
    const target = Math.round(illness(memory === 2).peak * 2) / 2;
    return {
      text: memory === 1 ? 'Первая встреча с вирусом. Найди по графику день, когда вируса больше всего.' : 'Организм уже знаком с вирусом. Найди по графику день, когда вируса больше всего.',
      fixed: { memory },
      target,
      hint: `\\text{найди вершину красной кривой}`,
    };
  },

  formulas(p, task) {
    if (task) return [`\\text{антитела метят вирус, клетки памяти помнят его}`];
    return [p.memory === 2 ? `\\text{ответ с памятью: быстрее и сильнее}` : `\\text{первый ответ: антитела появляются не сразу}`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    stage(view, '#1e0d1c', '#0b060d', '#ff9ac2');
    const course = illness(p.memory === 2);
    const day = t > 0 ? (t / 8) * DAYS : p.day;
    const scene = { x: 10, y: 28, w: w - 20, h: h * 0.5 - 30 };
    panel(view, scene.x, scene.y, scene.w, scene.h, '#ff9ac2', 0.07);
    const spot = (i: number, speed: number): P => [
      scene.x + 14 + ((noise(i) + Math.sin(day * speed + i) * 0.04 + 1) % 1) * (scene.w - 28),
      scene.y + 14 + ((noise(i + 70) + Math.cos(day * speed * 1.3 + i * 2) * 0.05 + 1) % 1) * (scene.h - 28),
    ];
    // клетки тела
    for (let i = 0; i < 7; i++) {
      const q = spot(i + 300, 0.15);
      glow(view, q, 26, '#ff9ac2', 0.18);
      dot(view, q, 17, '#ff9ac2', 0.1);
      ring(view, q, 17, 'rgba(255,154,194,0.55)', 2);
      ball(view, q, 7, '#c0608e');
    }
    const viruses = Math.ceil(Math.min(60, Math.sqrt(course.virus(day)) * 3));
    const antibodies = Math.round(Math.min(70, Math.sqrt(course.antibody(day)) * 4));
    for (let i = 0; i < viruses; i++) virusShape(view, spot(i + 11, 0.7), 5);
    for (let i = 0; i < antibodies; i++) {
      // часть антител уже села на вирусы
      const q = i < viruses && i % 2 === 0 ? spot(i + 11, 0.7) : spot(i + 120, 0.9);
      antibodyShape(view, [q[0] + 8, q[1] + 6], 7, noise(i) * TAU, '#7cc4ff');
    }
    // макрофаг: крупная клетка с «ложноножками» ловит вирусы, Т-клетка помогает
    if (day >= 1 || p.memory === 2) {
      const mac: P = [scene.x + scene.w * 0.2, scene.y + scene.h * 0.5 + Math.sin(clock * 0.8) * 5];
      const mr = Math.min(scene.h * 0.2, 30);
      const body = Array.from({ length: 14 }, (_, i): P => {
        const a = (i / 14) * TAU;
        const r = mr * (1 + 0.22 * Math.sin(a * 3 + clock * 1.6) * (i % 2 ? 1 : 0.4));
        return [mac[0] + Math.cos(a) * r, mac[1] + Math.sin(a) * r];
      });
      body.push(body[0]);
      glow(view, mac, mr * 2, '#7be0a0', 0.12);
      fill(view, smooth(body), gradient(view, mac[0] - mr, mac[1] - mr, mac[0] + mr, mac[1] + mr, [[0, '#9be8b8'], [1, '#2f8a58']]));
      stroke(view, smooth(body), 'rgba(200,255,220,0.55)', 1.5);
      ball(view, [mac[0] - mr * 0.15, mac[1] + mr * 0.1], mr * 0.34, '#1f5a3a');
      for (let i = 0; i < 3; i++) dot(view, [mac[0] + Math.cos(i * 2.1 + 1) * mr * 0.5, mac[1] + Math.sin(i * 2.1 + 1) * mr * 0.5], 3, '#e0493c', 0.8);
      text(view, 'макрофаг', mac[0], mac[1] + mr + 14, '#9be8b8');
      const tc: P = [scene.x + scene.w * 0.52, scene.y + scene.h * 0.3 + Math.cos(clock * 0.7) * 4];
      glow(view, tc, 20, '#ffd97a', 0.2);
      ball(view, tc, 11, '#e8c45a');
      ball(view, [tc[0] - 2, tc[1] + 1], 6, '#8a6a1c');
      for (let i = 0; i < 6; i++) dot(view, [tc[0] + Math.cos(i * 1.05) * 11, tc[1] + Math.sin(i * 1.05) * 11], 1.6, '#fff0b0');
      text(view, 'Т-клетка', tc[0], tc[1] + 25, '#e8c45a');
    }
    // сосуд с красными клетками крови пересекает поле зрения
    const vesselY = scene.y + scene.h - 14;
    line(view, scene.x + 6, vesselY, scene.x + scene.w - 6, vesselY, 'rgba(224,73,60,0.25)', 6);
    for (let i = 0; i < 9; i++) dot(view, [scene.x + 10 + (((i / 9 + day * 0.03) % 1) * (scene.w - 20)), vesselY], 3, '#e0493c', 0.9);
    if (p.memory === 2 || day >= 4) {
      const cell: P = [scene.x + scene.w - 40, scene.y + scene.h - 36];
      glow(view, cell, 40, '#ffd97a', 0.4);
      ball(view, cell, 22, '#d8a53c');
      dot(view, [cell[0] - 5, cell[1] + 3], 9, '#8a5a18');
    }
    const top = Math.max(200, course.virus(course.peak), course.antibody(14)) * 1.05;
    // корень растягивает малые значения, иначе второй случай не виден
    const box = { x: 12, y: h * 0.5 + 6, w: w - 24, h: h * 0.5 - 40 };
    const at = plot(view, box, [
      { color: RED, value: (d) => Math.sqrt(course.virus(d)), width: 2.5 },
      { color: BLUE, value: (d) => Math.sqrt(course.antibody(d)), width: 2.5 },
    ], { xmax: DAYS, ymax: Math.sqrt(top), x: 'дни', y: 'вирус и антитела' });
    line(view, ...at(day, 0), ...at(day, Math.sqrt(top)), tint('#ffd97a', 0.8), 1.2, [4, 4]);
    mark(view, at(day, Math.sqrt(course.virus(day))), RED);
    mark(view, at(day, Math.sqrt(course.antibody(day))), BLUE);
    hint(view, 'Тяни вбок: перематывай дни болезни');
    const state = course.virus(day) < 0.5 ? 'вируса не осталось' : day < course.peak ? 'вирус размножается' : 'антитела побеждают';
    finish(view, task ? `День ${ru(day)}` : `День ${ru(day)}: ${state}`);
  },

  judge(p, task) {
    return judged(Math.abs(p.day - task.target) <= 0.5, `Верно: пик примерно на день ${ru(task.target)}.`, p.day > task.target ? 'Пик был раньше.' : 'Пик будет позже.');
  },
};

// ——— Дыхание ———

export const DEAD = 0.15; // объём дыхательных путей, где газы не обмениваются, л
/** Воздух, дошедший до альвеол, л/мин. */
export const alveolar = (rate: number, depth: number) => Math.max(0, depth - DEAD) * rate;

export const breathing: Scene = {
  drag: true,
  alive: true,
  tap(view, p, _x, y, first): Values {
    if (first !== false) return { ...p, gy: y, gd: p.depth };
    return { ...p, depth: snap(p.gd + (y - p.gy) / 120, 0.2, 2.5, 0.1) };
  },
  section: 'Человек',
  nav: 'Дыхание',
  title: 'Как воздух попадает в кровь',
  subtitle: 'Диафрагма опускается, лёгкие растягиваются и втягивают воздух. В пузырьках-альвеолах кислород уходит в кровь, а углекислый газ — обратно.',
  params: [
    { key: 'rate', label: 'Вдохов в минуту', unit: '', color: YELLOW, min: 6, max: 30, step: 1, value: 14 },
    { key: 'depth', label: 'Объём вдоха', unit: 'л', color: BLUE, min: 0.2, max: 2.5, step: 0.1, value: 0.5 },
  ],
  legend: [[BLUE, 'кислород'], [PURPLE, 'углекислый газ'], [RED, 'кровь']],

  makeTask() {
    const [depth, rate] = pick([[0.5, 12], [0.5, 20], [0.4, 16], [0.65, 10], [1.15, 8], [0.35, 30], [0.9, 12]]);
    const flow = alveolar(rate, depth);
    return {
      text: `Объём вдоха ${ru(depth)} л; в дыхательных путях остаётся 0,15 л на каждый вдох. Сколько раз в минуту дышать, чтобы до альвеол доходило ${ru(flow, 2)} л/мин?`,
      fixed: { depth },
      target: rate,
      hint: `V_{\\text{альв}}=(V_{\\text{вдох}}-0{,}15)\\cdot f`,
    };
  },

  formulas(p, task) {
    const law = `V_{\\text{альв}}=(V_{\\text{вдох}}-V_{\\text{мёртв}})\\cdot f`;
    if (task) return [law];
    return [law, `(${blue(n(p.depth, 1))}-0{,}15)\\cdot ${yellow(p.rate)}=${green(n(alveolar(p.rate, p.depth), 2))}\\,\\text{л/мин}`];
  },

  duration: () => 8,

  draw(view, p, _t, task, clock = 0) {
    const [chest, zoom] = split(view, 0.56);
    stage(view, '#14182e', '#090a14', '#8fd0ff');
    const period = 60 / p.rate;
    const phase = (clock % period) / period;
    const fillUp = (1 - Math.cos(phase * TAU)) / 2;
    const inhale = phase < 0.5;
    const s = Math.min(chest.w, chest.h * 1.05);
    const cx = chest.x + chest.w / 2;
    const top = chest.y + chest.h * 0.06;
    const swell = 1 + fillUp * 0.14 * Math.min(1.4, p.depth);
    const base = top + s * (0.62 + fillUp * 0.07 * Math.min(1.4, p.depth));
    // рёбра
    for (let i = 0; i < 6; i++) {
      for (const d of [-1, 1]) stroke(view, smooth([[cx + d * 8, top + s * (0.18 + i * 0.075)], [cx + d * s * 0.34 * swell, top + s * (0.2 + i * 0.08)], [cx + d * s * 0.4 * swell, top + s * (0.29 + i * 0.08)]]), 'rgba(230,220,200,0.22)', 5);
    }
    for (const d of [-1, 1]) {
      const at = (x: number, y: number): P => [cx + d * x * s * swell, top + s * y * (0.95 + fillUp * 0.08)];
      const shape = smooth([at(0.04, 0.2), at(0.16, 0.13), at(0.28, 0.27), at(0.34, 0.54), at(0.2, 0.6), at(0.06, 0.52), at(0.04, 0.2)]);
      fill(view, shape, gradient(view, cx, top, cx + d * s * 0.35, base, [[0, '#ffb0bc'], [1, '#a84a66']]));
      // бронхи
      const branch = (from: P, angle: number, length: number, depthLeft: number) => {
        const to: P = [from[0] + Math.sin(angle) * length * d, from[1] + Math.cos(angle) * length];
        line(view, ...from, ...to, 'rgba(255,235,240,0.75)', depthLeft);
        if (depthLeft > 1) for (const turn of [-0.55, 0.55]) branch(to, angle + turn, length * 0.72, depthLeft - 1);
      };
      branch([cx + d * s * 0.035, top + s * 0.25], 0.9, s * 0.1 * swell, 4);
    }
    // сердце между лёгкими бьётся своим ритмом
    const beat = 1 + 0.08 * Math.max(0, Math.sin(clock * 7.5));
    const hr = s * 0.072 * beat;
    const hc: P = [cx - s * 0.03, top + s * 0.43];
    const c = view.ctx;
    glow(view, hc, s * 0.1, '#ff4a5a', 0.16);
    c.beginPath();
    c.moveTo(hc[0], hc[1] + hr * 1.5);
    c.bezierCurveTo(hc[0] - hr * 2.1, hc[1] + hr * 0.2, hc[0] - hr * 1.5, hc[1] - hr * 1.5, hc[0], hc[1] - hr * 0.5);
    c.bezierCurveTo(hc[0] + hr * 1.5, hc[1] - hr * 1.5, hc[0] + hr * 2.1, hc[1] + hr * 0.2, hc[0], hc[1] + hr * 1.5);
    c.fillStyle = '#c42f46';
    c.fill();
    c.strokeStyle = 'rgba(255,180,190,0.6)';
    c.lineWidth = 1.2;
    c.stroke();
    if (chest.w > 200) text(view, 'трахея', cx + 14, top + 8, '#dfe6f4', 'left');
    stroke(view, [[cx, top], [cx, top + s * 0.22], [cx - s * 0.04, top + s * 0.27]], '#e8dce4', 9);
    stroke(view, [[cx, top + s * 0.22], [cx + s * 0.04, top + s * 0.27]], '#e8dce4', 9);
    // диафрагма
    const arch = s * 0.11 * (1 - fillUp * 0.75);
    const dome = smooth([[cx - s * 0.42, base + 14], [cx - s * 0.2, base - arch], [cx, base - arch * 0.55], [cx + s * 0.2, base - arch], [cx + s * 0.42, base + 14]]);
    stroke(view, dome, '#d0584c', 8);
    text(view, 'диафрагма', cx, base + 28, '#e8a59a');
    for (let i = 0; i < 5; i++) {
      const k = (clock * 0.9 + i / 5) % 1;
      const y = inhale ? top - 16 + k * s * 0.24 : top - 16 + (1 - k) * s * 0.24;
      dot(view, [cx + Math.sin(i * 9) * 3, y], 2.6, inhale ? BLUE : PURPLE);
    }
    // гроздь альвеол крупно: каждая оплетена капилляром
    panel(view, zoom.x, zoom.y, zoom.w, zoom.h, '#8fd0ff', 0.06);
    const mid: P = [zoom.x + zoom.w / 2, zoom.y + zoom.h * 0.4];
    const r = Math.min(zoom.w, zoom.h) * 0.13 * (0.92 + fillUp * 0.1);
    const sacs: P[] = [[mid[0] - r * 1.9, mid[1] + r * 0.7], [mid[0] + r * 1.9, mid[1] + r * 0.7], [mid[0], mid[1] + r * 2.2]];
    const fork: P = [mid[0], mid[1] - r * 0.6];
    stroke(view, [[mid[0], zoom.y + 32], fork], 'rgba(255,235,240,0.55)', 12);
    for (const q of sacs) stroke(view, [fork, [(fork[0] + q[0]) / 2, (fork[1] + q[1]) / 2 - r * 0.2], q], 'rgba(255,235,240,0.4)', 7);
    sacs.forEach((q, j) => {
      const vessel: P[] = Array.from({ length: 36 }, (_, i) => {
        const a = 0.4 + j * 1.3 + (i / 35) * Math.PI * 1.7;
        return [q[0] + Math.cos(a) * (r + 6), q[1] + Math.sin(a) * (r + 6)];
      });
      for (let i = 0; i + 1 < vessel.length; i++) stroke(view, [vessel[i], vessel[i + 1]], `rgb(${Math.round(120 + i * 3.8)},${Math.round(60 - i * 0.3)},${Math.round(130 - i * 2)})`, 7);
      ball(view, q, r, '#7a5a78');
      glow(view, q, r * 0.9, fillUp > 0.5 ? '#7cc4ff' : '#c9a7ff', 0.12 + fillUp * 0.2);
      ring(view, q, r, '#ffd0d8', 2);
      for (let i = 0; i < 4; i++) {
        const k = (clock * 0.45 + i / 4 + j * 0.2) % 1;
        const a = noise(i + j * 5) * Math.PI * 1.8;
        const inside: P = [q[0] + Math.cos(a) * r * 0.35, q[1] + Math.sin(a) * r * 0.35];
        const outside: P = [q[0] + Math.cos(a) * (r + 6), q[1] + Math.sin(a) * (r + 6)];
        const [from, to] = i % 2 ? [outside, inside] : [inside, outside];
        glow(view, [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k], 6, i % 2 ? '#c9a7ff' : '#7cc4ff', 0.95);
      }
      for (let i = 0; i < 4; i++) dot(view, vessel[Math.floor(((clock * 0.16 + i / 4) % 1) * 35)], 3.4, '#ff6a5a');
    });
    text(view, 'альвеола', mid[0], zoom.y + 20, '#dfe6f4');
    text(view, 'кровь', mid[0], mid[1] + r * 3.5 + 14, '#ff9a8a');
    hint(view, 'Тяни вниз: вдох становится глубже');
    finish(view, `${inhale ? 'Вдох' : 'Выдох'}${task ? '' : `. До альвеол доходит ${ru(alveolar(p.rate, p.depth))} л в минуту`}`);
  },

  judge(p, task) {
    return judged(p.rate === task.target, `Верно: ${task.target} вдохов в минуту.`, p.rate > task.target ? 'Воздуха получается больше нужного.' : 'Воздуха получается меньше нужного.');
  },
};

// ——— Мышцы ———

export const THIN = 1; // длина тонкой нити, мкм
export const THICK = 1.6; // длина толстой нити, мкм
/** Полосы саркомера длиной L мкм. */
export const bands = (L: number) => ({ dark: THICK, light: L - THICK, middle: Math.max(0, L - 2 * THIN) });

/** Конечность: сужающаяся «капсула» между точками a и b с полупрозрачной заливкой. */
function limb(view: View, a: P, b: P, w0: number, w1: number, paint: string) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ux = (b[0] - a[0]) / d;
  const uy = (b[1] - a[1]) / d;
  const [nx, ny] = [-uy, ux];
  const at = (k: number, side: number, bulge = 1): P => {
    const w = (w0 + (w1 - w0) * k) * bulge;
    return [a[0] + (b[0] - a[0]) * k + nx * w * side, a[1] + (b[1] - a[1]) * k + ny * w * side];
  };
  const shape = smooth([at(0, 1), at(0.5, 1, 1.1), at(1, 1), [b[0] + ux * w1 * 1.1, b[1] + uy * w1 * 1.1], at(1, -1), at(0.5, -1, 1.1), at(0, -1), [a[0] - ux * w0 * 1.1, a[1] - uy * w0 * 1.1], at(0, 1)]);
  fill(view, shape, paint);
  stroke(view, shape, 'rgba(217,165,140,0.35)', 1.2);
}

/** Три вида мышечной ткани: скелетная, сердечная и гладкая. */
function tissue(view: View, x: number, y: number, w: number, h: number, kind: number, clock: number, L: number) {
  const c = view.ctx;
  const colors = ['#ff8a7a', '#ff5a6e', '#c58bff'];
  panel(view, x, y, w, h, colors[kind], 0.08);
  text(view, ['скелетная ткань', 'сердечная ткань', 'гладкая ткань'][kind], x + 8, y + 13, '#ffd8d0', 'left');
  const top = y + 20;
  const span = Math.max(14, y + h - 5 - top);
  const left = x + 8;
  const width = w - 16;
  if (kind === 0) {
    // длинные волокна с поперечной исчерченностью и ядрами у края
    const period = 3.5 + (L - 2) * 5;
    for (let r = 0; r < 2; r++) {
      const fy = top + span * 0.52 * r;
      const fh = span * 0.4;
      fill(view, [[left, fy], [left + width, fy], [left + width, fy + fh], [left, fy + fh]], gradient(view, 0, fy, 0, fy + fh, [[0, '#9c332f'], [0.5, '#e8685c'], [1, '#a53a34']]));
      for (let i = 0, px = left + 2; px < left + width - 1; px += period, i++) line(view, px, fy, px, fy + fh, i % 2 ? 'rgba(60,10,14,0.45)' : 'rgba(255,215,205,0.28)', 1);
    }
  } else if (kind === 1) {
    // ветвящиеся клетки со вставочными дисками, по ним бежит волна возбуждения
    const nets: P[][] = [[[0, 0.22], [0.35, 0.18], [0.7, 0.28], [1, 0.2]], [[0, 0.78], [0.3, 0.8], [0.6, 0.65], [1, 0.78]], [[0.35, 0.18], [0.46, 0.5], [0.3, 0.8]], [[0.7, 0.28], [0.62, 0.48], [0.6, 0.65]]];
    const pulse = (Math.sin(clock * 5) + 1) / 2;
    const place = ([u, v]: P): P => [left + u * width, top + v * span];
    for (const path of nets) {
      const pts = path.map(place);
      stroke(view, pts, '#8e2a40', span * (0.2 + pulse * 0.03));
      stroke(view, pts, '#d9526a', span * (0.15 + pulse * 0.03));
      stroke(view, pts, 'rgba(255,170,185,0.45)', span * 0.05);
    }
    for (const [u, v] of [[0.2, 0.2], [0.5, 0.22], [0.85, 0.23], [0.15, 0.79], [0.45, 0.76], [0.82, 0.76]] as P[]) {
      const [px, py] = place([u, v]);
      line(view, px, py - span * 0.12, px, py + span * 0.12, 'rgba(40,5,15,0.85)', 2);
    }
    const k = (clock * 0.45) % 1;
    glow(view, place([k, 0.2 + Math.sin(k * 6) * 0.04]), 8, '#ffe0e6', 0.8);
  } else {
    // веретенообразные клетки с одним ядром: по стенке бежит волна сжатия
    for (let r = 0; r < 3; r++) {
      const cy = top + span * (0.18 + 0.32 * r);
      for (let px = left + 17 + (r % 2) * 14; px < left + width - 17; px += 30) {
        const squeeze = 1 + 0.5 * Math.sin(clock * 2.2 - px * 0.05);
        const wd = Math.min(7, span * 0.11) * squeeze;
        const cell = smooth([[px - 17, cy], [px, cy - wd], [px + 17, cy], [px, cy + wd], [px - 17, cy]], 6);
        fill(view, cell, gradient(view, 0, cy - wd, 0, cy + wd, [[0, '#8a5fc0'], [0.5, '#c9a0f2'], [1, '#7b52ad']]));
        dot(view, [px, cy], 2.4, '#3b1a52');
      }
    }
  }
}


export const muscle: Scene = {
  drag: true,
  alive: true,
  tap(view, p, _x, y, first): Values {
    if (first !== false) return { ...p, gy: y, gl: p.L };
    return { ...p, L: snap(p.gl + (y - p.gy) / 160, 2, 2.6, 0.05) };
  },
  section: 'Человек',
  nav: 'Мышцы',
  title: 'Как сокращается мышца',
  subtitle: 'Нити внутри мышцы не укорачиваются, а въезжают друг в друга: головки миозина цепляются за актин и подтягивают его.',
  params: [{ key: 'L', label: 'Длина саркомера', unit: 'мкм', color: GREEN, min: 2, max: 2.6, step: 0.05, value: 2.5 }],
  legend: [[BLUE, 'актин'], [RED, 'миозин'], [YELLOW, 'границы саркомера']],

  makeTask() {
    const L = pick([2.1, 2.2, 2.3, 2.4, 2.5]);
    return {
      text: `Светлая полоса сейчас ${ru(bands(L).light)} мкм, толстые нити 1,6 мкм. Установи нужную длину саркомера.`,
      fixed: {},
      target: L,
      hint: `L=I+A`,
    };
  },

  formulas(p, task) {
    const law = `L=A+I,\\ A=1{,}6\\,\\text{мкм}`;
    if (task) return [law];
    const b = bands(p.L);
    return [law, `I=${green(n(p.L, 2))}-1{,}6=${blue(n(b.light, 2))}\\,\\text{мкм}`];
  },

  duration: () => 6,

  draw(view, p, t, task, clock = 0) {
    const top = 28;
    const tall = view.h - top - 40;
    const stripH = view.h < 360 ? 0 : Math.min(76, tall * 0.2);
    const mainH = tall - (stripH ? stripH + 6 : 0);
    const narrow = view.w < 600;
    const sw = view.w - 36;
    const arm = narrow ? { x: 8, y: top, w: view.w - 16, h: mainH * 0.46 } : { x: 12, y: top, w: sw * 0.42, h: mainH };
    const cell = narrow ? { x: 8, y: top + mainH * 0.46 + 4, w: view.w - 16, h: mainH * 0.54 - 4 } : { x: 24 + sw * 0.42, y: top, w: sw * 0.58, h: mainH };
    stage(view, '#241018', '#0d070b', '#ff8a7a');
    const L = t > 0 ? p.L - (p.L - 2) * (1 - Math.cos((t / 6) * TAU)) / 2 : p.L;
    const bent = (2.6 - L) / 0.6;
    const s = Math.min(arm.w * 1.45, arm.h * 0.95);
    const shoulder: P = [arm.x + arm.w * 0.3, arm.y + arm.h * 0.13];
    const elbow: P = [shoulder[0] + s * 0.05, shoulder[1] + s * 0.5];
    const angle = -1.15 + bent * 2.2; // от опущенной руки к согнутой
    const reach = s * 0.42;
    const hand: P = [elbow[0] + Math.cos(angle) * reach, elbow[1] - Math.sin(angle) * reach];
    // бок туловища
    fill(view, smooth([[arm.x, shoulder[1] - s * 0.08], [shoulder[0] - s * 0.1, shoulder[1] - s * 0.05], [shoulder[0] - s * 0.1, shoulder[1] + s * 0.3], [shoulder[0] - s * 0.16, arm.y + arm.h], [arm.x, arm.y + arm.h], [arm.x, shoulder[1] - s * 0.08]]), 'rgba(217,165,140,0.14)');
    // осевая линия руки: плечо → локоть → запястье, сглажена; по ней строятся кожа, кости и мышцы
    const axis = smooth([shoulder, [(shoulder[0] + elbow[0]) / 2, (shoulder[1] + elbow[1]) / 2], elbow, [(elbow[0] + hand[0]) / 2, (elbow[1] + hand[1]) / 2], hand], 12);
    const cum = [0];
    for (let i = 1; i < axis.length; i++) cum.push(cum[i - 1] + Math.hypot(axis[i][0] - axis[i - 1][0], axis[i][1] - axis[i - 1][1]));
    const qs = cum.map((d) => d / cum[cum.length - 1]);
    const norms = axis.map((_, i): P => {
      const a = axis[Math.max(0, i - 1)];
      const b = axis[Math.min(axis.length - 1, i + 1)];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    });
    // полуширина руки: дельта, плечо, локоть, утолщение предплечья, тонкое запястье
    const half = (q: number) => s * (q < 0.5 ? 0.074 - 0.014 * (q / 0.5) + 0.02 * Math.max(0, 1 - q / 0.16) : 0.06 - 0.028 * ((q - 0.5) / 0.5) ** 1.4 + 0.008 * Math.exp(-(((q - 0.58) / 0.06) ** 2)));
    const envelope = (q: number, from: number, to: number) => (q <= from || q >= to ? 0 : Math.sin(((q - from) / (to - from)) * Math.PI) ** 0.8);
    const bump = s * (0.016 + bent * 0.04); // толщина двуглавой растёт при сгибании
    const tris = s * (0.012 + (1 - bent) * 0.03);
    // фронт — сторона, куда сгибается рука: она с обратным знаком нормали
    const edge = (side: number, from: number, to: number, off: (q: number) => number): P[] => {
      // точки берутся через равные доли длины оси, а концы лежат ровно на from и to: контур не «щёлкает» при сгибании
      const out: P[] = [];
      const n = Math.max(6, Math.round((to - from) * 60));
      for (let k = 0; k <= n; k++) {
        const q = from + ((to - from) * k) / n;
        let j = 1;
        while (j < qs.length - 1 && qs[j] < q) j++;
        const f = clamp((q - qs[j - 1]) / ((qs[j] - qs[j - 1]) || 1), 0, 1);
        const nx = norms[j - 1][0] + (norms[j][0] - norms[j - 1][0]) * f;
        const ny = norms[j - 1][1] + (norms[j][1] - norms[j - 1][1]) * f;
        const d = Math.hypot(nx, ny) || 1;
        const px = axis[j - 1][0] + (axis[j][0] - axis[j - 1][0]) * f;
        const py = axis[j - 1][1] + (axis[j][1] - axis[j - 1][1]) * f;
        const o = off(q) * side;
        out.push([px + (nx / d) * o, py + (ny / d) * o]);
      }
      return out;
    };
    const frontSkin = (q: number) => half(q) + 0.5 * bump * envelope(q, 0.06, 0.5);
    const backSkin = (q: number) => half(q) + 0.5 * tris * envelope(q, 0.06, 0.5);
    const skin = smooth([...edge(1, 0, 1, backSkin), ...edge(-1, 0, 1, frontSkin).reverse()], 2);
    fill(view, skin, gradient(view, shoulder[0] - s * 0.1, 0, shoulder[0] + s * 0.25, 0, [[0, 'rgba(176,122,98,0.78)'], [0.5, 'rgba(226,176,150,0.7)'], [1, 'rgba(176,122,98,0.72)']]));
    stroke(view, skin, 'rgba(244,200,176,0.8)', 1.6);
    // кости: плечевая и лучевая с головками на концах
    stroke(view, edge(1, 0.03, 0.5, () => 0), 'rgba(240,230,210,0.85)', s * 0.026);
    stroke(view, edge(1, 0.5, 0.96, () => 0), 'rgba(240,230,210,0.85)', s * 0.018);
    for (const q of [shoulder, elbow]) ball(view, q, s * 0.034, '#efe6d2');
    // мышца-веретено: сухожилие — тело — сухожилие, волокна идут вдоль
    const muscle = (side: number, from: number, to: number, thick: (q: number) => number, edgeOf: (q: number) => number, light: string, dark: string) => {
      const outer = (q: number) => edgeOf(q) - 1.5;
      const inner = (q: number) => outer(q) - thick(q);
      const shape = smooth([...edge(side, from, to, outer), ...edge(side, from, to, inner).reverse()], 2);
      fill(view, shape, light);
      for (const k of [0.25, 0.5, 0.75]) stroke(view, edge(side, from, to, (q) => outer(q) - thick(q) * k), k === 0.5 ? 'rgba(255,215,205,0.45)' : 'rgba(110,25,25,0.4)', 1);
      stroke(view, shape, dark, 1.3);
    };
    // трёхглавая сзади, двуглавая спереди
    muscle(1, 0.06, 0.5, (q) => envelope(q, 0.06, 0.5) * (half(q) * 0.7 + tris), backSkin, '#b84545', 'rgba(70,12,14,0.6)');
    muscle(-1, 0.06, 0.5, (q) => envelope(q, 0.06, 0.5) * (half(q) * 0.75 + bump), frontSkin, '#e0574c', 'rgba(70,12,14,0.65)');
    // мышцы предплечья спереди
    muscle(-1, 0.5, 0.84, (q) => envelope(q, 0.5, 0.84) * half(q) * 0.7, (q) => half(q), '#cf5a4e', 'rgba(70,12,14,0.5)');
    // сухожилия двуглавой: сверху к плечу и снизу к лучевой кости
    stroke(view, edge(-1, 0.02, 0.07, (q) => half(q) * 0.6), '#efe3cc', 2.5);
    stroke(view, edge(-1, 0.48, 0.6, (q) => half(q) * 0.4), '#efe3cc', 3);
    // дельтовидная мышца на плече
    const delta = smooth([[shoulder[0] - s * 0.1, shoulder[1] + s * 0.07], [shoulder[0] - s * 0.04, shoulder[1] - s * 0.05], [shoulder[0] + s * 0.07, shoulder[1] - s * 0.015], [shoulder[0] + s * 0.06, shoulder[1] + s * 0.1], [shoulder[0] - s * 0.1, shoulder[1] + s * 0.07]]);
    fill(view, delta, gradient(view, shoulder[0] - s * 0.1, shoulder[1], shoulder[0] + s * 0.07, shoulder[1], [[0, '#8e3030'], [0.6, '#d85a50'], [1, '#a23a36']]));
    stroke(view, delta, 'rgba(70,12,14,0.5)', 1.2);
    // кисть: ладонь, четыре пальца со сгибами и большой палец
    const last = axis.length - 1;
    const hu: P = [(hand[0] - axis[last - 3][0]) / Math.hypot(hand[0] - axis[last - 3][0], hand[1] - axis[last - 3][1]), (hand[1] - axis[last - 3][1]) / Math.hypot(hand[0] - axis[last - 3][0], hand[1] - axis[last - 3][1])];
    const hn: P = [-hu[1], hu[0]];
    const palmEnd: P = [hand[0] + hu[0] * s * 0.075, hand[1] + hu[1] * s * 0.075];
    const skinTone = '#e3b094';
    limb(view, hand, palmEnd, s * 0.03, s * 0.047, skinTone);
    for (let i = -1.5; i <= 1.5; i++) {
      const base: P = [palmEnd[0] + hn[0] * i * s * 0.024, palmEnd[1] + hn[1] * i * s * 0.024];
      const tip: P = [base[0] + hu[0] * s * 0.04 - hn[0] * s * 0.006, base[1] + hu[1] * s * 0.04 - hn[1] * s * 0.006];
      limb(view, base, tip, s * 0.011, s * 0.0095, '#e6b69b');
      stroke(view, [[base[0] + hu[0] * s * 0.02, base[1] + hu[1] * s * 0.02], [base[0] + hu[0] * s * 0.02 + hn[0] * s * 0.004, base[1] + hu[1] * s * 0.02 + hn[1] * s * 0.004]], 'rgba(110,60,40,0.5)', 1);
    }
    limb(view, [hand[0] + hu[0] * s * 0.012 - hn[0] * s * 0.036, hand[1] + hu[1] * s * 0.012 - hn[1] * s * 0.036], [hand[0] + hu[0] * s * 0.07 - hn[0] * s * 0.03, hand[1] + hu[1] * s * 0.07 - hn[1] * s * 0.03], s * 0.013, s * 0.011, '#dca88c');
    if (arm.h > 200) {
      text(view, bent > 0.5 ? 'двуглавая сокращена' : 'двуглавая расслаблена', arm.x + 6, arm.y + arm.h - 20, '#ffb3a8', 'left');
      text(view, bent > 0.5 ? 'трёхглавая расслаблена' : 'трёхглавая напряжена', arm.x + 6, arm.y + arm.h - 5, '#ff9aa8', 'left');
    }
    // три вида мышечной ткани
    if (stripH) {
      const gap = 6;
      const tw = (view.w - 24 - gap * 2) / 3;
      for (let k = 0; k < 3; k++) tissue(view, 12 + k * (tw + gap), top + tall - stripH, tw, stripH, k, clock, L);
    }
    // саркомер крупно
    panel(view, cell.x, cell.y, cell.w, cell.h, '#ff8a7a', 0.05);
    const unit = (cell.w - 40) / 2.7;
    const cx = cell.x + cell.w / 2;
    const my = cell.y + cell.h * 0.46;
    const step = Math.min(46, cell.h * 0.14);
    const [left, right] = [cx - (L / 2) * unit, cx + (L / 2) * unit];
    for (const x of [left, right]) {
      glow(view, [x, my], step * 2.4, YELLOW, 0.1);
      stroke(view, Array.from({ length: 11 }, (_, i): P => [x + (i % 2 ? 6 : -6), my - step * 2.3 + i * step * 0.46]), YELLOW, 3);
    }
    for (let row = -2; row <= 2; row++) {
      const y = my + row * step;
      // тонкие нити от обеих границ
      for (const [from, dir] of [[left, 1], [right, -1]] as const) {
        for (let k = 0; k < THIN * unit; k += 8) dot(view, [from + dir * k, y - step * 0.3 + Math.sin(k * 0.5) * 1.5], 3.2, '#7cc4ff');
      }
      if (row === 2) continue;
      // толстые нити с головками
      const y2 = y + step * 0.2;
      stroke(view, [[cx - (THICK / 2) * unit, y2], [cx + (THICK / 2) * unit, y2]], '#e0493c', 8);
      stroke(view, [[cx - (THICK / 2) * unit, y2 - 1.5], [cx + (THICK / 2) * unit, y2 - 1.5]], 'rgba(255,190,175,0.5)', 2);
      for (let k = 0.18; k < THICK / 2; k += 0.13) {
        for (const dir of [-1, 1]) {
          const x = cx + dir * k * unit;
          const swing = t > 0 ? Math.sin(clock * 9 + k * 14) * 4 : 0;
          line(view, x, y2, x + dir * 4 - dir * swing, y2 - step * 0.38, '#ff8a7a', 2);
          dot(view, [x + dir * 4 - dir * swing, y2 - step * 0.38], 2.8, '#ffb3a8');
        }
      }
    }
    line(view, cx, my - step * 2, cx, my + step * 1.5, 'rgba(255,255,255,0.25)', 1, [3, 4]);
    const b = bands(L);
    const measure = (from: number, to: number, y: number, label: string, color: string) => {
      line(view, from, y, to, y, color, 2);
      for (const x of [from, to]) line(view, x, y - 5, x, y + 5, color, 2);
      text(view, label, (from + to) / 2, y + 17, color);
    };
    measure(cx - (THICK / 2) * unit, cx + (THICK / 2) * unit, my + step * 2.35, 'тёмная 1,6', RED);
    measure(left, right, my - step * 3.3, `саркомер ${ru(L, 2)} мкм`, YELLOW);
    if (!task && cell.w > 250) text(view, `светлая ${ru(b.light, 2)}`, cell.x + 12, cell.y + cell.h - 10, BLUE, 'left');
    hint(view, 'Тяни вверх и вниз или нажми «Запустить»');
    finish(view, bent > 0.5 ? 'Мышца сокращена: нити въехали друг в друга' : 'Мышца расслаблена');
  },

  judge(p, task) {
    return judged(Math.abs(p.L - task.target) < 0.01, `Верно: ${ru(task.target)} мкм.`, p.L > task.target ? 'Саркомер длиннее нужного.' : 'Саркомер короче нужного.');
  },
};

// ——— Пищеварение ———

export const FOODS: [name: string, what: string, start: number][] = [['хлеб', 'крахмал', 1], ['мясо', 'белок', 2], ['масло', 'жир', 3]];
export const ORGANS = ['рот', 'желудок', 'тонкая кишка', 'толстая кишка'];
/** Сколько примерно часов пища находится в каждом отделе к его концу. */
export const HOURS = [0.02, 3, 8, 32];
/** Отдел, где пища находится на данном часу: 0..3 и доля пути внутри него. */
export function whereAt(hour: number): [organ: number, part: number] {
  const organ = HOURS.findIndex((end) => hour <= end);
  const i = organ < 0 ? 3 : organ;
  const from = i ? HOURS[i - 1] : 0;
  return [i, clamp((hour - from) / (HOURS[i] - from), 0, 1)];
}
const NOTES: string[][] = [
  ['слюна начинает расщеплять крахмал', 'желудок крахмал почти не трогает', 'крахмал разобран до глюкозы и всосался', 'остатки: забирается вода'],
  ['зубы только измельчают мясо', 'кислота и пепсин разрезают белок', 'белок разобран до аминокислот и всосался', 'остатки: забирается вода'],
  ['жир во рту почти не меняется', 'в желудке жир меняется мало', 'желчь дробит жир, ферменты расщепляют его', 'остатки: забирается вода'],
];

function track(w: number, h: number) {
  const s = Math.min(w * 0.9, h * 0.82);
  const cx = w / 2;
  const top = 34;
  const at = (x: number, y: number): P => [cx + x * s, top + y * s];
  const paths: P[][] = [
    [at(-0.06, 0.02), at(0, 0.08), at(0, 0.3)],
    [at(0, 0.3), at(0.14, 0.36), at(0.16, 0.45), at(0.04, 0.5), at(-0.04, 0.48)],
    [at(-0.04, 0.48), at(-0.1, 0.56), at(0.12, 0.6), at(-0.12, 0.65), at(0.12, 0.7), at(-0.12, 0.75), at(0.1, 0.8), at(-0.15, 0.84)],
    [at(-0.15, 0.84), at(-0.23, 0.8), at(-0.23, 0.54), at(-0.05, 0.53), at(0.23, 0.54), at(0.23, 0.82), at(0.04, 0.88), at(0.02, 0.98)],
  ];
  return { s, at, paths: paths.map((q) => smooth(q, 14)) };
}

export const digestion: Scene = {
  tap(view, p, x, y): Values | null {
    const { paths } = track(view.w, view.h);
    let best = -1;
    let dist = 26;
    paths.forEach((path, i) => {
      for (const [px, py] of path) {
        const d = Math.hypot(px - x, py - y);
        if (d < dist) { dist = d; best = i; }
      }
    });
    if (best < 0) return null;
    return { ...p, organ: best + 1 };
  },
  alive: true,
  section: 'Человек',
  nav: 'Пищеварение',
  title: 'Путь куска хлеба',
  subtitle: 'Еда идёт по длинной трубке, и в каждом отделе с ней делают своё. Крахмал начинают разбирать во рту, белок — в желудке, жир — в кишке.',
  params: [
    { key: 'food', label: 'Еда: 1 хлеб, 2 мясо, 3 масло', unit: '', color: YELLOW, min: 1, max: 3, step: 1, value: 1 },
    { key: 'organ', label: 'Отдел: 1 рот, 2 желудок, 3 тонкая, 4 толстая', unit: '', color: PURPLE, min: 1, max: 4, step: 1, value: 1 },
  ],
  legend: [[RED, 'желудок'], [YELLOW, 'тонкая кишка'], [PURPLE, 'толстая кишка']],

  makeTask() {
    const food = pick([1, 2, 3]);
    return {
      text: `На тарелке ${FOODS[food - 1][0]}. Покажи отдел, где начинают расщеплять то, из чего эта еда в основном состоит: ${FOODS[food - 1][1]}.`,
      fixed: { food },
      target: FOODS[food - 1][2],
      hint: `\\text{слюна, желудочный сок, желчь — у каждого своя работа}`,
    };
  },

  formulas(p, task) {
    if (task) return [`\\text{ферменты разрезают большие молекулы на малые}`];
    const link = [`\\text{крахмал}\\to\\text{глюкоза}`, `\\text{белок}\\to\\text{аминокислоты}`, `\\text{жир}\\to\\text{жирные кислоты}`];
    return [link[p.food - 1]];
  },

  duration: () => 10,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    stage(view, '#22121a', '#0c080d', '#ffb08a');
    const { s, at, paths } = track(w, h);
    // контур туловища и головы
    const body = smooth([at(-0.2, 0.2), at(-0.36, 0.3), at(-0.32, 0.6), at(-0.34, 0.99), at(0.34, 0.99), at(0.32, 0.6), at(0.36, 0.3), at(0.2, 0.2), at(0.07, 0.17), at(0.09, 0.02), at(-0.09, 0.0), at(-0.12, 0.1), at(-0.06, 0.18), at(-0.2, 0.2)], 8);
    fill(view, body, 'rgba(255,190,160,0.08)');
    stroke(view, body, 'rgba(255,200,170,0.35)', 2);
    // печень
    fill(view, smooth([at(-0.28, 0.34), at(-0.05, 0.34), at(0.02, 0.4), at(-0.14, 0.47), at(-0.28, 0.43), at(-0.28, 0.34)]), gradient(view, at(-0.28, 0.34)[0], at(-0.28, 0.34)[1], at(0.02, 0.47)[0], at(0.02, 0.47)[1], [[0, 'rgba(176,84,66,0.85)'], [1, 'rgba(110,48,40,0.85)']]));
    // поджелудочная железа под желудком
    fill(view, smooth([at(0.0, 0.5), at(0.13, 0.48), at(0.22, 0.5), at(0.12, 0.54), at(0.0, 0.5)]), 'rgba(232,167,106,0.6)');
    const paint = ['#f0a0a0', '#e06458', '#f2b84a', '#b98ae0'];
    const width = [0.03, 0.09, 0.035, 0.065];
    const hour = t > 0 ? (() => {
      // равное время на каждый отдел: во рту пища не дольше минуты
      const k = (t / 10) * 4;
      const i = Math.min(3, Math.floor(k));
      return (i ? HOURS[i - 1] : 0) + (HOURS[i] - (i ? HOURS[i - 1] : 0)) * (k - i);
    })() : 0;
    const [organ, part] = t > 0 ? whereAt(hour) : [p.organ - 1, 0.5];
    const lens = paths.map((path) => path.length);
    const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
    const total = lens.reduce((a, b) => a + b, 0);
    // положение комка по всему тракту (0..1) — волна идёт чуть позади него
    const bolus = (starts[organ] + part * (lens[organ] - 1)) / total;
    const wave = t > 0 ? Math.max(0, bolus - 0.015) : (clock * 0.1) % 1;
    paths.forEach((path, i) => {
      if (i === organ) stroke(view, path, tint('#ffffff', 0.25), s * width[i] + 9);
      stroke(view, path, paint[i], s * width[i]);
      stroke(view, path, 'rgba(60,20,30,0.45)', s * width[i] * 0.4);
      // ворсинки тонкой кишки и складки желудка
      if (i === 2) for (let k = 0; k < path.length - 1; k += 2) {
        const [ax, ay] = path[k];
        const [bx, by] = path[k + 1];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        for (const side of [-1, 1]) line(view, ax + nx * side * s * width[i] * 0.5, ay + ny * side * s * width[i] * 0.5, ax + nx * side * s * width[i] * 0.95, ay + ny * side * s * width[i] * 0.95, 'rgba(255,214,120,0.7)', 1.5);
      }
      if (i === 1) for (let k = 0; k < 8; k++) {
        const q = path[Math.floor(((clock * 0.3 + k / 8) % 1) * (path.length - 1))];
        dot(view, [q[0] + Math.sin(k * 3) * 3, q[1] + Math.cos(k * 2) * 3], 1.8, '#ffd0b0', 0.8);
      }
      // волна сокращений: одна на весь тракт, идёт вместе с комком пищи (а без запуска — сама по кругу)
      const len = path.length;
      const local = wave * total - starts[i];
      if (local > -8 && local < len + 8) {
        const mid = Math.round(local);
        stroke(view, path.slice(Math.max(0, mid - 7), Math.min(len, mid + 8)), 'rgba(255,255,255,0.3)', s * width[i] * 0.7);
      }
    });
    const here = paths[organ][Math.round(part * (paths[organ].length - 1))];
    const color = ['#ffe6b0', '#ffb0a0', '#fff08a'][p.food - 1];
    glow(view, here, 24 + Math.sin(clock * 5) * 3, color, 0.8);
    ball(view, here, Math.max(5, 9 - organ * 1.5), color);
    const tips: P[] = [at(-0.04, 0.05), at(0.13, 0.4), at(0.06, 0.66), at(0.23, 0.72)];
    const labels = ORGANS.map((name, i) => ({ name, tip: tips[i], at: at(i % 2 ? 0.44 : -0.44, [0.06, 0.32, 0.66, 0.8][i]), active: i === organ, align: (i % 2 ? 'left' : 'right') as 'left' | 'right' }));
    if (w >= 560) labels.forEach((l) => callout(view, l));
    else numbered(view, labels, h - 64);
    hint(view, 'Нажми на отдел или запусти еду по всему пути');
    if (w >= 560) finish(view, task ? `Отдел: ${ORGANS[organ]}` : `${ORGANS[organ]} · ${NOTES[p.food - 1][organ]}`);
    else { view.ctx.restore(); text(view, task ? ORGANS[organ] : NOTES[p.food - 1][organ], w / 2, h - 10, '#f5f5f5'); }
  },

  judge(p, task) {
    return judged(p.organ === task.target, `Верно: ${ORGANS[task.target - 1]}.`, 'Здесь это вещество ещё не начинают расщеплять, или уже поздно.');
  },
};

// ——— Почки ———

export const FILTRATE = 180; // фильтрат за сутки, л
/** Мочи в сутки, л, если обратно всасывается back процентов. */
export const urine = (back: number) => FILTRATE * (1 - back / 100);

export const kidney: Scene = {
  drag: true,
  alive: true,
  tap(view, p, x): Values {
    return { ...p, back: snap(98 + ((x - 20) / (view.w - 40)) * 1.6, 98, 99.6, 0.1) };
  },
  section: 'Человек',
  nav: 'Почки',
  title: 'Фильтр, который возвращает почти всё',
  subtitle: 'Почки процеживают около 180 литров жидкости в сутки и почти всю забирают назад. Наружу уходит лишь литр-два.',
  params: [{ key: 'back', label: 'Обратно всасывается', unit: '%', color: BLUE, min: 98, max: 99.6, step: 0.1, value: 99.2 }],
  legend: [[RED, 'кровь'], [BLUE, 'вода возвращается'], [YELLOW, 'моча']],

  makeTask() {
    const back = pick([98.2, 98.5, 98.8, 99, 99.2, 99.5]);
    return {
      text: `Фильтруется 180 л в сутки. Какая доля должна вернуться в кровь, чтобы мочи было ${ru(urine(back), 2)} л?`,
      fixed: {},
      target: back,
      hint: `V=180\\cdot(1-x)`,
    };
  },

  formulas(p, task) {
    const law = `V_{\\text{мочи}}=180\\cdot(1-x)`;
    if (task) return [law];
    return [law, `180\\cdot(1-${n(p.back / 100, 3)})=${yellow(n(urine(p.back), 2))}\\,\\text{л в сутки}`];
  },

  duration: () => 6,

  draw(view, p, _t, task, clock = 0) {
    const [main, side] = split(view, view.w < 600 ? 0.58 : 0.72);
    const c = view.ctx;
    stage(view, '#1d1020', '#0a070d', '#ff9ac2');
    panel(view, main.x, main.y, main.w, main.h, '#ff9ac2', 0.05);
    const to = (x: number, y: number): P => [main.x + x * main.w, main.y + y * main.h];
    // приносящий сосуд и клубочек
    const ball0 = to(0.2, 0.26);
    const r = Math.min(main.w, main.h) * 0.11;
    stroke(view, [to(0.02, 0.1), to(0.1, 0.18), ball0], '#d8453a', 11);
    stroke(view, [ball0, to(0.3, 0.13), to(0.46, 0.1), to(0.98, 0.14)], '#b0556a', 8);
    glow(view, ball0, r * 1.8, '#ff6a5a', 0.3);
    ring(view, ball0, r * 1.25, '#f2c9d8', 3);
    for (let i = 0; i < 7; i++) {
      const loop: P[] = Array.from({ length: 24 }, (_, k) => {
        const a = (k / 23) * TAU;
        return [ball0[0] + Math.cos(a + i) * r * (0.35 + 0.5 * noise(i)) + (noise(i + 9) - 0.5) * r * 0.5, ball0[1] + Math.sin(a * 1.3 + i * 2) * r * 0.7];
      });
      stroke(view, loop, 'rgba(224,73,60,0.85)', 3);
    }
    // каналец: извитой участок, петля и собирательная трубка
    // извитой отрезок у клубочка, петля Генле вниз и вверх, второй извитой отрезок и общая трубка
    const tube = smooth([to(0.27, 0.33), to(0.34, 0.31), to(0.38, 0.36), to(0.33, 0.41), to(0.38, 0.45), to(0.45, 0.45), to(0.465, 0.62), to(0.47, 0.86), to(0.52, 0.94), to(0.575, 0.86), to(0.58, 0.62), to(0.6, 0.46), to(0.65, 0.4), to(0.71, 0.43), to(0.77, 0.39), to(0.82, 0.43), to(0.88, 0.46), to(0.88, 0.97)], 12);
    const N = tube.length;
    // участки канальца: извитой, нисходящая и восходящая части петли, второй извитой, собирательная трубка
    const zones: [number, number, number, string][] = [[0, 0.3, 15, '#e8b88a'], [0.3, 0.5, 9, '#d8a0ae'], [0.5, 0.64, 11, '#c58fba'], [0.64, 0.82, 13, '#e8b88a'], [0.82, 1, 17, '#ffd97a']];
    const part = (from: number, to: number) => tube.slice(Math.floor(from * (N - 1)), Math.ceil(to * (N - 1)) + 1);
    // околоканальцевые капилляры идут рядом и забирают воду
    const norm = (i: number): P => {
      const a2 = tube[Math.max(0, i - 1)];
      const b2 = tube[Math.min(N - 1, i + 1)];
      const d = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) || 1;
      return [-(b2[1] - a2[1]) / d, (b2[0] - a2[0]) / d];
    };
    const side0 = (i: number) => (i < 0 ? 1 : 1);
    const cap: P[] = tube.map((q, i) => {
      const nv = norm(i);
      const o = side0(i) * (22 + Math.sin(i * 0.35) * 3);
      return [q[0] + nv[0] * o, q[1] + nv[1] * o];
    });
    stroke(view, cap, 'rgba(120,25,30,0.55)', 7);
    stroke(view, cap, 'rgba(232,80,66,0.8)', 4.5);
    for (const [from, to, w, color] of zones) {
      const seg = part(from, to);
      stroke(view, seg, 'rgba(40,20,28,0.7)', w + 5);
      stroke(view, seg, color, w);
      stroke(view, seg, 'rgba(255,255,255,0.28)', Math.max(2, w * 0.3));
    }
    // щёточная кайма первого участка
    for (let i = 4; i < N * 0.3; i += 3) {
      const nv = norm(i);
      const q = tube[i];
      line(view, q[0] + nv[0] * 8.5, q[1] + nv[1] * 8.5, q[0] + nv[0] * 11.5, q[1] + nv[1] * 11.5, 'rgba(255,225,190,0.7)', 1);
      line(view, q[0] - nv[0] * 8.5, q[1] - nv[1] * 8.5, q[0] - nv[0] * 11.5, q[1] - nv[1] * 11.5, 'rgba(255,225,190,0.7)', 1);
    }
    // эритроциты в капилляре
    for (let i = 0; i < 16; i++) {
      const k = (clock * 0.05 + i / 16) % 1;
      dot(view, cap[Math.floor(k * (N - 1))], 3.2, '#ff7a6a');
    }
    const share = (p.back - 98) / 1.6;
    // жидкость внутри канальца: с каждым участком её меньше
    for (let i = 0; i < 28; i++) {
      const k = (clock * 0.06 + i / 28) % 1;
      if (noise(i) > 1 - k * (0.7 + share * 0.25)) continue;
      dot(view, tube[Math.floor(k * (N - 1))], 3.6, '#fff1a8');
    }
    // вода уходит из канальца в капилляр: движется по прямой от стенки к сосуду
    for (let i = 0; i < 26; i++) {
      const k = (clock * 0.3 + noise(i + 3)) % 1;
      const idx = Math.floor((0.05 + 0.6 * ((i + 0.5) / 26)) * (N - 1));
      const q = tube[idx];
      const c2 = cap[idx];
      glow(view, [q[0] + (c2[0] - q[0]) * k, q[1] + (c2[1] - q[1]) * k], 5, '#7cc4ff', 0.95 * Math.sin(k * Math.PI));
    }
    text(view, 'клубочек', ball0[0], ball0[1] + r * 1.25 + 17, '#f2c9d8');
    text(view, 'кровь', to(0.82, 0.14)[0], to(0.82, 0.14)[1] + 22, '#ff9a8a');
    text(view, 'петля Генле', to(0.31, 0.82)[0], to(0.31, 0.82)[1], '#e8c8a8');
    text(view, 'собирательная трубка', to(0.83, 0.72)[0], to(0.83, 0.72)[1], '#ffe9a8', 'right');
    text(view, 'капилляр', to(0.58, 0.28)[0], to(0.58, 0.28)[1], '#ff9a8a');
    // мерный стакан: сутки
    panel(view, side.x, side.y, side.w, side.h, '#ffd97a', 0.05);
    const bx = side.x + side.w / 2;
    const tall = side.h - 50;
    const width = Math.min(70, side.w * 0.5);
    const level = clamp(urine(p.back) / 3.8, 0, 1);
    c.fillStyle = gradient(view, 0, side.y + 26 + tall * (1 - level), 0, side.y + 26 + tall, [[0, 'rgba(255,225,130,0.85)'], [1, 'rgba(210,160,40,0.85)']]);
    c.fillRect(bx - width / 2, side.y + 26 + tall * (1 - level), width, tall * level);
    stroke(view, [[bx - width / 2, side.y + 22], [bx - width / 2, side.y + 26 + tall], [bx + width / 2, side.y + 26 + tall], [bx + width / 2, side.y + 22]], '#dfe8ff', 2.5);
    for (let l = 1; l <= 3; l++) {
      const y = side.y + 26 + tall * (1 - l / 3.8);
      line(view, bx - width / 2, y, bx - width / 2 + 10, y, '#dfe8ff', 1.5);
      text(view, `${l} л`, bx - width / 2 - 5, y + 4, '#aab4cc', 'right');
    }
    if (!task) text(view, `${ru(urine(p.back), 2)} л`, bx, side.y + 17, YELLOW);
    hint(view, 'Тяни вбок: сколько воды забирает каналец');
    finish(view, task ? `Возвращается ${ru(p.back)}%` : `Мочи за сутки: ${ru(urine(p.back), 2)} л`);
  },

  judge(p, task) {
    return judged(Math.abs(p.back - task.target) < 0.05, `Верно: ${ru(task.target)}%.`, p.back > task.target ? 'Мочи получается меньше нужного.' : 'Мочи получается больше нужного.');
  },
};
