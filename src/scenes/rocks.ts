// Круговорот горных пород, ледники и реки.
import { line, text, type View } from '../draw.ts';
import { pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, dot, vector, type P } from './common.ts';
import { ball, glow, tint } from './chem-art.ts';
import { cloud, conifer, fill, gradient, jagged, smooth, stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, snap, split, stage } from './kit.ts';
import { panel } from './themes.ts';
import { noise } from './sky.ts';

// ——— Круговорот горных пород ———

/** Остановки по кругу и то, что переводит в следующую. */
export const STATIONS: [name: string, example: string, color: string, next: string][] = [
  ['магма', 'расплав в глубине', '#ff6a2a', 'остывает и застывает'],
  ['магматические', 'гранит, базальт', '#8f97ab', 'разрушаются водой и ветром'],
  ['рыхлые осадки', 'песок, ил, ракушки', '#d8b46a', 'слёживаются и склеиваются'],
  ['осадочные', 'песчаник, известняк', '#b98a5a', 'сжимаются и греются'],
  ['метаморфические', 'мрамор, гнейс', '#9d7ac0', 'плавятся в глубине'],
];
export const KINDS = ['магматическая', 'осадочная', 'метаморфическая'];
const ROCKS: [name: string, kind: number][] = [['гранит', 1], ['базальт', 1], ['песчаник', 2], ['известняк', 2], ['мрамор', 3], ['гнейс', 3], ['обсидиан', 1], ['сланец кристаллический', 3], ['каменная соль', 2]];

/** Места остановок на круге. */
const ring5 = (w: number, h: number): P[] => Array.from({ length: 5 }, (_, i) => {
  const a = -Math.PI / 2 + (i / 5) * TAU;
  return [w / 2 + Math.cos(a) * w * 0.33, 32 + (h - 72) / 2 + Math.sin(a) * (h - 72) * 0.36];
});

function sample(view: View, kind: number, [x, y]: P, r: number) {
  const c = view.ctx;
  if (kind === 0) {
    glow(view, [x, y], r * 2.2, '#ff6a1f', 0.7);
    ball(view, [x, y], r, '#ff8a2a');
    // пузыри в расплаве
    for (let i = 0; i < 4; i++) dot(view, [x + (noise(i + 3) - 0.5) * r * 1.2, y + (noise(i + 8) - 0.5) * r * 1.1], r * (0.1 + noise(i) * 0.1), '#ffd070', 0.6);
    return;
  }
  const outline = Array.from({ length: 11 }, (_, i): P => {
    const a = (i / 10) * TAU;
    const size = r * (kind === 2 ? 1.05 : 0.88 + noise(kind * 31 + (i % 10)) * 0.3);
    return [x + Math.cos(a) * size, y + Math.sin(a) * size * 0.82];
  });
  c.save();
  fill(view, outline, ['', '#6f768a', '#a8854a', '#9c6f46', '#7d5f9e'][kind]);
  c.clip();
  if (kind === 1) for (let i = 0; i < 40; i++) dot(view, [x + (noise(i) - 0.5) * r * 2, y + (noise(i + 5) - 0.5) * r * 2], 1.5 + noise(i + 9) * 3, ['#dfe4ee', '#3b3f4c', '#e8b8a8'][i % 3]);
  if (kind === 2) for (let i = 0; i < 60; i++) dot(view, [x + (noise(i) - 0.5) * r * 2, y + (noise(i + 5) - 0.5) * r * 1.6], 2.2, i % 2 ? '#f0d48e' : '#c59a50');
  if (kind === 3) for (let i = -3; i <= 3; i++) stroke(view, jagged([[x - r * 1.2, y + i * r * 0.28], [x + r * 1.2, y + i * r * 0.28]], 3, i * 7), i % 2 ? '#c9a070' : '#6d4a30', r * 0.11);
  if (kind === 4) for (let i = -3; i <= 3; i++) stroke(view, smooth([[x - r * 1.2, y + i * r * 0.3], [x - r * 0.3, y + i * r * 0.3 - r * 0.25], [x + r * 0.4, y + i * r * 0.3 + r * 0.2], [x + r * 1.2, y + i * r * 0.3]]), i % 2 ? '#e8dcf4' : '#4c3668', r * 0.09);
  // свет сверху слева и тень снизу справа: камень выглядит объёмным
  const light = c.createLinearGradient(x - r, y - r, x + r, y + r);
  light.addColorStop(0, 'rgba(255,255,255,0.22)');
  light.addColorStop(0.5, 'rgba(255,255,255,0)');
  light.addColorStop(1, 'rgba(0,0,0,0.4)');
  c.fillStyle = light;
  c.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6);
  c.restore();
  stroke(view, outline, 'rgba(255,255,255,0.45)', 1.5);
}

