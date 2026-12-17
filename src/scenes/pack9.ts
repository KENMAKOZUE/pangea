// Девятая пачка: Земля и человек. Циркуляция атмосферы, Кориолис, спираль Экмана, эпицентр, почва, циклы Миланковича,
// проекция Меркатора, часовые пояса, шкала Мооса, давление, ИМТ, рычаги тела, цветовое зрение, сон.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, blue, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, split, stage, type Rect } from './kit.ts';
import { slab } from './pack2.ts';

const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const fullBox = (view: { w: number; h: number }): Rect => ({ x: 12, y: 28, w: view.w - 24, h: view.h - 68 });
const rad = (d: number) => (d * Math.PI) / 180;

// ——— Циркуляция атмосферы ———

const band = (lat: number) => (lat < 30 ? 0 : lat < 60 ? 1 : 2);
const WIND = ['пассаты (северо-восточные)', 'западные ветры (юго-западные)', 'полярные восточные ветры'];

export const circulation: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Циркуляция атмосферы',
  title: 'Три ячейки циркуляции',
  subtitle: 'Тёплый воздух поднимается у экватора и опускается около 30-й параллели. Так возникают три ячейки в каждом полушарии, а вместе с вращением Земли они задают пассаты, западные и полярные ветры.',
  params: [{ key: 'lat', label: 'Широта (северное полушарие)', unit: '°', color: YELLOW, min: 5, max: 85, step: 5, value: 15 }],
  legend: [[YELLOW, 'выбранная широта'], [BLUE, 'ветер у поверхности']],

  makeTask() {
    const b = pick([0, 1, 2]);
    return { text: `Найди широту, где у поверхности господствуют ${WIND[b]}.`, fixed: {}, target: b, hint: `0^\\circ\\text{–}30^\\circ,\\;30^\\circ\\text{–}60^\\circ,\\;60^\\circ\\text{–}90^\\circ` };
  },

  formulas(p, task) {
    const law = `\\text{ячейка Хэдли}\\;0^\\circ\\text{–}30^\\circ,\\;\\text{Феррела}\\;30^\\circ\\text{–}60^\\circ,\\;\\text{полярная}\\;60^\\circ\\text{–}90^\\circ`;
    if (task) return [law];
    return [law, `\\varphi=${yellow(n(p.lat, 0))}^\\circ`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const x0 = 40;
    const x1 = view.w - 40;
    const k = view.h < 400 ? 0.6 : 1;
    const y = view.h < 400 ? 150 : view.h / 2 + 30;
    const X = (lat: number) => x0 + (lat / 90) * (x1 - x0);
    const cells: [number, number, string][] = [[0, 30, '#ff8a7a'], [30, 60, '#ffd36a'], [60, 90, '#7cc4ff']];
    for (const [a, b, col] of cells) {
      slab(view, X(a) + 2, y - 120 * k, X(b) - X(a) - 4, 130 * k, 'rgba(255,255,255,0.05)', 10);
      const rising = a === 0 || a === 60;
      const mid = (X(a) + X(b)) / 2;
      const dir = a === 30 ? -1 : 1;
      vector(view, [X(a) + 20, y - 24 * k], [X(b) - 20, y - 24 * k], col, '');
      vector(view, [X(b) - 20, y - 100 * k], [X(a) + 20, y - 100 * k], col, '');
      text(view, a === 0 ? 'Хэдли' : a === 30 ? 'Феррела' : 'полярная', mid, y - 130 * k, col);
      void rising;
      void dir;
    }
    for (const lat of [0, 30, 60, 90]) {
      line(view, X(lat), y - 120 * k, X(lat), y + 14 * k, 'rgba(255,255,255,0.25)', 1, [4, 4]);
      text(view, `${lat}°`, X(lat), y + 32 * k, '#c9d2e8');
    }
    const b = band(p.lat);
    const dirs = [-1, 1, -1];
    const wx = X(p.lat);
    vector(view, [wx - 24 * dirs[b], y + 62 * k], [wx + 24 * dirs[b], y + 62 * k], BLUE, '');
    dot(view, [wx, y - 62 * k], 7, YELLOW);
    line(view, wx, y - 120 * k, wx, y + 14 * k, YELLOW, 2);
    if (task) text(view, WIND[b], view.w / 2, y + 96 * k, BLUE);
    text(view, 'экватор', x0, 56, '#c9d2e8', 'left');
    text(view, 'полюс', x1, 56, '#c9d2e8', 'right');
    hint(view, 'Стрелки вверху — движение воздуха на высоте, внизу — у поверхности');
    finish(view, task ? 'Найди нужную широту' : `На широте ${p.lat}°: ${WIND[b]}`);
  },

  judge(p, task) {
    const ok = band(p.lat) === task.target;
    return judged(ok, `Верно: ${WIND[task.target]}.`, `На этой широте: ${WIND[band(p.lat)]}.`);
  },
};

// ——— Сила Кориолиса ———

const OMEGA = 7.292e-5;
const shift = (lat: number, v: number, L = 1000e3) => (OMEGA * Math.sin(rad(lat)) * L * L) / v / 1000;

