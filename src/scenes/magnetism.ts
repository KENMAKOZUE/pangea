// Поле магнита и электромотор.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, rad, red, ring, vector, yellow, type P } from './common.ts';
import { caption } from './euclid.ts';
import { ball, glow, shade, tint } from './chem-art.ts';
import { backdrop } from './themes.ts';

/** Поле плоского «стержневого магнита»: два полюса в точках (±1, 0), N справа. */
export function field([x, y]: P): P {
  let bx = 0;
  let by = 0;
  for (const [px, q] of [[1, 1], [-1, -1]]) {
    const r3 = Math.max(0.02, Math.hypot(x - px, y) ** 3);
    bx += (q * (x - px)) / r3;
    by += (q * y) / r3;
  }
  return [bx, by];
}

/** Силовая линия от северного полюса до южного или до края. */
function trace(angle: number): P[] {
  let p: P = [1 + 0.18 * Math.cos(angle), 0.18 * Math.sin(angle)];
  const points: P[] = [p];
  for (let i = 0; i < 700; i++) {
    const [bx, by] = field(p);
    const b = Math.hypot(bx, by) || 1;
    p = [p[0] + (bx / b) * 0.05, p[1] + (by / b) * 0.05];
    points.push(p);
    if (Math.hypot(p[0] + 1, p[1]) < 0.18 || Math.hypot(...p) > 9) break;
  }
  return points;
}

const LINES = Array.from({ length: 14 }, (_, i) => trace(((i + 0.5) / 14) * 2 * Math.PI));

/** Во сколько раз поле на расстоянии r см слабее, чем на 10 см (дипольное приближение). */
export const weaker = (r: number) => (r / 10) ** 3;