export const rockcycle: Scene = {
  alive: true,
  tap(view, p, x, y): Values | null {
    const found = ring5(view.w, view.h).findIndex(([px, py]) => Math.hypot(px - x, py - y) < 40);
    return found < 0 ? null : { ...p, at: found + 1 };
  },
  section: 'Земля',
  nav: 'Горные породы',
  title: 'Как один камень становится другим',
  subtitle: 'Магма застывает в камень, камень рассыпается в песок, песок снова слёживается, а в глубине всё перекристаллизуется и плавится.',
  params: [
    { key: 'at', label: 'Где сейчас вещество: шаг по кругу', unit: '', color: YELLOW, min: 1, max: 5, step: 1, value: 1 },
    { key: 'ans', label: 'Твой ответ: 1 магматическая, 2 осадочная, 3 метаморфическая', unit: '', color: RED, min: 1, max: 3, step: 1, value: 1, taskOnly: true },
  ],
  legend: [[RED, 'расплав'], [YELLOW, 'путь вещества'], [PURPLE, 'перекристаллизация']],

  makeTask() {
    const [name, kind] = pick(ROCKS);
    return {
      text: `К какому классу горных пород относится ${name}?`,
      fixed: {},
      target: kind,
      hint: `\\text{из расплава, из осадка или переделана жаром и давлением?}`,
    };
  },

  formulas(p, task) {
    if (task) return [`\\text{три класса: по тому, как порода родилась}`];
    const [from, , , how] = STATIONS[p.at - 1];
    return [`\\text{${from}}\\;\\to\\;\\text{${STATIONS[p.at % 5][0]}}`, `\\text{${how}}`];
  },

  duration: () => 10,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    stage(view, '#1b1420', '#0c0809', '#ffa45c');
    const places = ring5(w, h);
    const centre: P = [w / 2, 32 + (h - 72) / 2];
    const r = Math.max(17, Math.min(40, Math.min(w, h) * 0.07));
    const path = (i: number, s: number): P => {
      const a = -Math.PI / 2 + ((i + s) / 5) * TAU;
      return [centre[0] + Math.cos(a) * w * 0.33, centre[1] + Math.sin(a) * (h - 72) * 0.36];
    };
    const current = t > 0 ? Math.floor((t / 2) % 5) : p.at - 1;
    const s = t > 0 ? (t / 2) % 1 : 0;
    for (let i = 0; i < 5; i++) {
      const points = Array.from({ length: 24 }, (_, k) => path(i, 0.16 + (k / 23) * 0.68));
      const active = i === current;
      stroke(view, points, active ? '#ffd97a' : 'rgba(255,255,255,0.25)', active ? 3 : 2, [7, 8], -clock * (active ? 30 : 8));
      vector(view, points[points.length - 2], path(i, 0.86), active ? '#ffd97a' : 'rgba(255,255,255,0.4)');
    }
    places.forEach((q, i) => {
      if (i === current) glow(view, q, r * 2.4, '#ffd97a', 0.3);
      sample(view, i, q, r);
      text(view, STATIONS[i][0], q[0], q[1] + r + 16, i === current ? '#ffd97a' : '#f0e8ee');
      if (w >= 560) text(view, STATIONS[i][1], q[0], q[1] + r + 31, '#b8a8b4');
    });
    if (t > 0) sample(view, s < 0.5 ? current : (current + 1) % 5, path(current, s), r * 0.6);
    if (w >= 560) text(view, STATIONS[current][3], centre[0], centre[1] + 4, '#ffd97a');
    hint(view, 'Нажми на камень или запусти путь по кругу');
    finish(view, task ? 'Определи класс породы' : `${STATIONS[current][0]}: ${STATIONS[current][3]}`);
  },

  judge(p, task) {
    return judged(p.ans === task.target, `Верно: порода ${KINDS[task.target - 1]}.`, 'Это другой класс. Вспомни, как порода образуется.');
  },
};

// ——— Ледники ———