export const coriolis: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Сила Кориолиса',
  title: 'Куда сносит траекторию',
  subtitle: 'Земля вращается, и всё, что летит над ней, отклоняется вправо в северном полушарии и влево в южном. У экватора отклонения нет, на полюсе оно наибольшее.',
  params: [
    { key: 'lat', label: 'Широта', unit: '°', color: YELLOW, min: 0, max: 90, step: 10, value: 50 },
    { key: 'v', label: 'Скорость полёта', unit: 'м/с', color: BLUE, min: 100, max: 300, step: 50, value: 200 },
  ],
  legend: [[BLUE, 'прямой путь'], [RED, 'настоящая траектория']],

  makeTask() {
    const lat = pick([30, 40, 50, 60, 70, 80]);
    return { text: `Снаряд летит на север 1000 км со скоростью 200 м/с и отклоняется на ${ru(shift(lat, 200), 0)} км. На какой широте это происходит?`, fixed: { v: 200 }, target: lat, hint: `d=\\dfrac{\\Omega\\,L^{2}\\sin\\varphi}{v}` };
  },

  formulas(p, task) {
    const law = `d=\\dfrac{\\Omega\\,L^{2}\\sin\\varphi}{v}`;
    if (task) return [law];
    return [law, `d=${yellow(n(shift(p.lat, p.v), 0))}\\,\\text{км}\\quad(L=1000\\,\\text{км})`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const x0 = view.w / 2 - 60;
    const yb = view.h - 80;
    const yt = 70;
    const d = shift(p.lat, p.v);
    const scale = Math.min(180, view.w / 2 - 70) / 600;
    line(view, x0, yb, x0, yt, BLUE, 2, [6, 5]);
    const pts: P[] = [];
    for (let i = 0; i <= 30; i++) {
      const f = i / 30;
      pts.push([x0 + d * f * f * scale, yb - f * (yb - yt)]);
    }
    stroke(view, pts, RED, 3);
    dot(view, pts[pts.length - 1], 6, RED);
    dot(view, [x0, yb], 5, '#fff');
    line(view, x0, yt - 10, x0 + d * scale, yt - 10, YELLOW, 2);
    text(view, `смещение ${ru(d, 0)} км`, x0 + (d * scale) / 2, yt - 22, YELLOW);
    text(view, 'север', x0 - 8, yt + 4, '#c9d2e8', 'right');
    hint(view, 'В северном полушарии снаряд уходит вправо от направления полёта');
    finish(view, task ? 'Подбери широту' : `Смещение на 1000 км: ${ru(d, 0)} км`);
  },

  judge(p, task) {
    const ok = Math.round(p.lat) === task.target;
    return judged(ok, `Верно: ${task.target}°.`, p.lat > task.target ? 'Смещение было бы больше: широта меньше.' : 'Смещение было бы меньше: широта больше.');
  },
};

// ——— Спираль Экмана ———

export const ekman: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Океанские течения',
  title: 'Как ветер двигает воду',
  subtitle: 'Ветер тянет поверхность океана, а сила Кориолиса поворачивает каждый нижний слой всё сильнее вправо. Течение слабеет с глубиной и на какой-то глубине идёт против поверхностного.',
  params: [
    { key: 'z', label: 'Глубина', unit: 'м', color: YELLOW, min: 0, max: 200, step: 5, value: 40 },
    { key: 'D', label: 'Глубина трения', unit: 'м', color: BLUE, min: 20, max: 60, step: 10, value: 40 },
  ],
  legend: [[YELLOW, 'течение на глубине'], [BLUE, 'поверхностное течение']],

  makeTask() {
    const D = pick([20, 30, 40, 50, 60]);
    return { text: `Глубина трения равна ${D} м. Найди глубину, на которой течение направлено против поверхностного. Подбери с шагом 5 м.`, fixed: { D }, target: Math.PI * D, hint: `\\alpha=\\dfrac{z}{D}=\\pi` };
  },

  formulas(p, task) {
    const law = `v(z)=v_0\\,e^{-z/D},\\qquad \\alpha=\\dfrac{z}{D}`;
    if (task) return [law];
    return [law, `v=${yellow(n(100 * Math.exp(-p.z / p.D), 0))}\\%\\,v_0,\\;\\alpha=${blue(n(((p.z / p.D) * 180) / Math.PI, 0))}^\\circ`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0f2a44', '#06101c', '#7cc4ff');
    const cx = view.w / 2;
    const cy = view.h / 2 + 10;
    const R = Math.min(view.w, view.h) * 0.3;
    for (let z = 0; z <= p.z + 0.1; z += 5) {
      const a = z / p.D;
      const L = R * Math.exp(-z / p.D);
      const q: P = [cx + L * Math.sin(a), cy - L * Math.cos(a)];
      vector(view, [cx, cy], q, z === 0 ? BLUE : 'rgba(255,224,102,0.45)', '');
    }
    const a = p.z / p.D;
    const L = R * Math.exp(-p.z / p.D);
    vector(view, [cx, cy], [cx + L * Math.sin(a), cy - L * Math.cos(a)], YELLOW, '');
    dot(view, [cx, cy], 4, '#fff');
    text(view, `глубина ${ru(p.z, 0)} м, поворот ${ru(((a * 180) / Math.PI) % 360, 0)}°`, cx, view.h - 62, YELLOW);
    text(view, 'ветер →', 40, 52, '#c9d2e8', 'left');
    hint(view, 'Вид сверху: каждый слой отстаёт и поворачивается вправо');
    finish(view, task ? 'Подбери глубину' : `Течение на глубине ${ru(p.z, 0)} м составляет ${ru(100 * Math.exp(-p.z / p.D), 0)} % от поверхностного`);
  },

  judge(p, task) {
    const ok = Math.abs(p.z - task.target) <= 3;
    return judged(ok, `Верно: течение развернулось на 180° на глубине около ${ru(task.target, 0)} м.`, p.z > task.target ? 'Глубже: поворот уже больше полуоборота.' : 'Мельче: поворот ещё меньше 180°.');
  },
};

// ——— Эпицентр землетрясения ———

const VP = 6;
const VS = 3.5;
const dist = (dt: number) => dt / (1 / VS - 1 / VP);

