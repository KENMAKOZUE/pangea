// Графы: кёнигсбергские мосты и поиск кратчайшего пути.
import { line, text, type View } from '../draw.ts';
import { lang } from '../i18n.ts';
import { pick } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { YELLOW, curve, green, ring, yellow, type P } from './common.ts';
import { ball, glow, tint, wave } from './chem-art.ts';
import { caption } from './euclid.ts';
import { noise } from './sky.ts';
import { backdrop, motes, near, panel } from './themes.ts';

const LANDS = ['северный берег', 'южный берег', 'остров', 'восточный берег'];
/** Мосты между участками суши; восьмой — тот, которого в городе не было. */
export const BRIDGES: [number, number][] = [[0, 2], [0, 2], [1, 2], [1, 2], [0, 3], [1, 3], [2, 3], [0, 1]];

export const degree = (land: number, count: number) => BRIDGES.slice(0, count).filter((b) => b.includes(land)).length;

/** Путь по всем мостам по одному разу (или null): номера мостов и начальный участок. */
export function euler(count: number): { start: number; walk: number[] } | null {
  const search = (at: number, walk: number[]): number[] | null => {
    if (walk.length === count) return walk;
    for (let i = 0; i < count; i++) {
      const [a, b] = BRIDGES[i];
      if (walk.includes(i) || (a !== at && b !== at)) continue;
      const found = search(a === at ? b : a, [...walk, i]);
      if (found) return found;
    }
    return null;
  };
  for (let start = 0; start < 4; start++) {
    const walk = search(start, []);
    if (walk) return { start, walk };
  }
  return null;
}

const walked = (p: Values) => {
  const list: number[] = [];
  for (let i = 0; p[`w${i}`] && p[`w${i}`] <= 7 + p.extra; i++) list.push(p[`w${i}`] - 1);
  return list;
};

/** Где что лежит на карте. */
function map(view: View) {
  const { w, h } = view;
  const H = h - 40;
  const lands: P[] = [[w * 0.42, H * 0.1], [w * 0.42, H * 0.9], [w * 0.36, H * 0.5], [w * 0.84, H * 0.5]];
  const bridges: [P, P][] = [
    [[w * 0.24, H * 0.22], [w * 0.27, H * 0.41]], [[w * 0.44, H * 0.21], [w * 0.42, H * 0.4]],
    [[w * 0.27, H * 0.59], [w * 0.24, H * 0.78]], [[w * 0.42, H * 0.6], [w * 0.44, H * 0.79]],
    [[w * 0.68, H * 0.21], [w * 0.77, H * 0.38]], [[w * 0.77, H * 0.62], [w * 0.68, H * 0.79]],
    [[w * 0.55, H * 0.5], [w * 0.7, H * 0.5]], [[w * 0.1, H * 0.21], [w * 0.1, H * 0.79]],
  ];
  return { lands, bridges, H };
}