export const HEAD = 3600; // верх ледника, м
const LINE = 2800; // граница снега сегодня, м
/** Высота, где за год выпадает столько же снега, сколько тает. warming — градусы, snow — проценты. */
export const snowline = (warming: number, snow: number) => LINE + 150 * warming - 3 * (snow - 100);
/** Конец ледника: ниже снеговой границы он спускается примерно на столько же, на сколько поднимается выше. */
export const terminus = (warming: number, snow: number) => clamp(2 * snowline(warming, snow) - HEAD, 800, HEAD);

export const glaciers: Scene = {
  drag: true,
  alive: true,
  tap(view, p, _x, y): Values {
    const altitude = 800 + ((view.h - 40 - y) / (view.h - 80)) * 3000;
    return { ...p, warm: snap((altitude - LINE) / 150, -3, 4, 0.5) };
  },
  section: 'Земля',
  nav: 'Ледники',
  title: 'Река из льда',
  subtitle: 'Выше снеговой границы снег копится и давит в лёд, ниже лёд тает. Потеплело — граница ползёт вверх, и ледник отступает.',
  params: [
    { key: 'warm', label: 'Изменение температуры', unit: '°C', color: RED, min: -3, max: 4, step: 0.5, value: 0 },
    { key: 'snow', label: 'Снегопады', unit: '%', color: BLUE, min: 60, max: 140, step: 10, value: 100 },
  ],
  legend: [[BLUE, 'лёд'], [RED, 'снеговая граница'], [GREEN, 'долина']],

  makeTask() {
    const warm = pick([-2, -1, 1, 1.5, 2, 3]);
    const end = terminus(warm, 100);
    return {
      text: `Снегопады обычные. При каком изменении температуры конец ледника окажется на высоте ${end} м?`,
      fixed: { snow: 100 },
      target: warm,
      hint: `\\text{граница: }+150\\,\\text{м на градус; конец ледника сдвигается вдвое дальше}`,
    };
  },

  formulas(p, task) {
    const law = `h_{\\text{конца}}=2h_{\\text{гр}}-h_{\\text{верха}}`;
    if (task) return [law];
    return [law, `2\\cdot ${snowline(p.warm, p.snow)}-${HEAD}=${terminus(p.warm, p.snow)}\\,\\text{м}`];
  },

  duration: () => 6,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    stage(view, '#22406e', '#6d8cb8', '#dbeaff');
    const y = (alt: number) => h - 40 - ((alt - 800) / 3000) * (h - 80);
    /** Дно долины: высота по горизонтали. */
    const slope = (x: number) => HEAD - (HEAD - 900) * Math.pow(clamp((x - w * 0.12) / (w * 0.82), 0, 1), 0.85);
    fill(view, jagged([[0, h], [0, y(3000)], [w * 0.2, y(3750)], [w * 0.42, y(2900)], [w * 0.62, y(3150)], [w * 0.85, y(2200)], [w, y(2500)], [w, h]], 26, 9), 'rgba(40,60,100,0.6)');
    for (let i = 0; i < 3; i++) cloud(view, ((clock * 6 + i * w * 0.38) % (w + 120)) - 60, y(3550) + i * 9, 13, '#f2f6ff', '#b9c8e4');
    const ground: P[] = [[0, y(HEAD - 250)], [w * 0.06, y(3750)], [w * 0.12, y(HEAD)]];
    for (let i = 0; i <= 40; i++) {
      const x = w * 0.12 + (w * 0.88 * i) / 40;
      ground.push([x, y(slope(x))]);
    }
    fill(view, [[0, h], ...ground, [w, h]], gradient(view, 0, y(3600), 0, h, [[0, '#6a5f62'], [0.6, '#5a4a40'], [1, '#2e2622']]));
    // снег на вершине
    fill(view, [[w * 0.03, y(3550)], [w * 0.06, y(3750)], [w * 0.105, y(3620)], [w * 0.075, y(3600)], [w * 0.055, y(3520)]], '#f4f8ff');
    const now = terminus(p.warm, p.snow);
    const shown = t > 0 ? HEAD - 1600 + (now - (HEAD - 1600)) * (1 - Math.exp(-t / 1.4)) : now;
    const end = w * 0.12 + w * 0.82 * Math.pow((HEAD - shown) / (HEAD - 900), 1 / 0.85);
    const ice: P[] = [];
    const bed: P[] = [];
    for (let i = 0; i <= 30; i++) {
      const s = i / 30;
      const x = w * 0.12 + (end - w * 0.12) * s;
      // у вершины лёд тонкий и плавно набирает толщину: без «стенки» в начале
      const ramp = Math.min(1, s / 0.18);
      const thick = (h - 80) * 0.095 * Math.sqrt(Math.max(0, 1 - s * s * s)) * ramp * (2 - ramp);
      bed.push([x, y(slope(x)) + 1]);
      ice.push([x, y(slope(x)) - thick]);
    }
    if (end > w * 0.12 + 4) {
      fill(view, [...ice, ...[...bed].reverse()], gradient(view, w * 0.12, y(HEAD), end, y(shown), [[0, '#f6fbff'], [0.55, '#bfe4ff'], [1, '#7fb4dc']]));
      stroke(view, ice, '#ffffff', 2);
      // трещины ползут вниз
      for (let i = 0; i < 9; i++) {
        const k = Math.floor(((i / 9 + clock * 0.02) % 1) * 29);
        stroke(view, [[ice[k][0], ice[k][1] + 2], [ice[k][0] - 3, ice[k][1] + 12]], 'rgba(60,110,160,0.6)', 1.6);
      }
      // талая вода
      const river: P[] = [[end, y(shown)]];
      for (let x = end + 16; x < w + 16; x += 16) river.push([x, y(slope(x)) + 1 + Math.sin(x * 0.08) * 1.5]);
      stroke(view, river, '#4aa3f0', 3.5);
      stroke(view, river, 'rgba(255,255,255,0.7)', 1.2, [5, 14], -clock * 30);
    }
    // озеро талой воды и камни, которые ледник оставил позади
    if (end > w * 0.12 + 4) {
      const lakeY = y(shown) + 3;
      glow(view, [end + 8, lakeY], 26, '#7cc4ff', 0.25);
      for (let i = 0; i < 7; i++) dot(view, [end + 10 + i * 6 + noise(i) * 4, y(slope(end + 10 + i * 6)) - 1], 2 + noise(i + 2) * 2, '#8a8078', 0.9);
    }
    // где ледник доходит сегодня
    const today = w * 0.12 + w * 0.82 * Math.pow((HEAD - terminus(0, 100)) / (HEAD - 900), 1 / 0.85);
    const ty = y(terminus(0, 100));
    line(view, today, ty - 46, today, ty - 6, '#ffd97a', 1.5, [4, 3]);
    text(view, 'конец сегодня', today, ty - 52, '#ffe9a8');
    for (let i = 0; i < 26; i++) {
      const x = w * (0.45 + noise(i) * 0.55);
      if (x > end + 20 && slope(x) < 2300) conifer(view, x, y(slope(x)) + 2, 12 + noise(i + 3) * 12, '#24543a');
    }
    const snowY = y(snowline(p.warm, p.snow));
    line(view, 8, snowY, w - 8, snowY, '#ff8a7a', 1.8, [8, 6]);
    text(view, `снеговая граница ${snowline(p.warm, p.snow)} м`, w - 12, snowY - 7, '#ffd0c8', 'right');
    for (let i = 0; i < Math.round(p.snow / 4); i++) {
      const fx = noise(i + 60) * w * 0.55 + Math.sin(clock + i) * 6;
      const fy = 30 + ((noise(i + 90) + clock * 0.06) % 1) * Math.max(10, snowY - 36);
      dot(view, [fx, fy], 1.6, '#ffffff', 0.85);
    }
    hint(view, 'Тяни вверх и вниз: климат теплее или холоднее');
    finish(view, task ? `Изменение температуры: ${ru(p.warm)} °C` : `Конец ледника на высоте ${now} м`);
  },

  judge(p, task) {
    return judged(p.warm === task.target, `Верно: ${ru(task.target)} °C.`, p.warm > task.target ? 'Слишком тепло: ледник короче нужного.' : 'Слишком холодно: ледник длиннее нужного.');
  },
};

