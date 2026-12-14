// Земля: плиты, землетрясение, времена года, круговорот воды.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { GREEN, RED, YELLOW, curve, dot, green, rad, red, ring, vector, yellow, type P } from './common.ts';
import { ball, blend, glow, tint } from './chem-art.ts';
import { caption } from './euclid.ts';
import { cloud, conifer, fill, frame, gradient, jagged, smooth, stroke, trace } from './land-art.ts';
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
    const passed = t > 0 ? (t / 8) * p.my : p.my;
    const km = p.v * passed * 10;
    const shift = Math.min(1, km / 5000);
    const ground = h * 0.5;
    sky(view, '#071a33', '#2b5f8f', ground);
    // мантия с конвекцией
    const g = view.ctx.createLinearGradient(0, ground, 0, h);
    g.addColorStop(0, '#7a2a10');
    g.addColorStop(0.5, '#c2481a');
    g.addColorStop(1, '#ffb13d');
    view.ctx.fillStyle = g;
    view.ctx.fillRect(0, ground, w, h - ground);
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const a = clock * (0.25 + p.v * 0.05) * side + (i / 26) * 6.283 * 2;
      const at: P = [w / 2 + side * w * 0.25 + Math.cos(a) * w * 0.17, ground + (h - ground) * (0.55 + 0.3 * Math.sin(a))];
      glow(view, at, 14 + noise(i) * 14, '#ffd27a', 0.35);
    }
    const crust = 44;
    const slab = (points: P[]) => {
      poly(view, points, '#6d5137');
      view.ctx.strokeStyle = '#a98a62';
      view.ctx.lineWidth = 2;
      view.ctx.beginPath();
      for (const q of points) view.ctx.lineTo(...q);
      view.ctx.closePath();
      view.ctx.stroke();
    };
    const water = (from: number, to: number) => {
      view.ctx.fillStyle = 'rgba(70,150,215,0.75)';
      view.ctx.beginPath();
      view.ctx.moveTo(from, ground);
      for (let x = from; x <= to; x += 8) view.ctx.lineTo(x, ground - 16 + Math.sin(x * 0.07 + clock * 2) * 2);
      view.ctx.lineTo(to, ground);
      view.ctx.fill();
    };
    const mid = w / 2;
    if (p.kind === 1) {
      const gap = 6 + shift * w * 0.36;
      water(mid - gap - 40, mid + gap + 40);
      glow(view, [mid, ground + 10], 40 + gap * 0.6, '#ffb13d', 0.85);
      // молодая кора полосами: чем дальше от разлома, тем старше
      for (let i = 0; i < 6; i++) {
        const k = i / 6;
        const color = blend('#d8602a', '#4a3a30', k);
        for (const side of [-1, 1]) poly(view, [[mid + side * gap * k, ground + i * 1.5], [mid + side * gap * (k + 1 / 6), ground + i * 1.5 + 1.5], [mid + side * gap * (k + 1 / 6), ground + 24], [mid + side * gap * k, ground + 22]], color);
      }
      slab([[0, ground - 26], [mid - gap, ground - 14], [mid - gap, ground + crust], [0, ground + crust]]);
      slab([[w, ground - 26], [mid + gap, ground - 14], [mid + gap, ground + crust], [w, ground + crust]]);
      for (const side of [-1, 1]) vector(view, [mid + side * (gap + 40), ground + 22], [mid + side * (gap + 90), ground + 22], YELLOW);
    } else if (p.kind === 2) {
      const high = 14 + shift * h * 0.24;
      slab([[0, ground], [mid - 90, ground], [mid - 45, ground - high * 0.55], [mid - 25, ground - high * 0.4], [mid, ground - high], [mid, ground + crust + high * 0.5], [mid - 80, ground + crust], [0, ground + crust]]);
      slab([[w, ground], [mid + 90, ground], [mid + 50, ground - high * 0.45], [mid + 24, ground - high * 0.75], [mid, ground - high], [mid, ground + crust + high * 0.5], [mid + 80, ground + crust], [w, ground + crust]]);
      if (high > 36) poly(view, [[mid - 12, ground - high * 0.82], [mid, ground - high], [mid + 10, ground - high * 0.86], [mid + 3, ground - high * 0.8], [mid - 3, ground - high * 0.87]], '#f2f6ff');
      for (const side of [-1, 1]) vector(view, [mid + side * 130, ground + 22], [mid + side * 80, ground + 22], YELLOW);
    } else if (p.kind === 3) {
      water(0, mid);
      const deep = 40 + shift * (h - ground - 90);
      slab([[0, ground], [mid - 20, ground], [mid + 30 + deep * 0.7, ground + deep], [mid + deep * 0.7, ground + deep + 26], [mid - 40, ground + 32], [0, ground + 32]]);
      slab([[w, ground - 18], [mid + 16, ground - 6], [mid - 6, ground + 4], [mid + 45, ground + crust], [w, ground + crust]]);
      const vx = mid + Math.min(w * 0.3, 60 + deep * 0.6);
      const cone = 20 + shift * 70;
      poly(view, [[vx - cone, ground - 14], [vx - 7, ground - 14 - cone], [vx + 7, ground - 14 - cone], [vx + cone, ground - 14]], '#4d3a2c');
      glow(view, [vx, ground - 14 - cone], 30 + 6 * Math.sin(clock * 7), '#ff5a1f', 0.95);
      for (let i = 0; i < 14; i++) {
        const k = (clock * (0.4 + noise(i) * 0.4) + noise(i + 9)) % 1;
        glow(view, [vx + (noise(i + 3) - 0.5) * 70 * k, ground - 18 - cone - k * 70 + k * k * 46], 5 * (1 - k) + 1, '#ffb13d', 0.95);
        const rise = (clock * 0.2 + noise(i + 50)) % 1;
        glow(view, [vx + Math.sin(i + clock) * 5, ground + deep * 0.7 - rise * (deep * 0.7 + 14 + cone)], 6, '#ff7a2f', 0.7);
      }
      vector(view, [70, ground + 16], [130, ground + 16], YELLOW);
    } else {
      // вид сверху: две плиты скользят вдоль разлома
      view.ctx.fillStyle = '#5b7a4a';
      view.ctx.fillRect(0, 0, w, h);
      view.ctx.fillStyle = '#7a6a48';
      view.ctx.fillRect(mid, 0, w - mid, h);
      const move = shift * h * 0.3;
      for (const side of [-1, 1]) {
        for (let y = -h; y < h * 2; y += 80) {
          const at = y + side * move;
          line(view, side < 0 ? 0 : mid, at, side < 0 ? mid : w, at, 'rgba(255,255,255,0.14)', 2);
        }
        vector(view, [mid + side * 70, h / 2 - side * 36], [mid + side * 70, h / 2 + side * 36], YELLOW);
      }
      // дорога, разорванная разломом
      line(view, 0, h * 0.4 - move, mid, h * 0.4 - move, '#2f2f34', 16);
      line(view, mid, h * 0.4 + move, w, h * 0.4 + move, '#2f2f34', 16);
      line(view, 0, h * 0.4 - move, mid, h * 0.4 - move, '#ffe27a', 2, [10, 8]);
      line(view, mid, h * 0.4 + move, w, h * 0.4 + move, '#ffe27a', 2, [10, 8]);
      glow(view, [mid, h / 2], h * 0.5, '#ff5a1f', 0.12);
      line(view, mid, 0, mid, h, '#2a1208', 5);
    }
    panel(view, 10, 10, 190, 26, '#000000', 0.45);
    text(view, `прошло ${ru(passed, 0)} млн лет`, 105, 27, '#fff');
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
    backdrop(view, '#0a1424', '#05080e', '#7cc4ff');
    const ground = h * 0.34;
    const show = !task || t >= 9;
    // горизонт с огнями
    for (let i = 0; i < 40; i++) {
      const x = noise(i + 4) * w;
      const tall = 6 + noise(i + 8) * 18;
      view.ctx.fillStyle = '#1b2740';
      view.ctx.fillRect(x, ground - tall, 9, tall);
      view.ctx.fillStyle = tint('#ffd97a', 0.4 + 0.4 * Math.sin(clock * 2 + i));
      view.ctx.fillRect(x + 3, ground - tall + 3, 2, 3);
    }
    view.ctx.fillStyle = '#3a2a1e';
    view.ctx.fillRect(0, ground, w, h * 0.22);
    const focus: P = [w * 0.1, ground + h * 0.13];
    const station: P = [w * 0.9, ground];
    const d = task && !show ? 0.8 : p.d / 600;
    const reach = station[0] - focus[0];
    // время в записи: 180 секунд записи за 9 секунд показа
    const seconds = t > 0 ? (t / 9) * 180 : 180;
    view.ctx.save();
    view.ctx.beginPath();
    view.ctx.rect(0, ground, w, h * 0.22);
    view.ctx.clip();
    for (const [speed, color] of [[VP, '#7cc4ff'], [VS, '#ff8a7a']] as const) {
      const r = ((t > 0 ? seconds * speed : ((clock * 90 + (speed === VS ? 40 : 0)) % 600)) / 600) * reach;
      ring(view, focus, r, tint(color, 0.9), 3);
      ring(view, focus, r - 8, tint(color, 0.35), 5);
    }
    view.ctx.restore();
    glow(view, focus, 26 + 8 * Math.sin(clock * 6), '#ffd97a', 0.95);
    ball(view, focus, 6, '#ffd97a');
    // станция дрожит, когда доходит волна
    const gone = seconds * VP >= p.d && t > 0 && t < 9;
    const jolt = gone ? Math.sin(clock * 40) * (seconds * VS >= p.d ? 4 : 1.5) : 0;
    poly(view, [[station[0] - 14 + jolt, ground], [station[0] - 14 + jolt, ground - 22], [station[0] + jolt, ground - 34], [station[0] + 14 + jolt, ground - 22], [station[0] + 14 + jolt, ground]], '#c8a878');
    text(view, 'сейсмограф', station[0] - 6, ground - 42, '#cfd8ff');
    // бумажная лента
    const top = h * 0.6;
    const tall = h * 0.25;
    view.ctx.fillStyle = '#efe6cf';
    view.ctx.beginPath();
    view.ctx.roundRect(12, top, w - 24, tall, 8);
    view.ctx.fill();
    const px = (s: number) => 24 + ((w - 48) * s) / 180;
    for (let s = 0; s <= 180; s += 30) {
      line(view, px(s), top + 6, px(s), top + tall - 16, 'rgba(120,80,40,0.2)');
      text(view, `${s} с`, px(s), top + tall - 4, '#8a7450');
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
    for (const [at, name, color] of [[tp, 'P', '#2a6fd0'], [ts, 'S', '#c8402a']] as const) {
      if (at > seconds) continue;
      line(view, px(at), top + 6, px(at), top + tall - 16, color, 1.5, [4, 3]);
      text(view, name, px(at) + 8, top + 16, color);
    }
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
    const law = `\\text{высота Солнца в полдень}=90^\\circ-\\varphi+\\delta`;
    if (task) return [law];
    return [law, `\\delta=${n(declination(p.month), 1)}^\\circ,\\quad h=${yellow(n(90 - p.lat + declination(p.month), 1))}^\\circ`, `\\text{день длится }${green(n(daylight(p.lat, p.month), 1))}\\,\\text{ч}`];
  },

  duration: () => 12,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    view.ctx.fillStyle = '#03040c';
    view.ctx.fillRect(0, 0, w, h);
    starfield(view, clock);
    const month = t > 0 && t < 12 ? p.month + t : p.month;
    const centre: P = [w / 2, h * 0.26];
    const rx = w * 0.38;
    const ry = h * 0.17;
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
    for (const m of [3, 6, 9, 12]) text(view, MONTHS[m - 1], at(m)[0], at(m)[1] + (m === 9 ? -R - 16 : R + 24), '#667');
    if (spot[1] < centre[1]) globe();
    sun(view, centre, Math.min(22, w * 0.045));
    if (spot[1] >= centre[1]) globe();
    // пейзаж: что видно с этой широты
    const top = h * 0.56;
    const bottom = h - 40;
    const dec = declination(month);
    const height = 90 - p.lat + dec;
    const warm = Math.max(0, Math.min(1, (height - 12) / 55));
    const pen = view.ctx;
    pen.save();
    pen.beginPath();
    pen.roundRect(12, top, w - 24, bottom - top, 12);
    pen.clip();
    const g = pen.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, blend('#223a66', '#2f7fd8', warm));
    g.addColorStop(1, blend('#8fa5c4', '#bfe4ff', warm));
    pen.fillStyle = g;
    pen.fillRect(12, top, w - 24, bottom - top);
    const horizon = bottom - (bottom - top) * 0.3;
    const sunAt: P = [w / 2, horizon - (horizon - top - 14) * Math.min(1, height / 90)];
    sun(view, sunAt, 11);
    line(view, sunAt[0], sunAt[1] + 14, sunAt[0], horizon, 'rgba(255,255,255,0.45)', 1, [3, 4]);
    text(view, `${ru(height, 0)}°`, sunAt[0] + 26, sunAt[1] + 4, '#fff');
    const frost = height < 22 ? 1 : 0;
    const ground = frost ? '#e8eef8' : warm > 0.55 ? '#4f9e4a' : '#a8903f';
    pen.fillStyle = ground;
    pen.fillRect(12, horizon, w - 24, bottom - horizon);
    const tx = w * 0.22;
    line(view, tx, horizon + 8, tx, horizon - 30, '#5a3b26', 6);
    for (const [dx, dy] of [[-12, -34], [12, -34], [0, -48], [-4, -30]]) {
      if (frost) line(view, tx, horizon - 22, tx + dx, horizon + dy, '#5a3b26', 2.5);
      else ball(view, [tx + dx, horizon + dy], 14, warm > 0.55 ? '#4cae52' : '#e0932f');
    }
    for (let i = 0; i < (frost ? 34 : 0); i++) {
      const y = top + ((noise(i) + clock * 0.08 * (0.6 + noise(i + 5))) % 1) * (bottom - top);
      ball(view, [12 + noise(i + 70) * (w - 24) + Math.sin(clock + i) * 5, y], 2, '#ffffff');
    }
    pen.restore();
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
const RIVER: P[] = [[0.775, 0.34], [0.755, 0.43], [0.695, 0.485], [0.665, 0.56], [0.57, 0.605], [0.49, 0.655], [0.425, 0.668]];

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
    stroke(view, smooth([at([0.3, 0.745]), at([0.38, 0.668]), at([0.45, 0.645])], 10), '#e8d29a', 5);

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
    fill(view, [...path.map(([x, y], i): P => [x, y - wide(i)]), ...path.map(([x, y], i): P => [x, y + wide(i)]).reverse()], '#4aa6dc');
    stroke(view, path, 'rgba(225,246,255,0.85)', 1.6, [5, 14], -clock * (10 + p.sun * 6));

    glow(view, at([0.425, 0.672]), unit * 0.05, '#8fd0ff', 0.6);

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
    arrow([[0.83, 0.17], [0.91, 0.24], [0.9, 0.3]]);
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
    if (!task) text(view, 'Потяни солнце вверх', w * 0.09 + 30, h * 0.27, 'rgba(255,255,255,0.7)');
    c.restore();
    caption(view, p.pick && !task ? `${p.pick}. ${PHASES[p.pick - 1]}` : 'Нажми на кружок');
  },

  judge(p, task) {
    return p.ans === task.target
      ? { ok: true, message: `Верно: это ${PHASES[task.target - 1]}.` }
      : { ok: false, message: `Это ${PHASES[p.ans - 1]}. Нужно другое место.` };
  },
};