export const konigsberg: Scene = {
  alive: true,
  section: 'Графы',
  nav: 'Мосты Кёнигсберга',
  title: 'Семь мостов Кёнигсберга',
  subtitle: 'Нажми на участок суши, чтобы встать, потом на мосты. Можно ли пройти по каждому ровно один раз?',
  params: [{ key: 'extra', label: 'Построить восьмой мост', unit: '', color: YELLOW, min: 0, max: 1, step: 1, value: 0 }],
  legend: [[YELLOW, 'где ты стоишь'], ['#8ce99a', 'пройденный мост'], ['#5aa8e0', 'река Прегель']],

  makeTask() {
    return {
      text: 'Мэр построил восьмой мост. Теперь пройди по всем восьми мостам ровно по одному разу.',
      fixed: { extra: 1 },
      target: 8,
      hint: `\\text{начинай там, где к участку ведёт нечётное число мостов}`,
    };
  },

  solve: () => {
    const { walk } = euler(8)!;
    return Object.fromEntries(walk.map((b, i) => [`w${i}`, b + 1]));
  },

  formulas(p, task) {
    const law = [`\\text{правило Эйлера: путь есть,}`, `\\text{если нечётных участков }0\\text{ или }2`];
    if (task) return law;
    const count = 7 + p.extra;
    const degrees = [0, 1, 2, 3].map((land) => degree(land, count));
    return [...law, `\\text{мостов у участков: }${yellow(degrees.join(',\\;'))}`, `\\text{нечётных: }${green(degrees.filter((d) => d % 2).length)}`];
  },

  duration: (p) => Math.max(1, walked(p).length * 0.7),

  moves(p) {
    const walk = walked(p);
    const at = (p.at ?? 0) - 1;
    const count = 7 + p.extra;
    // пока ни один мост не пройден, место старта можно выбрать заново
    const list: { label: string; set: Values }[] = walk.length ? [] : LANDS.map((name, i) => ({ label: `Встать: ${name}`, set: { at: i + 1, start: i + 1 } }));
    if (at < 0) return list;
    for (let i = 0; i < count; i++) {
      const [u, v] = BRIDGES[i];
      if (walk.includes(i) || (u !== at && v !== at)) continue;
      const to = u === at ? v : u;
      list.push({ label: `Мост ${i + 1} → ${LANDS[to]}`, set: { [`w${walk.length}`]: i + 1, at: to + 1, start: p.start } });
    }
    return list;
  },

  status(p) {
    const walk = walked(p);
    const count = 7 + p.extra;
    if (walk.length === count) return 'Все мосты пройдены!';
    return p.at ? `${LANDS[p.at - 1]}: пройдено ${walk.length} из ${count}` : 'Выбери участок суши, где встать';
  },

  tap(view, p, x, y) {
    const { lands, bridges } = map(view);
    const walk = walked(p);
    const count = 7 + p.extra;
    const at = (p.at ?? 0) - 1;
    for (let i = 0; i < count; i++) {
      const [a, b] = bridges[i];
      const mid: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!near(mid, x, y, 24)) continue;
      const [u, v] = BRIDGES[i];
      if (at < 0 || walk.includes(i) || (u !== at && v !== at)) return null;
      return { [`w${walk.length}`]: i + 1, at: (u === at ? v : u) + 1, start: p.start };
    }
    if (walk.length) return null;
    let best = -1;
    let far = Infinity;
    lands.forEach(([lx, ly], i) => {
      const d = Math.hypot(lx - x, ly - y);
      if (d < far) { far = d; best = i; }
    });
    return { at: best + 1, start: best + 1 };
  },

  draw(view, p, t, _task, clock = 0) {
    const { w } = view;
    const { lands, bridges, H } = map(view);
    const c = view.ctx;
    backdrop(view, '#241c10', '#120e08', '#e0b060');
    // река с бегущими волнами
    c.fillStyle = 'rgba(70,140,200,0.34)';
    c.fillRect(0, H * 0.18, w, H * 0.64);
    for (let row = 0; row < 9; row++) {
      const y = H * (0.21 + row * 0.072);
      curve(view, Array.from({ length: 41 }, (_, i) => [(w * i) / 40, y + wave((w * i) / 40 + row * 40, clock * 0.8, 3)] as P), 'rgba(150,200,240,0.22)', 1.2);
    }
    // берега и остров
    const land = (points: P[], here: boolean) => {
      c.fillStyle = here ? '#6b5a2c' : '#4a3d24';
      c.strokeStyle = here ? YELLOW : '#8a7446';
      c.lineWidth = here ? 2.5 : 1.5;
      c.beginPath();
      for (const q of points) c.lineTo(...q);
      c.closePath();
      c.fill();
      c.stroke();
    };
    const at = (p.at ?? 0) - 1;
    land([[0, 0], [w * 0.66, 0], [w * 0.72, H * 0.2], [w * 0.5, H * 0.23], [w * 0.3, H * 0.2], [0, H * 0.24]], at === 0);
    land([[0, H], [w * 0.66, H], [w * 0.72, H * 0.8], [w * 0.5, H * 0.77], [w * 0.3, H * 0.8], [0, H * 0.76]], at === 1);
    land([[w * 0.2, H * 0.46], [w * 0.28, H * 0.39], [w * 0.48, H * 0.39], [w * 0.57, H * 0.5], [w * 0.48, H * 0.61], [w * 0.28, H * 0.61], [w * 0.2, H * 0.54]], at === 2);
    land([[w, H * 0.12], [w * 0.78, H * 0.34], [w * 0.68, H * 0.5], [w * 0.78, H * 0.66], [w, H * 0.88]], at === 3);
    // домики
    for (let i = 0; i < 22; i++) {
      const home = lands[i % 4];
      const x = home[0] + (noise(i + 41) - 0.5) * w * 0.2;
      const y = home[1] + (noise(i + 81) - 0.5) * H * 0.09;
      c.fillStyle = '#c8a878';
      c.fillRect(x - 4, y - 3, 8, 7);
      c.fillStyle = '#a8483a';
      c.beginPath();
      c.moveTo(x - 6, y - 3);
      c.lineTo(x, y - 9);
      c.lineTo(x + 6, y - 3);
      c.fill();
    }
    const walk = walked(p);
    const count = 7 + p.extra;
    const replay = t === 0 ? walk.length : t / 0.7;
    bridges.slice(0, count).forEach(([a, b], i) => {
      const order = walk.indexOf(i);
      const done = order >= 0 && order < replay;
      line(view, ...a, ...b, '#5c4526', 17);
      line(view, ...a, ...b, done ? '#4f9a62' : '#b08a52', 12);
      line(view, ...a, ...b, done ? '#bff0c8' : '#d8b880', 1.5, [3, 5]);
      const mid: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (done) {
        ball(view, mid, 9, '#8ce99a');
        text(view, String(order + 1), mid[0], mid[1] + 4, '#000');
      } else if (at >= 0 && BRIDGES[i].includes(at)) glow(view, mid, 18, '#ffd97a', 0.45 + 0.25 * Math.sin(clock * 4));
    });
    // путник
    if (at >= 0) {
      let spot = lands[at];
      if (t > 0 && walk.length) {
        let here = (p.start ?? 1) - 1;
        const k = Math.min(walk.length - 1, Math.floor(replay));
        for (let i = 0; i < k; i++) here = BRIDGES[walk[i]][0] === here ? BRIDGES[walk[i]][1] : BRIDGES[walk[i]][0];
        const [u] = BRIDGES[walk[k]];
        const [a, b] = bridges[walk[k]];
        const forward = u === here;
        const part = Math.min(1, replay - k);
        const from = forward ? a : b;
        const to = forward ? b : a;
        spot = replay >= walk.length ? lands[at] : [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
      }
      glow(view, spot, 26, '#ffd97a', 0.8);
      ball(view, [spot[0], spot[1] - 3 - Math.abs(Math.sin(clock * 5)) * 3], 7, '#ffd97a');
    }
    caption(view, walk.length === count ? 'Все мосты пройдены!' : at < 0 ? 'Нажми на берег или остров, чтобы встать' : `${LANDS[at]}: пройдено ${walk.length} из ${count}`);
  },

  judge(p, task) {
    const walk = walked(p);
    // в режиме одной попытки кнопки «Перезапустить» уже нет — предлагаем то, что можно сделать
    const advice = task.exam ? 'Попытка не засчитана, переходи к следующей задаче.' : task.single ? 'На сложном уровне попытка одна: нажми «Новая задача».' : 'Нажми «Перезапустить» и начни с другого места.';
    return walk.length === task.target
      ? { ok: true, message: 'Все мосты пройдены по одному разу.' }
      : { ok: false, message: `Пройдено ${walk.length} из ${task.target}. ${advice}` };
  },
};