export const epicenter: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Эпицентр землетрясения',
  title: 'Расстояние по сейсмограмме',
  subtitle: 'Продольные волны P идут быстрее поперечных S. Чем дальше очаг, тем больше отстаёт S, поэтому по задержке между ними сейсмолог находит расстояние до эпицентра.',
  params: [{ key: 'dt', label: 'Задержка S после P', unit: 'с', color: YELLOW, min: 0, max: 100, step: 5, value: 20 }],
  legend: [[BLUE, 'волна P'], [RED, 'волна S']],

  makeTask() {
    const dt = pick([10, 20, 30, 40, 50, 70]);
    return { text: `Станция находится в ${ru(dist(dt), 0)} км от эпицентра (скорость P — 6 км/с, S — 3,5 км/с). Какая задержка между приходом волн S и P?`, fixed: {}, target: dt, hint: `\\Delta t=d\\left(\\dfrac{1}{v_S}-\\dfrac{1}{v_P}\\right)` };
  },

  formulas(p, task) {
    const law = `d=\\dfrac{\\Delta t}{1/v_S-1/v_P}`;
    if (task) return [law];
    return [law, `d=\\dfrac{${yellow(n(p.dt, 0))}}{1/3{,}5-1/6}=${green(n(dist(p.dt), 0))}\\,\\text{км}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#2a1612', '#0c0806', '#ff8a7a');
    const [top, bottom] = split(view, 0.5);
    const d = dist(p.dt);
    const cx = top.x + top.w / 2;
    const cy = top.y + top.h / 2;
    const R = Math.min(top.w, top.h) / 2 - 10;
    const f = clamp(d / 850, 0.05, 1);
    ring(view, [cx, cy], R * f, RED, 2);
    dot(view, [cx, cy], 6, YELLOW);
    text(view, 'станция', cx, cy - 12, '#fff');
    text(view, `до эпицентра ${ru(d, 0)} км`, cx, top.y + top.h - 2, YELLOW);
    const at = plot(view, bottom, [{ color: 'rgba(255,255,255,0)', value: () => 0, width: 1 }], { xmax: 150, ymin: -1, ymax: 1, x: 'время, с', y: 'смещение' });
    const tp = 20;
    const ts = tp + p.dt;
    const pts: P[] = [];
    for (let t = 0; t <= 150; t += 0.5) {
      let y = 0.03 * Math.sin(t * 5);
      if (t > tp) y += 0.35 * Math.sin((t - tp) * 3) * Math.exp(-(t - tp) / 40);
      if (t > ts) y += 0.9 * Math.sin((t - ts) * 2) * Math.exp(-(t - ts) / 30);
      pts.push(at(t, y));
    }
    stroke(view, pts, '#fff', 1.5);
    line(view, ...at(tp, -1), ...at(tp, 1), BLUE, 1.5, [4, 4]);
    line(view, ...at(ts, -1), ...at(ts, 1), RED, 1.5, [4, 4]);
    text(view, 'P', at(tp, 1)[0] - 8, at(tp, 1)[1] + 10, BLUE);
    text(view, 'S', at(ts, 1)[0] + 8, at(ts, 1)[1] + 10, RED);
    hint(view, 'Между пунктирами P и S — задержка, по ней находят расстояние');
    finish(view, task ? 'Подбери задержку' : `Расстояние до эпицентра ${ru(d, 0)} км`);
  },

  judge(p, task) {
    const ok = Math.abs(p.dt - task.target) < 2.6;
    return judged(ok, `Верно: ${ru(task.target, 0)} с.`, p.dt > task.target ? 'Задержка велика: эпицентр был бы дальше.' : 'Задержка мала: эпицентр был бы ближе.');
  },
};

// ——— Почвенный профиль ———

const HOR: [string, number, string][] = [['O — подстилка', 10, '#3b2a1a'], ['A — гумусовый', 30, '#4a3320'], ['E — подзолистый', 50, '#a39a8a'], ['B — иллювиальный', 100, '#a8643a'], ['C — материнская порода', 180, '#8a7d6a'], ['R — скала', 220, '#555a63']];
const humus = (d: number) => 8 * Math.exp(-d / 25);
const horizon = (d: number) => HOR.findIndex(([, e]) => d < e);

export const soil: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Почвенный профиль',
  title: 'Слои почвы',
  subtitle: 'Почва делится на горизонты. Сверху листья и перегной, где много гумуса, ниже — вымытый слой, затем слой, куда осела глина, и наконец материнская порода. Гумус быстро убывает с глубиной.',
  params: [{ key: 'd', label: 'Глубина', unit: 'см', color: YELLOW, min: 0, max: 200, step: 5, value: 20 }],
  legend: [[YELLOW, 'выбранная глубина']],

  makeTask() {
    const d = pick([10, 20, 30, 50, 75]);
    return { text: `Найди глубину, на которой гумуса ${ru(humus(d), 1)} % (график справа).`, fixed: {}, target: d, hint: `h=8\\,e^{-d/25}` };
  },

  formulas(p, task) {
    const law = `h(d)=8\\,e^{-d/25}\\,\\%`;
    if (task) return [law];
    return [law, `h(${yellow(n(p.d, 0))}\\,\\text{см})=${green(n(humus(p.d), 1))}\\,\\%`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const [col, chart] = split(view, 0.4);
    const top = col.y + 10;
    const H = col.h - 30;
    let prev = 0;
    for (const [name, end, color] of HOR) {
      const y0 = top + (prev / 220) * H;
      const y1 = top + (Math.min(end, 220) / 220) * H;
      slab(view, col.x + col.w / 2 - 60, y0, 120, y1 - y0, color, 0);
      // тонкие слои подписываются сбоку, чтобы линия глубины не перекрывала букву
      if (y1 - y0 < 18) text(view, name.slice(0, 1), col.x + col.w / 2 - 66 - (HOR.findIndex((h) => h[0] === name) % 3) * 16, (y0 + y1) / 2 + 5, '#fff', 'right');
      else text(view, name.slice(0, 1), col.x + col.w / 2, (y0 + y1) / 2 + 5, '#fff');
      prev = end;
    }
    const yp = top + (p.d / 220) * H;
    line(view, col.x + col.w / 2 - 74, yp, col.x + col.w / 2 + 74, yp, YELLOW, 2);
    const hi = horizon(p.d);
    text(view, HOR[hi][0], col.x + col.w / 2, col.y + col.h - 2, YELLOW);
    const at = plot(view, chart, [{ color: GREEN, value: humus, width: 3 }], { xmax: 200, ymin: 0, ymax: 8, x: 'глубина, см', y: 'гумус, %' });
    mark(view, at(p.d, humus(p.d)), YELLOW);
    hint(view, 'Жёлтая линия слева и точка справа — одна и та же глубина');
    finish(view, task ? 'Подбери глубину' : `На ${ru(p.d, 0)} см гумуса ${ru(humus(p.d), 1)} %`);
  },

  judge(p, task) {
    const ok = Math.abs(p.d - task.target) < 2.6;
    return judged(ok, `Верно: ${ru(task.target, 0)} см.`, p.d > task.target ? 'Глубже: гумуса там меньше.' : 'Мельче: гумуса там больше.');
  },
};

// ——— Циклы Миланковича ———

const mil = (t: number, a: number) => 6 * Math.cos((TAU * t) / 41) + a * Math.cos((TAU * t) / 23) + 5 * Math.cos((TAU * t) / 100);
const MIL_MAX = (() => {
  let best = 100;
  for (let t = 100; t <= 400; t += 10) if (mil(t, 4) > mil(best, 4)) best = t;
  return best;
})();

export const milankovitch: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Циклы Миланковича',
  title: 'Почему приходят ледниковые периоды',
  subtitle: 'Наклон оси меняется каждые 41 тысячу лет, прецессия — каждые 23, а форма орбиты — каждые 100. Складываясь, три цикла меняют количество солнечного света летом в высоких широтах.',
  params: [
    { key: 't', label: 'Тысяч лет назад', unit: 'тыс.', color: YELLOW, min: 0, max: 400, step: 10, value: 0 },
    { key: 'a', label: 'Вес прецессии', unit: '', color: RED, min: 0, max: 8, step: 1, value: 4 },
  ],
  legend: [[BLUE, 'сумма трёх циклов'], [YELLOW, 'выбранное время']],

  makeTask() {
    return { text: 'Три цикла (41, 23 и 100 тысяч лет) складываются. Подбери момент между 100 и 400 тысячами лет назад, когда суммарная инсоляция наибольшая. Вес прецессии равен 4.', fixed: { a: 4 }, target: MIL_MAX, hint: `Q=6\\cos\\dfrac{2\\pi t}{41}+a\\cos\\dfrac{2\\pi t}{23}+5\\cos\\dfrac{2\\pi t}{100}` };
  },

  formulas(p, task) {
    const law = `Q(t)=6\\cos\\dfrac{2\\pi t}{41}+a\\cos\\dfrac{2\\pi t}{23}+5\\cos\\dfrac{2\\pi t}{100}`;
    if (task) return [law];
    return [law, `Q(${yellow(n(p.t, 0))})=${blue(n(mil(p.t, p.a), 1))}\\,\\text{Вт/м}^2`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const box = fullBox(view);
    const at = plot(view, box, [{ color: BLUE, value: (t) => mil(t, p.a), width: 2.5 }], { xmax: 400, ymin: -20, ymax: 20, x: 'тыс. лет назад', y: 'Вт/м²' });
    line(view, ...at(0, 0), ...at(400, 0), 'rgba(255,255,255,0.25)', 1, [4, 4]);
    line(view, ...at(p.t, -20), ...at(p.t, 20), YELLOW, 1.5, [5, 4]);
    mark(view, at(p.t, mil(p.t, p.a)), YELLOW);
    hint(view, 'Пики вверх — тёплое лето на севере, провалы — условия для ледника');
    finish(view, task ? 'Подбери момент наибольшей инсоляции' : `${p.t} тыс. лет назад: ${ru(mil(p.t, p.a), 1)} Вт/м²`);
  },

  judge(p, task) {
    const ok = p.t >= 100 && Math.abs(mil(p.t, p.a) - mil(task.target, p.a)) < 0.01;
    return judged(ok, `Верно: ${task.target} тыс. лет назад.`, p.t < 100 ? 'Это вне нужного диапазона: нужно от 100 до 400 тысяч лет.' : 'Есть момент, где суммарная инсоляция выше.');
  },
};

// ——— Проекция Меркатора ———

const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2));
const inflate = (lat: number) => 1 / Math.cos(rad(lat)) ** 2;

export const mercator: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Проекция Меркатора',
  title: 'Почему Гренландия кажется огромной',
  subtitle: 'Чтобы сохранить углы, Меркатор растянул карту по вертикали. Чем ближе к полюсу, тем сильнее растяжение, и площадь на карте вырастает в 1/cos² широты раз.',
  params: [{ key: 'lat', label: 'Широта', unit: '°', color: YELLOW, min: 0, max: 80, step: 5, value: 60 }],
  legend: [[YELLOW, 'один и тот же круг на Земле']],

  makeTask() {
    const lat = pick([30, 45, 60]);
    return { text: `На какой широте площадь на карте Меркатора увеличена в ${ru(inflate(lat), 1)} раза?`, fixed: {}, target: lat, hint: `k=\\dfrac{1}{\\cos^{2}\\varphi}` };
  },

  formulas(p, task) {
    const law = `k=\\dfrac{1}{\\cos^{2}\\varphi},\\qquad y=\\ln\\tan\\left(\\dfrac{\\pi}{4}+\\dfrac{\\varphi}{2}\\right)`;
    if (task) return [law];
    return [law, `k=${yellow(n(inflate(p.lat), 2))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const x0 = 50;
    const x1 = view.w - 50;
    const yb = view.h - 70;
    const yt = 92;
    const ymax = merc(80);
    const Y = (lat: number) => yb - (merc(lat) / ymax) * (yb - yt);
    for (let lat = 0; lat <= 80; lat += 10) {
      line(view, x0, Y(lat), x1, Y(lat), 'rgba(255,255,255,0.18)', 1);
      if (view.w > 400 || lat % 20 === 0) text(view, `${lat}°`, x0 - 6, Y(lat) + 4, '#c9d2e8', 'right');
    }
    const cx = (x0 + x1) / 2;
    const base = 6;
    for (const lat of [0, 30, 60]) {
      const r = base / Math.cos(rad(lat)) ** 1;
      ring(view, [cx - 60, Y(lat)], r, 'rgba(255,224,102,0.35)', 1.5);
    }
    const r = base / Math.cos(rad(p.lat));
    dot(view, [cx + 60, Y(p.lat)], r, 'rgba(255,224,102,0.35)');
    ring(view, [cx + 60, Y(p.lat)], r, YELLOW, 2);
    text(view, `площадь ×${ru(inflate(p.lat), 1)}`, cx + 60, Y(p.lat) - r - 8, YELLOW);
    hint(view, 'Круг одного размера на Земле растёт к полюсам');
    finish(view, task ? 'Подбери широту' : `На ${p.lat}° площадь увеличена в ${ru(inflate(p.lat), 1)} раза`);
  },

  judge(p, task) {
    const ok = Math.round(p.lat) === task.target;
    return judged(ok, `Верно: ${task.target}°.`, p.lat > task.target ? 'Растяжение было бы больше.' : 'Растяжение было бы меньше.');
  },
};

// ——— Часовые пояса ———

const hhmm = (h: number) => `${String(((Math.round(h) % 24) + 24) % 24).padStart(2, '0')}:00`;

export const timezones: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Часовые пояса',
  title: 'Который час в другой точке',
  subtitle: 'Земля поворачивается на 15° за час, поэтому каждые 15° долготы местное время сдвигается на час. К востоку от Гринвича время идёт вперёд, к западу назад.',
  params: [
    { key: 'lon', label: 'Долгота (+ восток)', unit: '°', color: YELLOW, min: -180, max: 180, step: 15, value: 45 },
    { key: 'utc', label: 'Время в Гринвиче', unit: 'ч', color: BLUE, min: 0, max: 23, step: 1, value: 12 },
  ],
  legend: [[YELLOW, 'выбранная долгота'], [BLUE, 'Гринвич']],

  makeTask() {
    const h = pick([4, 6, 8, 15, 18, 21]);
    return { text: `В Гринвиче полдень. Найди долготу, где сейчас ${hhmm(h)}.`, fixed: { utc: 12 }, target: (h - 12) * 15, hint: `t=t_0+\\dfrac{\\lambda}{15^\\circ}` };
  },

  formulas(p, task) {
    const law = `t=t_0+\\dfrac{\\lambda}{15^\\circ}`;
    if (task) return [law];
    return [law, `t=${blue(n(p.utc, 0))}+\\dfrac{${yellow(n(p.lon, 0))}}{15}=${green(n(((p.utc + p.lon / 15) % 24 + 24) % 24, 0))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const x0 = 36;
    const x1 = view.w - 36;
    const hh = view.h < 400 ? 26 : 50;
    const y = 66 + hh;
    const X = (lon: number) => x0 + ((lon + 180) / 360) * (x1 - x0);
    for (let lon = -180; lon <= 180; lon += 15) {
      const h = 12 + lon / 15;
      line(view, X(lon), y - hh, X(lon), y + hh, lon === 0 ? BLUE : 'rgba(255,255,255,0.18)', lon === 0 ? 2 : 1);
      if (lon % (view.w < 400 ? 90 : 45) === 0) text(view, `${lon}°`, X(lon), y + hh + 16, '#c9d2e8');
      void h;
    }
    line(view, X(p.lon), y - hh - 6, X(p.lon), y + hh + 6, YELLOW, 3);
    const local = (((p.utc + p.lon / 15) % 24) + 24) % 24;
    const cx = view.w / 2;
    const R = Math.min(48, (view.h - 48 - (y + hh + 34) - 18) / 2);
    const cy = y + hh + 34 + R;
    ring(view, [cx, cy], R, '#c9d2e8', 2);
    const ang = (local / 12) * TAU;
    line(view, cx, cy, cx + Math.sin(ang) * R * 0.65, cy - Math.cos(ang) * R * 0.65, YELLOW, 3);
    line(view, cx, cy, cx + Math.sin(ang * 12) * R * 0.9, cy - Math.cos(ang * 12) * R * 0.9, '#c9d2e8', 1.5);
    text(view, hhmm(local), cx, cy + R + 22, YELLOW);
    text(view, `Гринвич ${hhmm(p.utc)}`, X(0), y - hh - 12, BLUE);
    hint(view, 'Каждые 15° к востоку добавляют час');
    finish(view, task ? 'Подбери долготу' : `Местное время ${hhmm(local)}`);
  },

  judge(p, task) {
    const ok = Math.round(p.lon) === task.target;
    return judged(ok, `Верно: ${task.target}°.`, `Здесь время ${hhmm(p.utc + p.lon / 15)}.`);
  },
};

// ——— Шкала Мооса ———

const MOHS = ['тальк', 'гипс', 'кальцит', 'флюорит', 'апатит', 'ортоклаз', 'кварц', 'топаз', 'корунд', 'алмаз'];

export const mohs: Scene = {
  alive: false,
  section: 'Земля',
  nav: 'Шкала Мооса',
  title: 'Кто кого царапает',
  subtitle: 'Твёрдость минерала определяют по царапинам: более твёрдый оставляет след на более мягком. Моос выбрал десять эталонов от талька до алмаза и пронумеровал их.',
  params: [
    { key: 'a', label: 'Первый минерал (номер)', unit: '', color: YELLOW, min: 1, max: 10, step: 1, value: 7 },
    { key: 'b', label: 'Второй минерал (номер)', unit: '', color: RED, min: 1, max: 10, step: 1, value: 5 },
  ],
  legend: [[YELLOW, 'первый минерал'], [RED, 'второй минерал']],

  makeTask() {
    const s = pick([1, 2, 3, 4, 5, 6, 7]);
    return { text: `Подбери первый минерал, который царапает ${MOHS[s - 1]} (№ ${s}), но не царапает минерал № ${s + 2}. Второй минерал — любой.`, fixed: {}, target: s, hint: `m_1>m_2\\;\\Rightarrow\\;\\text{царапает}` };
  },

  formulas(p, task) {
    const law = `m_1>m_2\\;\\Rightarrow\\;\\text{1 царапает 2}`;
    if (task) return [law];
    return [law, `${yellow(n(p.a, 0))}\\;${p.a > p.b ? '>' : p.a < p.b ? '<' : '='}\\;${red(n(p.b, 0))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const cx = view.w / 2;
    const y = view.h / 2 - 20;
    const w = Math.min(130, view.w / 3);
    slab(view, cx - w - 14, y - 30, w, 80, '#a8643a', 10);
    slab(view, cx + 14, y - 30, w, 80, '#8a7d6a', 10);
    text(view, `${MOHS[p.a - 1]} (${p.a})`, cx - w / 2 - 14, y - 44, YELLOW);
    text(view, `${MOHS[p.b - 1]} (${p.b})`, cx + w / 2 + 14, y - 44, RED);
    if (p.a > p.b) {
      line(view, cx + 22, y, cx + w, y + 20, '#fff', 2);
      text(view, 'на втором след', cx + w / 2 + 14, y + 80, GREEN);
    } else if (p.a < p.b) {
      line(view, cx - w - 6, y, cx - 22, y + 20, '#fff', 2);
      text(view, 'на первом след', cx - w / 2 - 14, y + 80, RED);
    } else text(view, 'следа нет: твёрдость одинакова', cx, y + 80, '#c9d2e8');
    hint(view, 'Твёрдый минерал оставляет царапину на мягком');
    finish(view, task ? 'Подбери минерал' : p.a > p.b ? 'Первый царапает второй' : p.a < p.b ? 'Второй царапает первый' : 'Равные твёрдости');
  },

  judge(p, task) {
    const s = task.target;
    const ok = p.a > s && p.a <= s + 2;
    return judged(ok, `Верно: ${MOHS[p.a - 1]}.`, p.a <= s ? 'Этот минерал не царапает нужный.' : 'Этот минерал царапает и второй, нужный слишком твёрдый.');
  },
};

// ——— Давление и пульс ———

const map = (s: number, d: number) => d + (s - d) / 3;

export const pressure: Scene = {
  alive: false,
  section: 'Человек',
  nav: 'Давление и пульс',
  title: 'Артериальное давление',
  subtitle: 'При каждом ударе сердца давление в артериях вырастает до верхнего значения и между ударами падает до нижнего. Среднее давление ближе к нижнему, потому что в покое сердце проводит там больше времени.',
  params: [
    { key: 's', label: 'Верхнее (систолическое)', unit: 'мм рт. ст.', color: RED, min: 90, max: 180, step: 10, value: 120 },
    { key: 'd', label: 'Нижнее (диастолическое)', unit: 'мм рт. ст.', color: BLUE, min: 50, max: 110, step: 10, value: 80 },
  ],
  legend: [[RED, 'систолическое'], [BLUE, 'диастолическое'], [YELLOW, 'среднее']],

  makeTask() {
    const d = pick([60, 70, 80, 90]);
    const s = pick([100, 110, 120, 130, 140]);
    return { text: `Нижнее давление ${d} мм рт. ст., среднее ${ru(map(s, d), 1)} мм рт. ст. Каким должно быть верхнее?`, fixed: { d }, target: s, hint: `P_{\\text{ср}}=P_d+\\dfrac{P_s-P_d}{3}` };
  },

  formulas(p, task) {
    const law = `P_{\\text{ср}}=P_d+\\dfrac{P_s-P_d}{3}`;
    if (task) return [law];
    return [law, `P_{\\text{ср}}=${blue(n(p.d, 0))}+\\dfrac{${red(n(p.s, 0))}-${blue(n(p.d, 0))}}{3}=${yellow(n(map(p.s, p.d), 1))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#2a1218', '#0c0608', '#ff6b6b');
    const box = fullBox(view);
    const wave = (t: number) => {
      const ph = t % 1;
      const pulse = ph < 0.35 ? Math.sin((ph / 0.35) * (Math.PI / 2)) : Math.exp(-(ph - 0.35) * 4.5);
      return p.d + (p.s - p.d) * pulse;
    };
    const at = plot(view, box, [{ color: RED, value: wave, width: 2.5 }], { xmax: 3, ymin: 40, ymax: 200, x: 'секунды', y: 'мм рт. ст.' });
    line(view, ...at(0, p.s), ...at(3, p.s), RED, 1, [4, 4]);
    line(view, ...at(0, p.d), ...at(3, p.d), BLUE, 1, [4, 4]);
    line(view, ...at(0, map(p.s, p.d)), ...at(3, map(p.s, p.d)), YELLOW, 1.5);
    text(view, `среднее ${ru(map(p.s, p.d), 1)}`, at(3, map(p.s, p.d))[0] - 6, at(3, map(p.s, p.d))[1] - 6, YELLOW, 'right');
    hint(view, 'Три удара сердца; жёлтая линия — среднее давление');
    finish(view, task ? 'Подбери верхнее давление' : `${p.s} / ${p.d}, среднее ${ru(map(p.s, p.d), 1)}`);
  },

  judge(p, task) {
    const ok = p.s === task.target;
    return judged(ok, `Верно: ${task.target} мм рт. ст.`, p.s > task.target ? 'Верхнее слишком высокое: среднее вышло бы больше.' : 'Верхнее слишком низкое: среднее вышло бы меньше.');
  },
};

// ——— Индекс массы тела ———

const bmi = (m: number, h: number) => m / (h / 100) ** 2;
const bmiClass = (v: number) => (v < 18.5 ? 'недостаток массы' : v < 25 ? 'норма' : v < 30 ? 'избыток массы' : 'ожирение');

export const bmiScene: Scene = {
  alive: false,
  section: 'Человек',
  nav: 'Индекс массы тела',
  title: 'ИМТ: масса и рост',
  subtitle: 'Индекс массы тела — это масса в килограммах, делённая на квадрат роста в метрах. Он грубо показывает, нормальна ли масса, но не отличает мышцы от жира.',
  params: [
    { key: 'm', label: 'Масса', unit: 'кг', color: YELLOW, min: 40, max: 140, step: 5, value: 70 },
    { key: 'h', label: 'Рост', unit: 'см', color: BLUE, min: 140, max: 200, step: 5, value: 175 },
  ],
  legend: [[YELLOW, 'ваш ИМТ']],

  makeTask() {
    const h = pick([160, 170, 180, 190]);
    const m = pick([55, 65, 75, 85, 95]);
    return { text: `Рост ${h} см, индекс массы тела ${ru(bmi(m, h), 1)}. Какова масса в килограммах?`, fixed: { h }, target: m, hint: `\\text{ИМТ}=\\dfrac{m}{h^{2}}` };
  },

  formulas(p, task) {
    const law = `\\text{ИМТ}=\\dfrac{m}{h^{2}}`;
    if (task) return [law];
    return [law, `\\dfrac{${yellow(n(p.m, 0))}}{${blue(n(p.h / 100, 2))}^2}=${green(n(bmi(p.m, p.h), 1))}\\,\\text{кг/м}^2`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e1f1a', '#06100d', '#7cffc4');
    const v = bmi(p.m, p.h);
    const x0 = 36;
    const x1 = view.w - 36;
    const y = view.h / 2 - 10;
    const X = (b: number) => x0 + ((clamp(b, 12, 42) - 12) / 30) * (x1 - x0);
    const zones: [number, number, string, string][] = [[12, 18.5, '#7cc4ff', 'недостаток'], [18.5, 25, '#6cff9a', 'норма'], [25, 30, '#ffd36a', 'избыток'], [30, 42, '#ff8a7a', 'ожирение']];
    for (const [i, [a, b, col, name]] of zones.entries()) {
      slab(view, X(a), y - 14, X(b) - X(a) - 2, 28, col, 4);
      text(view, name, (X(a) + X(b)) / 2, y + 40 + (i % 2) * 16, '#c9d2e8');
    }
    for (const b of [18.5, 25, 30]) text(view, ru(b, 1), X(b), y - 24, '#c9d2e8');
    dot(view, [X(v), y], 11, '#fff');
    text(view, `ИМТ ${ru(v, 1)}: ${bmiClass(v)}`, view.w / 2, y + 90, YELLOW);
    hint(view, 'Белая точка — ваш индекс на шкале');
    finish(view, task ? 'Подбери массу' : `ИМТ ${ru(v, 1)}`);
  },

  judge(p, task) {
    const ok = p.m === task.target;
    return judged(ok, `Верно: ${task.target} кг.`, `При такой массе ИМТ равен ${ru(bmi(p.m, p.h), 1)}.`);
  },
};

// ——— Рычаги тела ———

const muscleF = (W: number, L: number, a: number) => (W * 9.81 * L) / a;

export const bodyLever: Scene = {
  alive: false,
  section: 'Человек',
  nav: 'Рычаги тела',
  title: 'Бицепс как рычаг',
  subtitle: 'Предплечье работает как рычаг третьего рода: мышца крепится близко к локтю, а груз лежит на ладони далеко от него. Поэтому мышце приходится тянуть с силой во много раз больше веса груза.',
  params: [
    { key: 'W', label: 'Масса груза', unit: 'кг', color: YELLOW, min: 1, max: 10, step: 1, value: 4 },
    { key: 'a', label: 'Место крепления мышцы от локтя', unit: 'см', color: RED, min: 2, max: 8, step: 1, value: 4 },
  ],
  legend: [[YELLOW, 'груз'], [RED, 'сила мышцы']],

  makeTask() {
    const a = pick([3, 4, 5, 6]);
    const W = pick([2, 4, 5]);
    return { text: `Груз ${W} кг лежит на ладони, на расстоянии 30 см от локтя. Мышца развивает силу ${ru(muscleF(W, 30, a), 0)} Н. На каком расстоянии от локтя она прикреплена?`, fixed: { W }, target: a, hint: `F\\,a=m g\\,L` };
  },

  formulas(p, task) {
    const law = `F\\cdot a=m\\,g\\cdot L`;
    if (task) return [law];
    return [law, `F=\\dfrac{${yellow(n(p.W, 0))}\\cdot9{,}81\\cdot30}{${red(n(p.a, 0))}}=${green(n(muscleF(p.W, 30, p.a), 0))}\\,\\text{Н}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const ex = 70;
    const ey = view.h / 2;
    const L = view.w - 170;
    slab(view, ex, ey - 8, L, 16, '#d9a782', 8);
    dot(view, [ex, ey], 9, '#fff');
    const ax = ex + (p.a / 30) * L;
    vector(view, [ax, ey - 8], [ax, ey - 8 - Math.min(110, muscleF(p.W, 30, p.a) / 8)], RED, '');
    text(view, `F = ${ru(muscleF(p.W, 30, p.a), 0)} Н`, ax + 6, ey - 20 - Math.min(110, muscleF(p.W, 30, p.a) / 8), RED, 'left');
    const hx = ex + L;
    slab(view, hx - 18, ey + 10, 36, 24, YELLOW, 6);
    vector(view, [hx, ey + 38], [hx, ey + 38 + Math.min(80, p.W * 9.81 / 1.5)], YELLOW, '');
    text(view, `${p.W} кг`, hx, ey + 28, '#06100d');
    line(view, ex, ey + 70, ax, ey + 70, RED, 2);
    line(view, ex, ey + 100, hx, ey + 100, YELLOW, 2);
    text(view, `a = ${p.a} см`, (ex + ax) / 2, ey + 62, RED);
    text(view, 'L = 30 см', (ex + hx) / 2, ey + 94, YELLOW);
    hint(view, 'Чем ближе мышца к локтю, тем больше сила');
    finish(view, task ? 'Подбери место крепления' : `Мышца тянет с силой ${ru(muscleF(p.W, 30, p.a), 0)} Н`);
  },

  judge(p, task) {
    const ok = p.a === task.target;
    return judged(ok, `Верно: ${task.target} см.`, p.a > task.target ? 'Крепление слишком далеко: силы нужно меньше.' : 'Крепление слишком близко: силы нужно больше.');
  },
};

// ——— Цветовое зрение ———

const cone = (lam: number, peak: number, w: number) => Math.exp(-((lam - peak) ** 2) / (2 * w * w));
const wavelengthColor = (lam: number): string => {
  let r = 0;
  let g = 0;
  let b = 0;
  if (lam < 440) { r = (440 - lam) / 60; b = 1; }
  else if (lam < 490) { g = (lam - 440) / 50; b = 1; }
  else if (lam < 510) { g = 1; b = (510 - lam) / 20; }
  else if (lam < 580) { r = (lam - 510) / 70; g = 1; }
  else if (lam < 645) { r = 1; g = (645 - lam) / 65; }
  else r = 1;
  const f = lam < 420 ? 0.4 + (0.6 * (lam - 380)) / 40 : lam > 700 ? 0.4 + (0.6 * (780 - lam)) / 80 : 1;
  const c = (v: number) => Math.round(255 * Math.pow(clamp(v * f, 0, 1), 0.8));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
};
const CONES: [string, number, number, string][] = [['S', 445, 25, '#7c8cff'], ['M', 540, 40, '#6cff9a'], ['L', 565, 45, '#ff8a7a']];

export const colorVision: Scene = {
  alive: false,
  section: 'Человек',
  nav: 'Цветовосприятие',
  title: 'Три типа колбочек',
  subtitle: 'Цвет мы видим по соотношению сигналов трёх видов колбочек, чувствительных к синему, зелёному и красному. Если один вид отсутствует, как при дальтонизме, часть цветов сливается.',
  params: [
    { key: 'lam', label: 'Длина волны', unit: 'нм', color: YELLOW, min: 400, max: 700, step: 10, value: 550 },
    { key: 'def', label: 'Зрение (0 норма, 1 нет зелёных колбочек, 2 нет красных)', unit: '', color: RED, min: 0, max: 2, step: 1, value: 0 },
  ],
  legend: [[BLUE, 'синие колбочки'], [GREEN, 'зелёные колбочки'], [RED, 'красные колбочки']],

  makeTask() {
    const k = pick([0, 1, 2]);
    return { text: `Подбери длину волны, на которую сильнее всего откликаются ${['синие', 'зелёные', 'красные'][k]} колбочки.`, fixed: { def: 0 }, target: k, hint: `\\text{пик:}\\;445,\\;540,\\;565\\;\\text{нм}` };
  },

  formulas(p, task) {
    const law = `\\text{цвет}=\\text{соотношение сигналов S, M, L}`;
    if (task) return [law];
    return [law, `S=${blue(n(cone(p.lam, 445, 25), 2))},\\;M=${green(n(cone(p.lam, 540, 40), 2))},\\;L=${red(n(cone(p.lam, 565, 45), 2))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const [pane, chart] = split(view, 0.4);
    const normal = wavelengthColor(p.lam);
    const shown = p.def === 0 ? normal : wavelengthColor(clamp(580 + (p.lam - 580) * 0.15, 480, 640));
    slab(view, pane.x + pane.w / 2 - 70, pane.y + 14, 140, Math.min(80, pane.h - 40), shown, 14);
    text(view, p.def === 0 ? `${p.lam} нм` : `${p.lam} нм (условно для дальтоника)`, pane.x + pane.w / 2, pane.y + pane.h - 6, '#c9d2e8');
    const at = plot(view, chart, CONES.map(([, pk, w, col], i) => ({ color: col, value: (x: number) => (p.def === 1 && i === 1) || (p.def === 2 && i === 2) ? 0 : cone(x, pk, w), width: 2.5 })), { xmin: 400, xmax: 700, ymin: 0, ymax: 1.1, x: 'нм', y: 'отклик' });
    line(view, ...at(p.lam, 0), ...at(p.lam, 1.1), YELLOW, 1.5, [5, 4]);
    hint(view, 'Пунктир — выбранная длина волны, кривые — отклик колбочек');
    finish(view, task ? 'Подбери длину волны' : `Длина волны ${p.lam} нм`);
  },

  judge(p, task) {
    const peak = CONES[task.target][1];
    const ok = Math.abs(p.lam - peak) <= 7.5;
    return judged(ok, `Верно: максимум около ${peak} нм.`, p.lam > peak ? 'Колбочки откликаются сильнее при меньшей длине волны.' : 'Колбочки откликаются сильнее при большей длине волны.');
  },
};

// ——— Сон ———

const depthAt = (m: number) => {
  const c = (m % 90) / 90;
  const night = Math.max(0.25, 1 - m / 600);
  return night * Math.sin(Math.PI * c) ** 1.2;
};

export const sleep: Scene = {
  alive: false,
  section: 'Человек',
  nav: 'Сон и циклы',
  title: 'Циклы сна',
  subtitle: 'За ночь сон проходит несколько циклов по полтора часа, каждый из них — от поверхностного сна вглубь и обратно. Проснуться легче всего в конце цикла, когда сон лёгкий.',
  params: [
    { key: 'h', label: 'Время в постели', unit: 'ч', color: YELLOW, min: 4, max: 10, step: 0.25, value: 8 },
    { key: 'lat', label: 'Засыпание', unit: 'мин', color: BLUE, min: 0, max: 30, step: 5, value: 15 },
  ],
  legend: [[BLUE, 'глубина сна'], [YELLOW, 'момент пробуждения']],

  makeTask() {
    const N = pick([4, 5, 6]);
    return { text: `Засыпание занимает 15 минут. Подбери время в постели, чтобы проснуться ровно в конце ${N}-го цикла (цикл длится 90 минут).`, fixed: { lat: 15 }, target: N, hint: `T=\\dfrac{90\\,N+t_0}{60}` };
  },

  formulas(p, task) {
    const law = `N=\\dfrac{60\\,T-t_0}{90}`;
    if (task) return [law];
    return [law, `N=\\dfrac{60\\cdot${yellow(n(p.h, 2))}-${blue(n(p.lat, 0))}}{90}=${green(n((60 * p.h - p.lat) / 90, 2))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0f1530', '#05070f', '#a99cff');
    const box = fullBox(view);
    const total = 60 * p.h - p.lat;
    const at = plot(view, box, [{ color: BLUE, value: (t) => -depthAt(t), width: 2.5 }], { xmax: 600, ymin: -1.1, ymax: 0.2, x: 'минуты сна', y: 'глубже', till: clamp(total, 1, 600) });
    for (let c = 90; c <= 540; c += 90) line(view, ...at(c, -1.1), ...at(c, 0.2), 'rgba(255,255,255,0.15)', 1, [3, 4]);
    const m = clamp(total, 0, 600);
    mark(view, at(m, -depthAt(m)), YELLOW);
    const ph = total % 90;
    const light = ph < 10 || ph > 80;
    text(view, `циклов: ${ru(total / 90, 2)}`, view.w / 2, view.h - 62, light ? GREEN : RED);
    hint(view, 'Пунктиры — границы циклов; жёлтая точка — пробуждение');
    finish(view, task ? 'Подбери время в постели' : light ? 'Пробуждение в лёгком сне' : 'Пробуждение в глубоком сне');
  },

  judge(p, task) {
    const ok = Math.abs((60 * p.h - 15) / 90 - task.target) < 0.01;
    return judged(ok, `Верно: циклов ${task.target}.`, `Сейчас циклов: ${ru((60 * p.h - p.lat) / 90, 2)}.`);
  },
};

export const pack9Scenes: Scene[] = [circulation, coriolis, ekman, epicenter, soil, milankovitch, mercator, timezones, mohs, pressure, bmiScene, bodyLever, colorVision, sleep];
void ring;
void TAU;
void red;
void green;
void yellow;
