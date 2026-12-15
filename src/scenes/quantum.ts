// Оптоволокно, фотоэффект и цепная реакция.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, rad, red, yellow, type P } from './common.ts';
import { ball, electron, glow, tint } from './chem-art.ts';
import { fill, gradient, stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, snap, split, stage } from './kit.ts';
import { panel } from './themes.ts';
import { noise } from './sky.ts';

// ——— Оптоволокно ———

const OUTSIDE = 1; // снаружи воздух
/** Предельный угол к нормали, градусы. */
export const critical = (inner: number) => (Math.asin(OUTSIDE / inner) * 180) / Math.PI;

export const fibre: Scene = {
  drag: true,
  alive: true,
  tap(view, p, x, y): Values {
    const start: P = [30, view.h * 0.45];
    // угол к нормали: чем ближе луч к оси, тем он больше
    return { ...p, a: snap(90 - (Math.atan2(Math.abs(y - start[1]), Math.max(20, x - start[0])) * 180) / Math.PI, 20, 85, 1) };
  },
  section: 'Волны и ток',
  nav: 'Оптоволокно',
  title: 'Как свет идёт по изогнутой нити',
  subtitle: 'Если луч падает на стенку достаточно полого, он отражается весь и наружу не выходит. Так интернет идёт по стеклу.',
  params: [
    { key: 'a', label: 'Угол падения на стенку', unit: '°', color: YELLOW, min: 20, max: 85, step: 1, value: 60 },
    { key: 'ni', label: 'Показатель преломления нити', unit: '', color: BLUE, min: 1.3, max: 2.4, step: 0.05, value: 1.5 },
  ],
  legend: [[YELLOW, 'луч внутри'], [RED, 'вышедший свет'], [BLUE, 'стеклянная нить']],

  makeTask() {
    const ni = pick([1.35, 1.5, 1.6, 1.8, 2, 2.4]);
    return {
      text: `Показатель преломления нити ${ru(ni, 2)}. Найди самый малый целый угол, при котором свет не выходит наружу.`,
      fixed: { ni },
      target: Math.ceil(critical(ni)),
      hint: `\\sin\\alpha_0=\\dfrac{1}{n}`,
    };
  },

  formulas(p, task) {
    const law = `\\sin\\alpha_0=\\dfrac{n_2}{n_1}`;
    if (task) return [law];
    return [law, `\\alpha_0=\\arcsin\\dfrac{1}{${blue(n(p.ni, 2))}}\\approx ${red(n(critical(p.ni), 1))}^\\circ,\\ \\alpha=${yellow(p.a)}^\\circ`];
  },

  duration: () => 6,

  draw(view, p, _t, _task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    stage(view, '#071726', '#04080f', '#7cc4ff');
    const mid = h * 0.45;
    const half = h * 0.16;
    fill(view, [[0, mid - half], [w, mid - half], [w, mid + half], [0, mid + half]], gradient(view, 0, mid - half, 0, mid + half, [[0, 'rgba(124,196,255,0.34)'], [0.5, 'rgba(124,196,255,0.1)'], [1, 'rgba(124,196,255,0.34)']]));
    for (const y of [mid - half, mid + half]) line(view, 0, y, w, y, '#a9d8ff', 2.5);
    const inside = p.a >= critical(p.ni);
    // зигзаг: a — угол к нормали, нормаль вертикальна
    const run = Math.tan(rad(p.a));
    const points: P[] = [[14, mid]];
    let x = 14;
    let y = mid;
    let down = true;
    let power = 1;
    const leaks: { at: P; down: boolean; power: number }[] = [];
    for (let i = 0; i < 40 && x < w && power > 0.04; i++) {
      const wall = down ? mid + half : mid - half;
      x += Math.abs(wall - y) * run;
      y = wall;
      points.push([x, y]);
      if (!inside) {
        leaks.push({ at: [x, y], down, power });
        power *= 0.3; // большая часть уходит через стенку
      }
      down = !down;
    }
    const sine = p.ni * Math.sin(rad(p.a));
    for (const leak of leaks) {
      if (leak.at[0] > w) break;
      const out = Math.asin(Math.min(1, sine));
      const length = h * 0.2;
      const end: P = [leak.at[0] + Math.sin(out) * length, leak.at[1] + (leak.down ? 1 : -1) * Math.cos(out) * length];
      stroke(view, [leak.at, end], tint('#ff8a7a', 0.25 + 0.7 * leak.power), 1 + 3 * leak.power);
      // нормаль в точке выхода
      line(view, leak.at[0], leak.at[1] - 26, leak.at[0], leak.at[1] + 26, 'rgba(255,255,255,0.25)', 1, [3, 4]);
    }
    for (let i = 0; i + 1 < points.length; i++) {
      const strength = inside ? 1 : Math.pow(0.3, i);
      stroke(view, [points[i], points[i + 1]], tint('#ffd97a', 0.2 * strength), 10);
      stroke(view, [points[i], points[i + 1]], tint('#ffd97a', 0.15 + 0.85 * strength), 2.5);
    }
    // импульсы света бегут по лучу
    for (let k = 0; k < 5; k++) {
      const along = ((clock * 0.12 + k / 5) % 1) * (points.length - 1);
      const i = Math.floor(along);
      const a = points[i];
      const b = points[Math.min(points.length - 1, i + 1)];
      const q: P = [a[0] + (b[0] - a[0]) * (along - i), a[1] + (b[1] - a[1]) * (along - i)];
      if (inside || i < 2) glow(view, q, 13, '#fff0b0', 0.9);
    }
    ball(view, [14, mid], 8, '#fff0c0');
    // изогнутый кабель внизу: свет идёт по нему так же
    const cable = (u: number): P => [w * 0.08 + u * w * 0.84, h * 0.77 + Math.sin(u * TAU) * h * 0.06];
    const bent = Array.from({ length: 60 }, (_, i) => cable(i / 59));
    stroke(view, bent, 'rgba(124,196,255,0.3)', 12);
    stroke(view, bent, 'rgba(220,240,255,0.5)', 2);
    for (let k = 0; k < 4; k++) {
      const u = (clock * 0.25 + k / 4) % 1;
      glow(view, cable(u), 11, '#ffd97a', inside ? 0.95 : Math.max(0, 0.9 - u * 3));
    }
    hint(view, 'Тяни мышью: меняется наклон луча');
    finish(view, inside ? 'Полное отражение: весь свет остаётся внутри' : 'Свет уходит сквозь стенку и гаснет');
  },

  judge(p, task) {
    const inside = p.a >= critical(p.ni);
    return judged(p.a === task.target, `Верно: от ${task.target}° свет не выходит.`, inside ? 'Свет внутри, но есть угол меньше.' : 'Свет ещё выходит: угол нужен больше.');
  },
};