const EDGES: [number, number][] = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8], [0, 4], [4, 8], [2, 4], [4, 6]];
const NODES = lang === 'en' ? 'ABCDEFGHI' : 'АБВГДЕЖЗИ';

export const weights = (city: number) => EDGES.map((_, i) => 1 + Math.floor(noise(city * 57 + i) * 9));

/** Алгоритм Дейкстры из вершины 0: расстояния, порядок обхода, откуда пришли. */
export function dijkstra(city: number) {
  const cost = weights(city);
  const dist = Array<number>(9).fill(Infinity);
  const from = Array<number>(9).fill(-1);
  const order: number[] = [];
  dist[0] = 0;
  while (order.length < 9) {
    let next = -1;
    for (let i = 0; i < 9; i++) if (!order.includes(i) && (next < 0 || dist[i] < dist[next])) next = i;
    order.push(next);
    EDGES.forEach(([a, b], i) => {
      if (a !== next && b !== next) return;
      const other = a === next ? b : a;
      if (dist[next] + cost[i] < dist[other]) {
        dist[other] = dist[next] + cost[i];
        from[other] = next;
      }
    });
  }
  return { dist, from, order };
}

export function route(city: number, to: number) {
  const { from } = dijkstra(city);
  const path = [to];
  while (path[0] !== 0) path.unshift(from[path[0]]);
  return path;
}

function junctions(view: View, city: number): P[] {
  const { w, h } = view;
  return Array.from({ length: 9 }, (_, i) => [
    w * (0.12 + 0.38 * (i % 3)) + (noise(city * 9 + i) - 0.5) * w * 0.1,
    (h - 60) * (0.14 + 0.37 * Math.floor(i / 3)) + 8 + (noise(city * 13 + i) - 0.5) * h * 0.07,
  ]);
}