// ——— Реки ———

/** Насколько вырос изгиб к возрасту age (0..100): после 80 перешеек прорывается. */
export const bend = (age: number) => (age < 80 ? 0.15 + (age / 80) * 0.85 : 0.15);
export const oxbow = (age: number) => age >= 80;

export const rivers: Scene = {
  drag: true,
  alive: true,
  tap(view, p, x): Values {
    return { ...p, age: snap((x / view.w) * 100, 0, 100, 5) };
  },
  section: 'Земля',
  nav: 'Реки',
  title: 'Почему реки петляют',
  subtitle: 'Снаружи поворота вода быстрее и подмывает берег, внутри медленнее и оставляет песок. Петля растёт, пока река не прорвёт перешеек.',
  params: [
    { key: 'age', label: 'Возраст изгиба', unit: '', color: YELLOW, min: 0, max: 100, step: 5, value: 45 },
    { key: 'ans', label: 'Твой ответ: 1 внешний берег, 2 внутренний', unit: '', color: RED, min: 1, max: 2, step: 1, value: 1, taskOnly: true },
  ],
  legend: [[BLUE, 'вода'], [RED, 'размыв'], [YELLOW, 'песок']],

  makeTask() {
    const erode = pick([true, false]);
    return {
      text: erode ? 'Какой берег поворота река размывает?' : 'На каком берегу поворота река оставляет песок?',
      fixed: { age: 50 },
      target: erode ? 1 : 2,
      hint: `\\text{где вода в повороте быстрее?}`,
    };
  },

  formulas(p, task) {
    if (task) return [`\\text{быстрая вода уносит, медленная роняет}`];
    return [oxbow(p.age) ? `\\text{перешеек прорван: осталась старица}` : `\\text{снаружи размыв, внутри песок}`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const [map, cut] = split(view, 0.66);
    const c = view.ctx;
    stage(view, '#22432c', '#122617', '#8ce99a');
    const age = t > 0 ? p.age * Math.min(1, t / 7) : p.age;
    const k = bend(age);
    for (let i = 0; i < 90; i++) {
      const q: P = [noise(i) * w, noise(i + 33) * h];
      dot(view, q, 6 + noise(i + 7) * 12, i % 2 ? '#2f5c38' : '#284f30', 0.55);
    }
    const mid = map.y + map.h * 0.62;
    const cx = map.x + map.w / 2;
    const reach = Math.min(map.h * 0.46, map.w * 0.4);
    const wide = Math.max(12, Math.min(26, map.h * 0.07));
    // петля: чем старше, тем круче и уже перешеек
    const loop = (g: number): P[] => smooth([
      [map.x - 10, mid], [map.x + map.w * 0.16, mid + 6],
      [cx - reach * (0.32 - 0.14 * g), mid - reach * 0.12 * g],
      [cx - reach * 0.72 * g, mid - reach * 0.66 * g], [cx - reach * 0.3 * g, mid - reach * 1.12 * g],
      [cx + reach * 0.3 * g, mid - reach * 1.12 * g], [cx + reach * 0.72 * g, mid - reach * 0.66 * g],
      [cx + reach * (0.32 - 0.14 * g), mid - reach * 0.12 * g],
      [map.x + map.w * 0.84, mid + 6], [map.x + map.w + 10, mid],
    ], 14);
    const water = (points: P[], alpha = 1, flow = true) => {
      // русло не заходит под панель разреза
      c.save();
      c.beginPath();
      c.rect(map.x - 20, 0, map.w + 20 - 8, h);
      c.clip();
      stroke(view, points, `rgba(190,160,100,${alpha})`, wide + 8);
      stroke(view, points, `rgba(52,128,205,${alpha})`, wide);
      stroke(view, points, `rgba(110,185,245,${alpha * 0.8})`, wide * 0.45);
      if (flow) stroke(view, points, 'rgba(235,248,255,0.8)', 2, [6, 18], -clock * 36);
      c.restore();
    };
    let course: P[];
    if (oxbow(age)) {
      const old = loop(1).filter(([, py]) => py < mid - reach * 0.26);
      water(old, 1 - (age - 80) / 60, false);
      course = loop(0.15);
      water(course);
      text(view, 'старица', cx, mid - reach * 1.12 - wide - 6, '#cfe8ff');
    } else {
      course = loop(k);
      water(course);
      const top: P = [cx, mid - reach * 1.12 * k];
      // песчаная коса: полоса по внутреннему берегу, вдоль самой воды
      const centre: P = [cx, mid - reach * 0.6 * k];
      const bendPart = course.filter(([, py]) => py < mid - reach * 0.6 * k + reach * 0.15 * k);
      const shift = (q: P, dist: number): P => {
        const dx = centre[0] - q[0];
        const dy = centre[1] - q[1];
        const d = Math.hypot(dx, dy) || 1;
        return [q[0] + (dx / d) * dist, q[1] + (dy / d) * dist];
      };
      if (bendPart.length > 3 && k > 0.2) {
        const inner = bendPart.map((q) => shift(q, wide * 0.6));
        const edge = bendPart.map((q) => shift(q, wide * (0.6 + 0.75 * k)));
        fill(view, [...inner, ...[...edge].reverse()], 'rgba(232,205,133,0.95)');
        stroke(view, edge, 'rgba(255,240,190,0.6)', 1.5);
        inner.forEach((q, i) => {
          if (i % 2) return;
          const s = shift(q, wide * 0.35 * (0.4 + noise(i)));
          dot(view, [s[0] + (noise(i + 4) - 0.5) * 3, s[1] + (noise(i + 9) - 0.5) * 3], 1.3, '#b8985a', 0.7);
        });
      }
      const outer = course.filter(([, py]) => py < mid - reach * 0.6 * k).map(([px, py]): P => {
        const dx = px - cx;
        const dy = py - (mid - reach * 0.6 * k);
        const d = Math.hypot(dx, dy) || 1;
        return [px + (dx / d) * (wide * 0.62), py + (dy / d) * (wide * 0.62)];
      });
      if (outer.length > 1 && k > 0.25) {
        stroke(view, outer, '#ff8a7a', 4);
        vector(view, [top[0], top[1] - wide], [top[0], top[1] - wide - 24], '#ff8a7a');
      }
      if (!task && k > 0.35) {
        text(view, 'размыв', top[0] + 36, top[1] - wide - 14, '#ffc0b4');
        text(view, 'песок', cx, mid - reach * 0.6 * k + wide * 1.9, '#ffe9a8');
      }
    }
    // разрез русла на повороте
    panel(view, cut.x, cut.y, cut.w, cut.h, '#7cc4ff', 0.12);
    const bank = cut.y + cut.h * 0.34;
    const deep = cut.h * 0.34;
    const left = cut.x + 14;
    const right = cut.x + cut.w - 14;
    const span = right - left;
    const bed = smooth([[left, bank], [left + span * 0.12, bank + deep * (0.5 + 0.5 * k)], [left + span * 0.3, bank + deep * (0.6 + 0.4 * k)], [left + span * 0.65, bank + deep * (0.55 - 0.3 * k)], [right, bank]]);
    fill(view, [[left, bank], ...bed, [right, bank], [right, cut.y + cut.h - 8], [left, cut.y + cut.h - 8]], '#5a4632');
    fill(view, bed, gradient(view, 0, bank, 0, bank + deep, [[0, '#6cbcf5'], [1, '#1f5f9e']]));
    // песок оседает на пологом внутреннем берегу под водой
    const sandBed = bed.filter(([bx]) => bx >= left + span * 0.5);
    const sandTop = sandBed.map(([bx, by]): P => [bx, Math.max(bank, by - deep * 0.42 * k * ((bx - left - span * 0.5) / (span * 0.5)) ** 0.7)]);
    fill(view, [...sandBed, ...[...sandTop].reverse()], gradient(view, 0, bank, 0, bank + deep, [[0, '#f0d9a0'], [1, '#c9a560']]));
    stroke(view, sandTop, 'rgba(255,245,200,0.7)', 1.5);
    for (let i = 0; i < 14; i++) {
      const q = sandBed[Math.floor(noise(i + 3) * (sandBed.length - 1))];
      dot(view, [q[0] + (noise(i) - 0.5) * 6, q[1] - 3 - noise(i + 7) * 8], 1.2, '#a8884a', 0.6);
    }
    // размыв слева: крутой подмытый обрыв
    stroke(view, [[left, bank], [left + 2, bank + deep * 0.55 * (0.5 + 0.5 * k)]], '#ff8a7a', 2.5);
    vector(view, [left + span * 0.22, bank - 14], [left + span * 0.22 + span * 0.24, bank - 14], '#cfe8ff');
    text(view, 'внешний', left, cut.y + cut.h - 16, '#ffc0b4', 'left');
    text(view, 'внутренний', right, cut.y + cut.h - 16, '#ffe9a8', 'right');
    if (cut.h > 150) text(view, 'разрез на повороте', cut.x + cut.w / 2, cut.y + 18, '#dfe6f4');
    hint(view, 'Тяни вбок: состарь изгиб');
    finish(view, task ? 'Подумай о скорости воды' : oxbow(age) ? 'Река спрямила путь, петля стала озером' : 'Петля растёт наружу');
  },

  judge(p, task) {
    return judged(p.ans === task.target, task.target === 1 ? 'Верно: снаружи вода быстрее и подмывает берег.' : 'Верно: внутри вода медленнее и роняет песок.', 'Не то: подумай, на какой стороне изгиба вода течёт быстрее и что она тогда делает с берегом.');
  },
};