// ——— Фотоэффект ———

export const METALS: [name: string, work: number, color: string][] = [['цезий', 2.1, '#c8a86a'], ['натрий', 2.3, '#b9c4d6'], ['цинк', 4.3, '#8fa4b8']];
/** Энергия фотона в эВ по длине волны в нм. */
export const photon = (nm: number) => 1239.84 / nm;
export const escape = (nm: number, metal: number) => photon(nm) - METALS[metal - 1][1];
export const threshold = (metal: number) => 1239.84 / METALS[metal - 1][1];

/** Примерный цвет света; ультрафиолет показан фиолетовым. */
export function lightColor(nm: number) {
  const stops: [number, string][] = [[200, '#7a5cff'], [400, '#8a4dff'], [450, '#3b6bff'], [500, '#22d3c5'], [550, '#6ee85a'], [580, '#ffe24a'], [620, '#ff8a2a'], [700, '#ff3b30'], [750, '#b3261e']];
  return stops.reduce((best, s) => (Math.abs(s[0] - nm) < Math.abs(best[0] - nm) ? s : best))[1];
}

export const photoeffect: Scene = {
  drag: true,
  alive: true,
  tap(view, p, x): Values {
    return { ...p, nm: snap(200 + (x / view.w) * 500, 200, 700, 5) };
  },
  section: 'Кванты и ядро',
  nav: 'Фотоэффект',
  title: 'Свет выбивает электроны порциями',
  subtitle: 'Яркий красный свет не выбьет ни одного электрона, а даже слабый ультрафиолет выбьет: энергия одной порции света должна достигать работы выхода выбранного металла. Порог показан в формулах.',
  params: [
    { key: 'nm', label: 'Длина волны света', unit: 'нм', color: PURPLE, min: 200, max: 700, step: 5, value: 400 },
    { key: 'power', label: 'Яркость', unit: '', color: YELLOW, min: 1, max: 10, step: 1, value: 4 },
    { key: 'metal', label: 'Металл: 1 цезий, 2 натрий, 3 цинк', unit: '', color: BLUE, min: 1, max: 3, step: 1, value: 2 },
  ],
  legend: [[PURPLE, 'фотоны'], [BLUE, 'электроны'], [YELLOW, 'энергия фотона']],

  makeTask() {
    const metal = pick([1, 2, 3]);
    return {
      text: `Металл — ${METALS[metal - 1][0]}, работа выхода ${ru(METALS[metal - 1][1])} эВ. Найди самую большую длину волны, при которой электроны ещё вылетают (с точностью до 5 нм).`,
      fixed: { metal },
      target: Math.floor(threshold(metal) / 5) * 5,
      hint: `\\lambda_0=\\dfrac{hc}{A}\\approx\\dfrac{1240}{A}\\,\\text{нм}`,
    };
  },

  formulas(p, task) {
    const law = `h\\nu=A+\\dfrac{mv^2}{2}`;
    if (task) return [law];
    const E = escape(p.nm, p.metal);
    return [law, `h\\nu=\\dfrac{1240}{${p.nm}}\\approx ${yellow(n(photon(p.nm), 2))}\\,\\text{эВ}`, E > 0 ? `E_k=${green(n(E, 2))}\\,\\text{эВ}` : `h\\nu<A:\\ ${red('\\text{электроны не вылетают}')}`, `\\lambda_0=\\dfrac{1240}{${n(METALS[p.metal - 1][1], 1)}}\\approx ${blue(Math.floor(threshold(p.metal)))}\\,\\text{нм}`];
  },

  duration: () => 6,

  draw(view, p, _t, _task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    stage(view, '#100d24', '#06050e', '#c9a7ff');
    const [name, work, metalColor] = METALS[p.metal - 1];
    const E = escape(p.nm, p.metal);
    const floor = h * 0.66;
    const color = lightColor(p.nm);
    // лампа
    const lamp: P = [w * 0.14, h * 0.16];
    glow(view, lamp, 26 + p.power * 6, color, 0.25 + p.power * 0.05);
    // конус света от лампы до пластины
    fill(view, [lamp, [w * 0.34, floor], [w * 0.92, floor]], tint(color, 0.05 + p.power * 0.012));
    ball(view, lamp, 16, color);
    // пластина
    fill(view, [[w * 0.3, floor], [w * 0.94, floor], [w * 0.9, floor + 34], [w * 0.34, floor + 34]], gradient(view, 0, floor, 0, floor + 34, [[0, metalColor], [1, '#2a2f3d']]));
    // решётка из ионов и «газ» свободных электронов, который дрожит между ними
    line(view, w * 0.3, floor, w * 0.94, floor, tint('#ffffff', 0.55), 2);
    for (let i = 0; i < 12; i++) for (const row of [0, 1]) dot(view, [w * (0.355 + i * 0.05) + row * 7, floor + 9 + row * 12], 3.2, tint('#ffffff', 0.35));
    for (let i = 0; i < 18; i++) electron(view, [w * 0.37 + noise(i) * w * 0.52 + Math.sin(clock * 3 + i * 2) * 3, floor + 8 + noise(i + 30) * 18 + Math.cos(clock * 2.6 + i) * 2], 2.4, '#4f8fd8');
    text(view, name, w * 0.32, floor - 8, '#c9a7ff', 'left');
    // фотоны: волнистые штрихи, летящие к пластине
    const count = p.power * 2;
    for (let i = 0; i < count; i++) {
      const k = (clock * 0.55 + i / count) % 1;
      const target: P = [w * 0.38 + noise(i + 7) * w * 0.48, floor];
      const at = (s: number): P => [lamp[0] + (target[0] - lamp[0]) * s, lamp[1] + (target[1] - lamp[1]) * s];
      const length = Math.hypot(target[0] - lamp[0], target[1] - lamp[1]);
      const points: P[] = [];
      for (let j = 0; j <= 14; j++) {
        const s = Math.max(0, k - 0.09 + (0.09 * j) / 14);
        const [x, y] = at(s);
        const sway = Math.sin((s * length * 260) / p.nm * 1.2) * 4;
        points.push([x + (sway * (target[1] - lamp[1])) / length, y - (sway * (target[0] - lamp[0])) / length]);
      }
      curve(view, points, color, 2);
      if (E > 0) {
        // электрон вылетает из точки удара
        const since = (k + 0.55) % 1;
        const speed = Math.sqrt(E);
        const x = target[0] + (noise(i + 40) - 0.35) * since * speed * w * 0.12;
        const y = floor - since * speed * h * 0.26;
        if (y > 34) electron(view, [x, y], 4, '#7cc4ff');
      } else if (k > 0.9) glow(view, target, 12, '#ff8a7a', (1 - k) * 5);
    }
    // шкала энергии фотона против работы выхода
    const bar = { x: w * 0.06, y: h * 0.82, w: w * 0.88 };
    const full = 6.2; // эВ, фотон 200 нм
    panel(view, bar.x, bar.y, bar.w, 14, '#c9a7ff', 0.1);
    c.fillStyle = tint('#ffd97a', 0.8);
    c.beginPath();
    c.roundRect(bar.x, bar.y, (bar.w * photon(p.nm)) / full, 14, 7);
    c.fill();
    const edge = bar.x + (bar.w * work) / full;
    line(view, edge, bar.y - 7, edge, bar.y + 21, RED, 2.5);
    text(view, `выход ${ru(work)} эВ`, edge, bar.y - 12, RED);
    text(view, `фотон ${ru(photon(p.nm), 2)} эВ`, bar.x + bar.w, bar.y - 12, YELLOW, 'right');
    text(view, `${p.nm} нм`, lamp[0], lamp[1] + 34, '#dfe6f4');
    hint(view, 'Тяни вбок: меняется длина волны');
    finish(view, E > 0 ? `Электроны вылетают с энергией до ${ru(E, 2)} эВ` : 'Фотонам не хватает энергии, яркость не помогает');
  },

  judge(p, task) {
    const flies = escape(p.nm, p.metal) > 0;
    return judged(p.nm === task.target, 'Верно: это красная граница фотоэффекта.', flies ? 'Электроны вылетают, но волну можно взять длиннее.' : 'Волна слишком длинная: электроны не вылетают.');
  },
};