export const shortest: Scene = {
  alive: true,
  section: 'Графы',
  nav: 'Кратчайший путь',
  title: 'Кратчайший путь по ночному городу',
  subtitle: 'Числа на дорогах — минуты. Нажми на перекрёсток, куда ехать. Алгоритм Дейкстры обходит город, начиная с ближайших.',
  params: [
    { key: 'city', label: 'Город', unit: '', color: YELLOW, min: 1, max: 6, step: 1, value: 1 },
    { key: 'to', label: 'Куда ехать (номер перекрёстка)', unit: '', color: YELLOW, min: 2, max: 9, step: 1, value: 9 },
    { key: 'ans', label: 'Твой ответ: минут', unit: '', color: '#8ce99a', min: 1, max: 40, step: 1, value: 1, taskOnly: true },
  ],
  legend: [[YELLOW, 'кратчайший путь'], ['#7cc4ff', 'уже обследовано'], ['#ff8a7a', 'старт А']],

  makeTask() {
    const city = pick([1, 2, 3, 4, 5, 6]);
    const to = pick([6, 8, 9]);
    return {
      text: `За сколько минут можно доехать из А в ${NODES[to - 1]}?`,
      fixed: { city, to },
      target: dijkstra(city).dist[to - 1],
      hint: `\\text{каждый раз бери ближайший необследованный перекрёсток}`,
    };
  },

  formulas(p, task) {
    const law = `d(v)=\\min\\big(d(v),\\,d(u)+w_{uv}\\big)`;
    if (task) return [law];
    return [law, `\\text{из А в ${NODES[p.to - 1]}: }${yellow(dijkstra(p.city).dist[p.to - 1])}\\,\\text{мин}`];
  },

  duration: () => 7,

  tap(view, p, x, y) {
    const i = junctions(view, p.city).findIndex((at) => near(at, x, y, 28));
    return i < 1 ? null : { to: i + 1 };
  },

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#0a1024', '#04060f', '#5f7dff');
    const at = junctions(view, p.city);
    // огни кварталов
    for (let i = 0; i < 90; i++) {
      const x = noise(i + 1200) * w;
      const y = noise(i + 1300) * (h - 60);
      view.ctx.fillStyle = tint('#ffd97a', 0.1 + 0.18 * Math.max(0, Math.sin(clock + i * 2)));
      view.ctx.fillRect(x, y, 3, 4);
    }
    const { dist, order } = dijkstra(p.city);
    const cost = weights(p.city);
    const seen = t === 0 ? (task ? 1 : 9) : Math.min(9, 1 + Math.floor(t / 0.55));
    const known = new Set(order.slice(0, seen));
    const path = route(p.city, p.to - 1);
    const found = !task ? seen === 9 : t >= 7;
    view.ctx.lineCap = 'round';
    EDGES.forEach(([a, b], i) => {
      line(view, ...at[a], ...at[b], '#1c2644', 9);
      const lit = known.has(a) && known.has(b);
      line(view, ...at[a], ...at[b], lit ? 'rgba(124,196,255,0.5)' : '#2c385e', 2);
    });
    if (found) {
      const points = path.map((i) => at[i]);
      curve(view, points, tint('#ffd97a', 0.3), 12);
      curve(view, points, YELLOW, 3.5);
      // машина едет по маршруту
      const along = ((clock * 0.9) % (path.length - 1 + 0.6));
      const k = Math.min(path.length - 2, Math.floor(along));
      const part = Math.min(1, along - k);
      const a = at[path[k]];
      const b = at[path[k + 1]];
      const car: P = [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
      glow(view, car, 26, '#fff2b0', 0.95);
      ball(view, car, 6, '#fff2b0');
    }
    view.ctx.lineCap = 'butt';
    EDGES.forEach(([a, b], i) => {
      const mid: P = [at[a][0] * 0.55 + at[b][0] * 0.45, at[a][1] * 0.55 + at[b][1] * 0.45];
      panel(view, mid[0] - 9, mid[1] - 9, 18, 18, '#0a1024', 0.95);
      text(view, String(cost[i]), mid[0], mid[1] + 4, '#cfd8ff');
    });
    at.forEach((q, i) => {
      const color = i === 0 ? '#ff8a7a' : i === p.to - 1 ? '#ffd97a' : known.has(i) ? '#7cc4ff' : '#4a5680';
      if (known.has(i) || i === p.to - 1) glow(view, q, 26, color, 0.4);
      ball(view, q, 12, color);
      if (i === p.to - 1) ring(view, q, 17 + Math.sin(clock * 4) * 2, YELLOW, 1.5);
      text(view, NODES[i], q[0], q[1] + 4, '#000');
      if (known.has(i) && !task) text(view, `${dist[i]}`, q[0] + 16, q[1] - 12, '#9cc8ff', 'left');
    });
    caption(view, found ? (task ? 'Маршрут найден' : `Из А в ${NODES[p.to - 1]}: ${dist[p.to - 1]} мин через ${path.map((i) => NODES[i]).join('→')}`) : t > 0 ? `Обследовано перекрёстков: ${seen}` : `Сколько ехать из А в ${NODES[p.to - 1]}?`);
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: ${task.target} минут.` }
      : { ok: false, message: p.ans < task.target ? 'Так быстро не доехать.' : 'Есть дорога короче.' };
  },
};