export const magnet: Scene = {
  section: 'Электромагнетизм',
  nav: 'Магнит',
  title: 'Поле магнита',
  subtitle: 'Силовые линии выходят из северного полюса и входят в южный. Стрелки компасов ложатся вдоль них.',
  params: [
    { key: 'r', label: 'Расстояние до щупа', unit: 'см', color: GREEN, min: 10, max: 40, step: 1, value: 15 },
    { key: 'turn', label: 'Повернуть магнит', unit: '°', color: RED, min: 0, max: 360, step: 15, value: 0 },
  ],
  legend: [[RED, 'север N'], [BLUE, 'юг S'], [YELLOW, 'силовые линии'], [GREEN, 'щуп']],

  makeTask() {
    const [times, r] = pick([[8, 20], [27, 30], [64, 40], [3.375, 15], [15.625, 25]]);
    return {
      text: `Отодвинь щуп так, чтобы поле было в ${ru(times, 3)} раза слабее, чем на расстоянии 10 см.`,
      fixed: { turn: 0 },
      target: r,
      hint: `B\\sim\\dfrac{1}{${green('r')}^3}`,
    };
  },

  formulas(p, task) {
    const law = `B\\approx\\dfrac{k}{${green('r')}^3}\\quad(\\text{далеко от магнита})`;
    if (task) return [law];
    return [law, `\\text{на }${green(p.r)}\\,\\text{см поле слабее в }${yellow(n(weaker(p.r), 2))}\\,\\text{раза, чем на }10`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    const { w, h } = view;
    const unit = Math.min(w / 11, (h - 40) / 7);
    const mid: P = [w * 0.34, (h - 24) / 2];
    const a = rad(p.turn);
    const to = ([x, y]: P): P => [mid[0] + (x * Math.cos(a) - y * Math.sin(a)) * unit, mid[1] - (x * Math.sin(a) + y * Math.cos(a)) * unit];
    for (const points of LINES) {
      view.ctx.globalAlpha = 0.4;
      curve(view, points.map(to), YELLOW, 1.2);
      view.ctx.globalAlpha = 1;
      // бегущие точки показывают направление поля
      for (let i = Math.floor(t * 18) % 30; i < points.length; i += 30) dot(view, to(points[i]), 1.8, YELLOW);
    }
    // компасы по всей плоскости: стрелка вдоль поля
    const step = Math.max(34, unit * 1.25);
    for (let x = step / 2; x < w; x += step) {
      for (let y = step / 2; y < h - 40; y += step) {
        const dx = (x - mid[0]) / unit;
        const dy = (mid[1] - y) / unit;
        const local: P = [dx * Math.cos(a) + dy * Math.sin(a), -dx * Math.sin(a) + dy * Math.cos(a)];
        if (Math.abs(local[0]) < 1.6 && Math.abs(local[1]) < 0.7) continue;
        const [bx, by] = field(local);
        const dir = Math.atan2(bx * Math.sin(a) + by * Math.cos(a), bx * Math.cos(a) - by * Math.sin(a));
        const ux = Math.cos(dir) * 7;
        const uy = -Math.sin(dir) * 7;
        line(view, x, y, x + ux, y + uy, RED, 2);
        line(view, x, y, x - ux, y - uy, BLUE, 2);
      }
    }
    for (const [from, till, color, name] of [[0, 1.3, RED, 'N'], [-1.3, 0, BLUE, 'S']] as const) {
      const c = view.ctx;
      c.fillStyle = color;
      c.beginPath();
      for (const [x, y] of [[from, 0.35], [till, 0.35], [till, -0.35], [from, -0.35]] as P[]) c.lineTo(...to([x, y]));
      c.fill();
      const at = to([(from + till) / 2, 0]);
      text(view, name, at[0], at[1] + 4, '#000');
    }
    // щуп на оси: стрелка тем короче, чем слабее поле
    const axis = 1 + (p.r / 40) * ((w - mid[0]) / unit - 2);
    const probe = to([axis, 0]);
    ring(view, probe, 9, GREEN, 2);
    const long = Math.max(5, 80 / weaker(p.r));
    vector(view, probe, [probe[0] + long * Math.cos(a), probe[1] - long * Math.sin(a)], GREEN);
    const known = !task || t >= 6;
    caption(view, known ? `${p.r} см: поле слабее в ${ru(weaker(p.r), 2)} раза, чем на 10 см` : `Щуп на расстоянии ${p.r} см`);
  },

  judge(p, task) {
    return p.r === task.target
      ? { ok: true, message: `Верно: (${p.r}/10)³ = ${ru(weaker(p.r), 3)}.` }
      : { ok: false, message: `Здесь поле слабее в ${ru(weaker(p.r), 3)} раза. ${p.r > task.target ? 'Слишком далеко.' : 'Слишком близко.'}` };
  },
};

const AREA = 0.01; // м²
const OHM = 2;

/** Мотор с коллектором: средний момент и установившаяся скорость. */
export function motorState(p: Values) {
  const k = (2 / Math.PI) * p.turns * p.B * AREA;
  const stall = (k * p.U) / OHM;
  const omega = Math.max(0, (p.U - (p.load * OHM) / k) / k);
  return { k, stall, omega, rpm: (omega * 60) / (2 * Math.PI), current: omega ? p.load / k : p.U / OHM };
}

export const motor: Scene = {
  section: 'Электромагнетизм',
  nav: 'Электромотор',
  title: 'Как крутится электромотор',
  subtitle: 'Магнит толкает провод с током: одну сторону рамки вверх, другую вниз. Коллектор вовремя меняет направление тока.',
  params: [
    { key: 'U', label: 'Напряжение', unit: 'В', color: RED, min: 1, max: 12, step: 1, value: 6 },
    { key: 'B', label: 'Сила магнитов', unit: 'Тл', color: BLUE, min: 0.1, max: 1, step: 0.1, value: 0.5 },
    { key: 'turns', label: 'Витков в рамке', unit: '', color: PURPLE, min: 10, max: 100, step: 10, value: 50 },
    { key: 'load', label: 'Нагрузка на валу', unit: 'Н·м', color: YELLOW, min: 0, max: 1, step: 0.05, value: 0.1 },
  ],
  legend: [[RED, 'ток и напряжение'], [BLUE, 'магниты'], [GREEN, 'сила на провод'], [YELLOW, 'нагрузка']],

  makeTask() {
    const [turns, B, load] = pick([[50, 0.5, 0.1], [100, 0.5, 0.3], [50, 0.8, 0.4], [80, 0.5, 0.2]]);
    const need = (load * OHM) / motorState({ turns, B, load, U: 1 }).k;
    const target = Math.floor(need) + 1;
    return {
      text: `Нагрузка ${ru(load, 2)} Н·м. Найди наименьшее напряжение, при котором мотор провернётся.`,
      fixed: { turns, B, load },
      target,
      hint: `\\tau=k\\,I,\\quad I=\\dfrac{${red('U')}}{R},\\quad k=\\tfrac{2}{\\pi}NBS,\\;R=2\\,\\text{Ом},\\;S=0{,}01\\,\\text{м}^2`,
    };
  },

  formulas(p, task) {
    const law = `${green('F')}=N${blue('B')}${red('I')}\\,l,\\qquad \\omega=\\dfrac{${red('U')}-I R}{k}`;
    if (task) return [law];
    const { stall, rpm, current } = motorState(p);
    return [law, `\\tau_{\\text{макс}}=${green(n(stall, 2))}\\,\\text{Н·м},\\quad I=${red(n(current, 2))}\\,\\text{А}`,
      `\\text{обороты: }${yellow(n(rpm, 0))}\\,\\text{в минуту}`];
  },

  duration: () => 8,

  draw(view, p, t) {
    const { w, h } = view;
    const { rpm, omega, current } = motorState(p);
    const mid: P = [w * 0.44, h * 0.42];
    const s = Math.min(w * 0.26, h * 0.3);
    const angle = rad(35) + t * omega * 0.08; // замедлено, чтобы было видно
    const c = view.ctx;
    backdrop(view, '#0d1424', '#05070d', '#d89a5a');
    // магниты: объёмные бруски с блеском; тёмнее — слабее поле
    for (const [side, color, name] of [[-1, BLUE, 'S'], [1, RED, 'N']] as const) {
      const x0 = mid[0] + side * s * 1.35 - s * 0.24;
      const y0 = mid[1] - s * 0.85;
      const g = c.createLinearGradient(x0, 0, x0 + s * 0.48, 0);
      g.addColorStop(0, shade(color, 0.6));
      g.addColorStop(0.45, color);
      g.addColorStop(1, shade(color, 0.55));
      c.globalAlpha = 0.45 + p.B * 0.55;
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(x0, y0, s * 0.48, s * 1.7, 6);
      c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = tint(color, 0.7);
      c.lineWidth = 1.5;
      c.stroke();
      text(view, name, mid[0] + side * s * 1.35, mid[1] + 6, '#fff');
    }
    // линии поля идут от N к S; чем сильнее магнит, тем гуще и ярче
    c.globalAlpha = 0.25 + p.B * 0.45;
    for (let i = -3; i <= 3; i++) {
      const yy = mid[1] + i * s * 0.26;
      line(view, mid[0] + s * 1.1, yy, mid[0] - s * 1.1, yy, '#7cc4ff', 1, [2, 7]);
      c.fillStyle = '#7cc4ff';
      c.beginPath();
      c.moveTo(mid[0] - s * 0.1 - 7, yy);
      c.lineTo(mid[0] - s * 0.1 + 2, yy - 4);
      c.lineTo(mid[0] - s * 0.1 + 2, yy + 4);
      c.fill();
    }
    c.globalAlpha = 1;
    // рамка вращается вокруг оси, идущей от зрителя: ширина и высота меняются
    const x = Math.cos(angle) * s * 0.9;
    const y = Math.sin(angle) * s * 0.55;
    const depth: P = [s * 0.35, -s * 0.25];
    const a: P = [mid[0] - x, mid[1] + y];
    const b: P = [mid[0] + x, mid[1] - y];
    const back = ([px, py]: P): P => [px + depth[0], py + depth[1]];
    const width = 2 + p.turns / 25;
    // ось и сама рамка: заливка показывает плоскость витка
    line(view, mid[0] - depth[0] * 0.2, mid[1] - depth[1] * 0.2, ...back(mid), '#8a8f99', 4);
    c.fillStyle = 'rgba(216,154,90,0.16)';
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...back(a));
    c.lineTo(...back(b));
    c.lineTo(...b);
    c.closePath();
    c.fill();
    // свечение обмотки: чем больше ток, тем ярче
    glow(view, [(a[0] + b[0]) / 2 + depth[0] / 2, (a[1] + b[1]) / 2 + depth[1] / 2], s * 0.9, '#ffb060', Math.min(0.35, current / 6));
    curve(view, [a, back(a), back(b), b, a], '#e8a862', width);
    ball(view, mid, 5, '#b9bec9');
    // коллектор: два полукольца на оси, к ним прижаты щётки
    const spin = angle;
    for (const half of [0, 1]) {
      c.strokeStyle = half ? '#c98b4a' : '#e8a862';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(mid[0] - s * 0.3, mid[1] + s * 0.62, 9, spin + half * Math.PI + 0.12, spin + half * Math.PI + Math.PI - 0.12);
      c.stroke();
    }
    // силы на боковые стороны: ток в них идёт в разные стороны
    const push = Math.min(s * 0.8, 14 + current * p.B * p.turns);
    for (const [end, dir] of [[a, Math.sign(Math.cos(angle)) || 1], [b, -(Math.sign(Math.cos(angle)) || 1)]] as const) {
      const at: P = [end[0] + depth[0] / 2, end[1] + depth[1] / 2];
      vector(view, at, [at[0], at[1] + dir * push], GREEN);
      for (let i = 0; i < 3; i++) {
        const k = (((t * current * 0.6 + i / 3) % 1) + 1) % 1;
        const along = end === a ? k : 1 - k;
        dot(view, [end[0] + depth[0] * along, end[1] + depth[1] * along], 3, RED);
      }
    }
    // батарейка и контакты внизу слева: ток входит в рамку через щётки
    const cell: P = [w * 0.12, h * 0.84];
    c.fillStyle = '#2a2f3b';
    c.beginPath();
    c.roundRect(cell[0] - 26, cell[1] - 12, 52, 24, 5);
    c.fill();
    c.fillStyle = YELLOW;
    c.fillRect(cell[0] + 8, cell[1] - 12, 18, 24);
    text(view, `${p.U} В`, cell[0] - 8, cell[1] + 4, '#fff');
    line(view, cell[0] + 26, cell[1], mid[0] - s * 0.55, cell[1], '#667', 2);
    line(view, mid[0] - s * 0.55, cell[1], mid[0] - s * 0.55, mid[1] + s * 0.62, '#667', 2);
    line(view, mid[0] - s * 0.55, mid[1] + s * 0.62, mid[0] - 2, mid[1] + s * 0.62, '#667', 2);
    c.fillStyle = '#c3c7d2';
    c.fillRect(mid[0] - 6, mid[1] + s * 0.62 - 5, 8, 10);
    // барабан с грузом на валу
    const drum: P = [w * 0.86, h * 0.34];
    line(view, ...back(mid), ...drum, '#6b7080', 3);
    ball(view, drum, 16, '#8b90a0');
    ring(view, drum, 16, '#c3c7d2', 2);
    line(view, drum[0], drum[1], drum[0] + 16 * Math.cos(t * omega * 0.08), drum[1] + 16 * Math.sin(t * omega * 0.08), '#fff', 2);
    const size = 12 + p.load * 34;
    const top = h - 70 - size - Math.min(h * 0.3, t * omega * 0.45);
    if (p.load > 0) {
      line(view, drum[0] + 16, drum[1], drum[0] + 16, top, '#aab', 1.5);
      c.fillStyle = YELLOW;
      c.beginPath();
      c.roundRect(drum[0] + 16 - size / 2, top, size, size, 3);
      c.fill();
    }
    caption(view, omega ? `${ru(rpm, 0)} оборотов в минуту, ток ${ru(current, 2)} А` : `Не проворачивается: момента не хватает, ток ${ru(current, 1)} А греет обмотку`);
  },

  judge(p, task) {
    if (p.U === task.target) return { ok: true, message: `Верно: при ${task.target} В мотор уже крутится.` };
    return { ok: false, message: motorState(p).omega ? 'Крутится, но хватило бы и меньшего напряжения.' : 'Мотор стоит: напряжения мало.' };
  },
};