// ——— Цепная реакция ———

const NEUTRONS = 2.5; // в среднем на одно деление урана-235
/** Сколько новых делений даёт одно, если стержни забирают rods процентов нейтронов. */
export const multiply = (rods: number) => +(NEUTRONS * (1 - rods / 100)).toFixed(3);
export const fissions = (rods: number, generation: number) => 10 * Math.pow(multiply(rods), generation);

export const fission: Scene = {
  drag: true,
  alive: true,
  tap(view, p, _x, y): Values {
    return { ...p, rods: snap(((y - 40) / (view.h * 0.5)) * 90, 0, 90, 2) };
  },
  section: 'Кванты и ядро',
  nav: 'Цепная реакция',
  title: 'Реактор держит реакцию на грани',
  subtitle: 'Распавшееся ядро урана выпускает нейтроны, и они разбивают следующие. Стержни ловят лишние, чтобы реакция не разгонялась и не гасла.',
  params: [{ key: 'rods', label: 'Стержни забирают нейтронов', unit: '%', color: PURPLE, min: 0, max: 90, step: 2, value: 40 }],
  legend: [[GREEN, 'ядра урана'], [YELLOW, 'нейтроны'], [PURPLE, 'поглощающие стержни']],

  makeTask() {
    const k = pick([0.5, 0.8, 1, 1.2, 1.5, 2]);
    return {
      text: `Деление даёт в среднем 2,5 нейтрона. Сколько должны забирать стержни, чтобы коэффициент размножения был ${ru(k, 2)}?`,
      fixed: {},
      target: Math.round((1 - k / NEUTRONS) * 100),
      hint: `k=2{,}5\\,(1-x)`,
    };
  },

  formulas(p, task) {
    const law = `N_{n}=N_0k^{n}`;
    if (task) return [law];
    return [law, `k=2{,}5\\cdot(1-${n(p.rods / 100, 2)})=${yellow(n(multiply(p.rods), 2))}`];
  },

  duration: () => 8,

  draw(view, p, t, _task, clock = 0) {
    const [main, graph] = split(view, 0.64);
    const c = view.ctx;
    stage(view, '#0b1f22', '#050c0e', '#8ce99a');
    const k = multiply(p.rods);
    const phase = t > 0 ? t : clock % 8;
    const generation = Math.floor(phase);
    const s = phase % 1;
    panel(view, main.x, main.y, main.w, main.h, '#8ce99a', 0.05);
    // вода вокруг топлива: тёплое свечение там, где идёт реакция
    const water = c.createLinearGradient(0, main.y, 0, main.y + main.h);
    water.addColorStop(0, 'rgba(90,170,230,0.10)');
    water.addColorStop(1, `rgba(255,170,90,${Math.min(0.18, 0.04 + k * 0.05)})`);
    c.fillStyle = water;
    c.beginPath();
    c.roundRect(main.x, main.y, main.w, main.h, 12);
    c.fill();
    const cols = 9;
    const rows = 7;
    const cell = (i: number): P => [main.x + ((i % cols) + 0.5 + (noise(i) - 0.5) * 0.4) * (main.w / cols), main.y + (Math.floor(i / cols) + 0.5 + (noise(i + 50) - 0.5) * 0.4) * (main.h / rows)];
    const total = cols * rows;
    /** Ядра, делящиеся в поколении g. */
    const wave = (g: number) => Array.from({ length: Math.min(total, Math.round(3 * Math.pow(k, g))) }, (_, i) => Math.floor(noise(g * 97 + i * 13 + 3) * total));
    const now = wave(generation);
    const next = wave(generation + 1);
    for (let i = 0; i < total; i++) {
      const q = cell(i);
      const splitting = now.includes(i);
      if (splitting) {
        glow(view, q, 22 * (1 - s) + 6, '#ffd97a', 0.9 * (1 - s));
        for (const dir of [-1, 1]) ball(view, [q[0] + dir * s * 13, q[1] + dir * s * 7], 6, '#ffb08a');
      } else ball(view, q, 8, '#5fbf7a');
    }
    // нейтроны летят к ядрам следующего поколения; лишних ловят стержни
    next.forEach((i, j) => {
      if (!now.length) return;
      const from = cell(now[j % now.length]);
      const to = cell(i);
      const q: P = [from[0] + (to[0] - from[0]) * s, from[1] + (to[1] - from[1]) * s];
      line(view, q[0] - (to[0] - from[0]) * 0.06, q[1] - (to[1] - from[1]) * 0.06, q[0], q[1], tint('#ffd97a', 0.5), 2);
      dot(view, q, 3, YELLOW);
    });
    const depth = main.h * (0.08 + 0.9 * (p.rods / 90));
    for (const u of [2, 4.5, 7]) {
      const x = main.x + (main.w / cols) * u;
      c.fillStyle = gradient(view, x - 6, 0, x + 6, 0, [[0, '#4a3470'], [0.5, '#c9a7ff'], [1, '#3a2858']]);
      c.beginPath();
      c.roundRect(x - 6, main.y, 12, depth, [0, 0, 6, 6]);
      c.fill();
      for (let y = main.y + 12; y < main.y + depth - 4; y += 14) line(view, x - 6, y, x + 6, y, 'rgba(20,10,40,0.45)', 1);
      c.fillStyle = '#6b5a8f';
      c.fillRect(x - 9, main.y, 18, 5);
    }
    const top = Math.max(40, fissions(p.rods, 8) * 1.05);
    const at = plot(view, graph, [{ color: YELLOW, value: (g) => fissions(p.rods, g), width: 2.5 }], { xmax: 8, ymax: Math.min(top, 1600), x: 'поколение', y: 'делений' });
    mark(view, at(phase % 8, Math.min(top, 1600, fissions(p.rods, phase % 8))), RED);
    text(view, `k = ${ru(k, 2)}`, graph.x + graph.w - 12, graph.y + 16, YELLOW, 'right');
    hint(view, 'Тяни вверх и вниз: стержни входят и выходят');
    finish(view, Math.abs(k - 1) < 0.001 ? 'Реакция идёт ровно: так работает реактор' : k < 1 ? 'Реакция затухает' : 'Реакция разгоняется');
  },

  judge(p, task) {
    return judged(Math.abs(p.rods - task.target) <= 1, 'Верно.', p.rods > task.target ? 'Стержни забирают слишком много.' : 'Стержни забирают слишком мало.');
  },
};
