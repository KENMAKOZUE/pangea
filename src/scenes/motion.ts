// Горки, вращение, резонанс, закон Бернулли и тепловой двигатель.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { ball, blend, flame, glow, tint } from './chem-art.ts';
import { fill, gradient, stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, snap, split, stage } from './kit.ts';
import { panel } from './themes.ts';
import { noise } from './sky.ts';

const G = 9.81;

// ——— Горки и энергия ———

const TRACK = 60; // длина участка, м
const BOTTOM = 1; // высота впадины, м
const ease = (s: number) => (1 - Math.cos(Math.PI * clamp(s, 0, 1))) / 2;

/** Высота рельсов: спуск со старта, впадина, вторая горка и ровный конец. */
export function hill(x: number, top: number, second: number) {
  if (x < 20) {
    // уклон есть с самого начала, иначе трение не даст тележке тронуться
    const s = clamp(x / 20, 0, 1);
    return top + (BOTTOM - top) * (1.5 * s - 0.5 * s ** 3);
  }
  if (x < 36) return BOTTOM + (second - BOTTOM) * ease((x - 20) / 16);
  if (x < 50) return second + (BOTTOM - second) * ease((x - 36) / 14);
  return BOTTOM + 3 * ease((x - 50) / 10);
}

/** Где тележка через t секунд. mu — коэффициент трения в сотых. */
export function ride(top: number, second: number, mu: number, t: number) {
  let x = 0.02;
  let v = 0; // вдоль рельсов, знак — направление
  let lost = 0;
  let over = false;
  const dt = 0.005;
  for (let s = 0; s < t; s += dt) {
    const slope = (hill(x + 0.01, top, second) - hill(x - 0.01, top, second)) / 0.02;
    const cos = 1 / Math.hypot(1, slope);
    const pull = -G * slope * cos;
    const drag = (mu / 100) * G * cos;
    let next = v + pull * dt;
    // трение против движения и само по себе не разворачивает
    next = Math.abs(next) <= drag * dt ? 0 : next - Math.sign(next) * drag * dt;
    lost += drag * Math.abs(next) * dt;
    v = next;
    x += v * cos * dt;
    if (x < 0.02) { x = 0.02; v = 0; }
    if (x > TRACK - 0.02) { x = TRACK - 0.02; v = 0; }
    if (x > 36) over = true;
  }
  return { x, v: Math.abs(v), height: hill(x, top, second), lost, over };
}

export const coaster: Scene = {
  drag: true,
  tap(view, p, x, y): Values {
    const key = x < view.w * 0.3 ? 'H' : 'h2';
    const unit = (view.h - 150) / 22;
    return { ...p, [key]: snap((view.h - 46 - y) / unit, key === 'H' ? 4 : 2, key === 'H' ? 20 : 18, 1) };
  },
  section: 'Механика',
  nav: 'Горки и энергия',
  title: 'Высота превращается в скорость',
  subtitle: 'Тележка съезжает без мотора: запас высоты переходит в скорость и обратно. Тяни горки мышью и пусти тележку.',
  params: [
    { key: 'H', label: 'Высота старта', unit: 'м', color: BLUE, min: 4, max: 20, step: 1, value: 14 },
    { key: 'h2', label: 'Вторая горка', unit: 'м', color: PURPLE, min: 2, max: 18, step: 1, value: 10 },
    { key: 'mu', label: 'Трение, сотые доли', unit: '', color: RED, min: 0, max: 15, step: 1, value: 3 },
  ],
  legend: [[BLUE, 'запас высоты'], [YELLOW, 'энергия движения'], [RED, 'ушло в нагрев']],

  makeTask() {
    const H = pick([6, 8, 11, 14, 17, 20]);
    const speed = Math.sqrt(2 * G * (H - BOTTOM));
    return {
      text: `Трения нет. С какой высоты пустить тележку, чтобы внизу, на высоте ${BOTTOM} м, скорость была ${ru(speed)} м/с?`,
      fixed: { mu: 0 },
      target: H,
      hint: `mg(H-h)=\\dfrac{mv^2}{2}`,
    };
  },

  formulas(p, task) {
    const law = `mgh+\\dfrac{mv^2}{2}+Q=\\text{const}`;
    if (task) return [law];
    return [law, `v=\\sqrt{2g(${blue('H')}-h)}\\approx ${yellow(n(Math.sqrt(2 * G * (p.H - BOTTOM))))}\\,\\text{м/с внизу без трения}`];
  },

  duration: () => 14,

  draw(view, p, t) {
    const { w, h } = view;
    const c = view.ctx;
    stage(view, '#101b3d', '#3b2a4e', '#7cc4ff');
    const ground = h - 46;
    // луна и два ряда далёких гор: глубина вместо пустого неба
    glow(view, [w * 0.82, h * 0.2], 70, '#cfe0ff', 0.2);
    ball(view, [w * 0.82, h * 0.2], 15, '#e8efff');
    for (const [seed, lift, color] of [[11, 0.55, 'rgba(70,80,140,0.35)'], [23, 0.42, 'rgba(50,55,105,0.5)']] as const) {
      const ridge: P[] = [[0, ground]];
      for (let x = 0; x <= w + 20; x += 20) ridge.push([x, ground - h * lift * (0.35 + 0.65 * noise(Math.floor(x / 60) + seed)) * (0.5 + 0.5 * Math.sin(x * 0.011 + seed))]);
      ridge.push([w, ground]);
      fill(view, ridge, color);
    }
    const unit = (h - 150) / 22;
    const px = (x: number) => 18 + (x / TRACK) * (w - 36);
    const py = (y: number) => ground - y * unit;
    for (let i = 0; i < 40; i++) dot(view, [noise(i) * w, noise(i + 60) * h * 0.45], 0.8, '#ffffff', 0.4);
    const rail: P[] = [];
    for (let i = 0; i <= 160; i++) rail.push([px((i / 160) * TRACK), py(hill((i / 160) * TRACK, p.H, p.h2))]);
    fill(view, [[px(0), ground], ...rail, [px(TRACK), ground]], gradient(view, 0, py(20), 0, ground, [[0, 'rgba(124,196,255,0.22)'], [1, 'rgba(60,40,90,0.55)']]));
    // опоры
    for (let x = 3; x < TRACK; x += 4) line(view, px(x), py(hill(x, p.H, p.h2)) + 3, px(x), ground, 'rgba(190,200,235,0.25)', 2);
    stroke(view, rail, 'rgba(255,217,122,0.25)', 9);
    // шпалы поперёк пути и две нитки рельса
    for (let i = 2; i < rail.length - 1; i += 4) {
      const [ax, ay] = rail[i - 1];
      const [bx, by] = rail[i + 1];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      line(view, rail[i][0] - ((by - ay) / len) * 5, rail[i][1] + ((bx - ax) / len) * 5, rail[i][0] + ((by - ay) / len) * 5, rail[i][1] - ((bx - ax) / len) * 5, 'rgba(120,90,60,0.9)', 2);
    }
    stroke(view, rail, '#e9edf8', 3.5);
    stroke(view, rail.map(([x, y]): P => [x, y + 3]), 'rgba(120,130,160,0.8)', 1.5);
    fill(view, [[0, ground], [w, ground], [w, h], [0, h]], '#141c2c');
    // черта стартовой высоты
    line(view, 8, py(p.H), w - 8, py(p.H), tint('#7cc4ff', 0.5), 1, [4, 5]);
    text(view, `${p.H} м`, 12, py(p.H) - 6, BLUE, 'left');
    text(view, `${p.h2} м`, px(36), py(p.h2) - 24, PURPLE);

    const now = ride(p.H, p.h2, p.mu, t);
    const slope = (hill(now.x + 0.1, p.H, p.h2) - hill(now.x - 0.1, p.H, p.h2)) / 0.2;
    const tilt = Math.atan((-slope * unit) / ((w - 36) / TRACK));
    // шлейф: где тележка была мгновение назад, чем быстрее, тем длиннее
    // искры от трения: чем больше потерянной энергии, тем их больше
    if (p.mu > 0 && now.v > 1) for (let i = 0; i < 6; i++) {
      const born = ride(p.H, p.h2, p.mu, Math.max(0, t - noise(i + Math.floor(t * 8)) * 0.3));
      dot(view, [px(born.x) + (noise(i + 3) - 0.5) * 6, py(born.height) - 3 - noise(i) * 8], 1.5, '#ffb04a', 0.8);
    }
    for (let k = 1; k <= 7; k++) {
      const before = ride(p.H, p.h2, p.mu, Math.max(0, t - k * 0.07));
      glow(view, [px(before.x), py(before.height) - 8], 11 - k, '#ffd97a', Math.min(0.4, now.v / 40) * (1 - k / 8));
    }
    c.save();
    c.translate(px(now.x), py(now.height));
    c.rotate(tilt);
    glow(view, [0, -10], 30, '#ffd97a', 0.15 + now.v / 50);
    c.fillStyle = gradient(view, 0, -20, 0, -5, [[0, '#ff8a7a'], [1, '#a8332c']]);
    c.beginPath();
    c.roundRect(-16, -20, 32, 15, 5);
    c.fill();
    ball(view, [-7, -24], 5, '#ffd9b0');
    ball(view, [7, -24], 5, '#ffd9b0');
    for (const x of [-9, 9]) ball(view, [x, -4], 4.5, '#8b93a8');
    c.restore();

    // столбики энергии: доли от начального запаса
    const total = G * p.H;
    const parts: [string, number, string][] = [['высота', G * now.height, BLUE], ['движение', (now.v * now.v) / 2, YELLOW], ['нагрев', now.lost, RED]];
    const tall = Math.min(78, h * 0.2);
    const step = w < 480 ? 62 : 80;
    const left = w - step * 3 - 10;
    panel(view, left, 28, step * 3, tall + 34, '#7cc4ff', 0.08);
    parts.forEach(([name, value, color], i) => {
      const x = left + step * i + step / 2;
      const size = clamp(value / total, 0, 1) * tall;
      c.fillStyle = tint(color, 0.85);
      c.fillRect(x - 12, 34 + tall - size, 24, size);
      text(view, name, x, tall + 54, color);
    });
    hint(view, 'Тяни мышью: слева — старт, дальше — вторая горка');
    finish(view, t === 0 ? 'Нажми «Запустить»' : p.h2 > p.H - 1 && !now.over ? `Горка слишком высока. Скорость ${ru(now.v)} м/с` : `Скорость ${ru(now.v)} м/с, высота ${ru(now.height)} м`);
  },

  judge(p, task) {
    return judged(p.H === task.target, `Верно: с ${task.target} м.`, p.H > task.target ? 'Слишком высоко: внизу будет быстрее.' : 'Слишком низко: внизу будет медленнее.');
  },
};

// ——— Вращение ———

const BODY = 1.2; // момент инерции тела без рук, кг·м²
const ARM = 3.5; // масса одной руки, кг
/** reach — разведение рук в процентах. */
export const inertia = (reach: number) => BODY + 2 * ARM * (0.15 + 0.65 * (reach / 100)) ** 2;
/** Обороты в секунду: момент импульса сохраняется. */
export const spinRate = (reach: number, start: number) => (start * inertia(100)) / inertia(reach);
/** Прецессия волчка, рад/с: Ω = m·g·r / (I·ω). */
export const precession = (rev: number) => (0.5 * G * 0.06) / (0.0009 * TAU * rev);

export const spin: Scene = {
  drag: true,
  alive: true,
  tap(view, p, x, _y, first): Values | null {
    if (p.what === 2) return first === false ? { ...p, fast: snap(p.gs + ((x - p.gx) / view.w) * 60, 8, 40, 1) } : { gx: x, gs: p.fast };
    const box = split(view, 0.64)[0];
    return { arms: snap((Math.abs(x - (box.x + box.w / 2)) / (box.w * 0.3)) * 100, 0, 100, 5) };
  },
  section: 'Механика',
  nav: 'Вращение',
  title: 'Почему фигурист ускоряется, прижимая руки',
  subtitle: 'Пока никто не подкручивает, момент импульса не меняется: руки ближе к оси — вращение быстрее. Волчок под тяжестью не падает, а кружится.',
  params: [
    { key: 'what', label: 'Что крутим: 1 фигурист, 2 волчок', unit: '', color: PURPLE, min: 1, max: 2, step: 1, value: 1 },
    { key: 'arms', label: 'Руки разведены', unit: '%', color: BLUE, min: 0, max: 100, step: 5, value: 100 },
    { key: 'w0', label: 'Вращение с раскинутыми руками', unit: 'об/с', color: YELLOW, min: 0.5, max: 2, step: 0.25, value: 1 },
    { key: 'fast', label: 'Раскрутка волчка', unit: 'об/с', color: GREEN, min: 8, max: 40, step: 1, value: 20 },
  ],
  legend: [[BLUE, 'момент инерции I'], [YELLOW, 'скорость вращения ω'], [GREEN, 'ось волчка']],

  makeTask() {
    const w0 = pick([0.5, 1, 1.5]);
    const arms = pick([0, 20, 35, 50]);
    const target = +spinRate(arms, w0).toFixed(1);
    return {
      text: `Фигурист крутится с раскинутыми руками: ${ru(w0, 2)} об/с. Насколько их прижать, чтобы стало ${ru(target)} об/с?`,
      fixed: { what: 1, w0 },
      target: arms,
      hint: `I_1\\omega_1=I_2\\omega_2`,
    };
  },

  formulas(p, task) {
    if (p.what === 2) return [`\\Omega=\\dfrac{mgr}{I\\omega}`, `\\text{быстрее волчок — медленнее кружится ось}`];
    const law = `L=I\\omega=\\text{const}`;
    if (task) return [law];
    return [law, `I=${blue(n(inertia(p.arms), 2))}\\,\\text{кг}{\\cdot}\\text{м}^2,\\ \\omega=${yellow(n(spinRate(p.arms, p.w0), 2))}\\,\\text{об/с}`];
  },

  duration: () => 6,

  draw(view, p, _t, _task, clock = 0) {
    const c = view.ctx;
    const [main, side] = split(view, 0.64);
    stage(view, '#0f1d38', '#0a1020', '#8fd0ff');
    const mid = main.x + main.w / 2;
    const floor = main.y + main.h - 18;
    const size = Math.min(main.h * 0.8, main.w * 0.75);
    if (p.what === 2) {
      const angle = precession(p.fast) * clock;
      const tip: P = [mid, floor];
      const lean = 0.42;
      const axis = size * 0.72;
      const head: P = [mid + Math.sin(lean) * Math.cos(angle) * axis, floor - Math.cos(lean) * axis + Math.sin(angle) * axis * 0.1];
      glow(view, tip, size * 0.5, '#8ce99a', 0.14);
      // круг, по которому ходит верх оси
      c.strokeStyle = 'rgba(140,233,154,0.4)';
      c.setLineDash([5, 6]);
      c.beginPath();
      c.ellipse(mid, floor - Math.cos(lean) * axis, Math.sin(lean) * axis, axis * 0.1, 0, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      const at = (k: number): P => [tip[0] + (head[0] - tip[0]) * k, tip[1] + (head[1] - tip[1]) * k];
      line(view, ...tip, ...head, GREEN, 6);
      const tilt = Math.atan2(head[0] - tip[0], tip[1] - head[1]);
      c.save();
      c.translate(...at(0.55));
      c.rotate(tilt);
      c.fillStyle = gradient(view, -size * 0.3, 0, size * 0.3, 0, [[0, '#3b2f66'], [0.45, '#c9a7ff'], [1, '#2a2050']]);
      c.beginPath();
      c.ellipse(0, 0, size * 0.3, size * 0.085, 0, 0, TAU);
      c.fill();
      // метки на диске показывают раскрутку
      for (let i = 0; i < 6; i++) {
        const a = clock * p.fast * 0.9 + (i / 6) * TAU;
        dot(view, [Math.cos(a) * size * 0.24, Math.sin(a) * size * 0.06], 3, '#ffd97a', Math.sin(a) > 0 ? 1 : 0.35);
      }
      c.restore();
      ball(view, head, 7, '#d8ffe0');
      line(view, main.x + 20, floor, main.x + main.w - 20, floor, 'rgba(255,255,255,0.25)', 2);
    } else {
      const rev = spinRate(p.arms, p.w0);
      const turn = clock * rev * TAU * 0.5; // показываем вдвое медленнее
      // лёд
      for (let i = 1; i < 4; i++) {
        c.strokeStyle = `rgba(160,215,255,${0.35 - i * 0.08})`;
        c.beginPath();
        c.ellipse(mid, floor, size * 0.18 * i, size * 0.035 * i, 0, 0, TAU);
        c.stroke();
      }
      const shoulder = floor - size * 0.66;
      const reach = size * (0.08 + 0.34 * (p.arms / 100));
      const hands = [0, Math.PI].map((shift) => {
        const a = turn + shift;
        return { at: [mid + Math.cos(a) * reach, shoulder + Math.sin(a) * reach * 0.22] as P, front: Math.sin(a) > 0 };
      });
      const arm = (hand: (typeof hands)[number]) => {
        stroke(view, [[mid, shoulder], [mid + (hand.at[0] - mid) * 0.55, hand.at[1] + size * 0.045], hand.at], hand.front ? '#f0c4a8' : '#a98576', 7);
        ball(view, hand.at, 6, '#ffd9c0');
      };
      // орбита рук: чем шире, тем медленнее вращение
      c.strokeStyle = 'rgba(255,217,122,0.28)';
      c.setLineDash([4, 6]);
      c.beginPath();
      c.ellipse(mid, shoulder, reach, reach * 0.22, 0, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      hands.filter((q) => !q.front).forEach(arm);
      // подол разлетается тем шире, чем быстрее вращение
      const flare = size * (0.12 + 0.025 * Math.min(6, rev));
      c.fillStyle = gradient(view, mid - flare, 0, mid + flare, 0, [[0, '#34479a'], [0.5, '#8fd0ff'], [1, '#34479a']]);
      c.beginPath();
      c.ellipse(mid, floor - size * 0.3, flare, size * 0.028, 0, 0, TAU);
      c.fill();
      // ноги, платье, голова
      stroke(view, [[mid, floor - size * 0.34], [mid - size * 0.015, floor - 4]], '#e8b9a0', 9);
      stroke(view, [[mid, floor - size * 0.34], [mid + Math.cos(turn) * size * 0.14, floor - size * 0.19], [mid + Math.cos(turn) * size * 0.05, floor - size * 0.1]], '#e8b9a0', 7);
      line(view, mid - 12, floor - 1, mid + 10, floor - 1, '#dfe9ff', 3);
      fill(view, [[mid - size * 0.055, shoulder - 4], [mid + size * 0.055, shoulder - 4], [mid + size * 0.025, floor - size * 0.47], [mid + size * 0.12, floor - size * 0.3], [mid - size * 0.12, floor - size * 0.3], [mid - size * 0.025, floor - size * 0.47]], gradient(view, mid - size * 0.12, 0, mid + size * 0.12, 0, [[0, '#4a68c8'], [0.5, '#8fd0ff'], [1, '#34479a']]));
      ball(view, [mid, shoulder - size * 0.085], size * 0.06, '#ffd9c0');
      ball(view, [mid - Math.cos(turn) * size * 0.045, shoulder - size * 0.13], size * 0.032, '#b0643c');
      hands.filter((q) => q.front).forEach(arm);
      // следы скорости
      for (let i = 1; i <= 8; i++) {
        const a = turn - i * 0.13 * rev;
        dot(view, [mid + Math.cos(a) * reach, shoulder + Math.sin(a) * reach * 0.22], 4, '#ffd97a', 0.4 - i * 0.045);
      }
    }
    if (p.what === 2) {
      panel(view, side.x, side.y, side.w, side.h, '#c9a7ff', 0.07);
      const mx = side.x + side.w / 2;
      text(view, 'Раскрутка диска', mx, side.y + 24, '#c9d2e8');
      text(view, `${p.fast} об/с`, mx, side.y + 42, YELLOW);
      text(view, 'Круг оси за', mx, side.y + side.h - 34, '#c9d2e8');
      text(view, `${ru(TAU / precession(p.fast))} с`, mx, side.y + side.h - 16, GREEN);
    } else {
      const at = plot(view, side, [{ color: YELLOW, value: (a) => spinRate(a, p.w0) }], { xmax: 100, ymax: spinRate(0, p.w0) * 1.1, x: 'руки, %', y: 'об/с' });
      mark(view, at(p.arms, spinRate(p.arms, p.w0)), YELLOW);
    }
    hint(view, p.what === 2 ? 'Тяни вбок: меняется раскрутка волчка' : 'Тяни руки фигуриста: ближе к телу или дальше');
    finish(view, p.what === 2 ? 'Волчок не падает, а водит осью по кругу' : `Вращение: ${ru(spinRate(p.arms, p.w0), 2)} об/с`);
  },

  judge(p, task) {
    return judged(Math.abs(p.arms - task.target) <= 5, 'Верно: именно столько оборотов.', p.arms > task.target ? 'Крутится медленнее нужного: руки ближе к телу.' : 'Крутится быстрее нужного: руки дальше.');
  },
};

// ——— Резонанс ———

export const natural = (k: number, m: number) => Math.sqrt(k / m) / TAU;
/** Частота, на которой размах наибольший: чуть ниже собственной, если есть затухание. z — затухание в сотых. */
export const peakFrequency = (f0: number, z: number) => f0 * Math.sqrt(Math.max(0, 1 - 2 * (z / 100) ** 2));
/** Во сколько раз размах больше, чем при медленном толкании. z — затухание в сотых. */
export function response(f: number, f0: number, z: number) {
  const r = f / f0;
  return 1 / Math.hypot(1 - r * r, 2 * (z / 100) * r);
}

export const resonance: Scene = {
  drag: true,
  alive: true,
  tap(view, p, x): Values {
    const graph = split(view, 0.42)[1];
    return { ...p, f: snap(((x - graph.x - 14) / (graph.w - 26)) * 3, 0.2, 3, 0.05) };
  },
  section: 'Механика',
  nav: 'Резонанс',
  title: 'Слабые толчки — большой размах',
  subtitle: 'Груз на пружине раскачивают снизу. Если толчки попадают в такт собственным колебаниям, размах растёт во много раз.',
  params: [
    { key: 'f', label: 'Частота толчков', unit: 'Гц', color: YELLOW, min: 0.2, max: 3, step: 0.05, value: 0.6 },
    { key: 'k', label: 'Жёсткость пружины', unit: 'Н/м', color: PURPLE, min: 10, max: 120, step: 5, value: 40 },
    { key: 'm', label: 'Масса груза', unit: 'кг', color: BLUE, min: 0.5, max: 4, step: 0.5, value: 1 },
    { key: 'z', label: 'Затухание, сотые доли', unit: '', color: RED, min: 5, max: 40, step: 1, value: 10 },
  ],
  legend: [[YELLOW, 'толчки'], [BLUE, 'груз'], [RED, 'собственная частота']],

  makeTask() {
    const [k, m] = pick([[40, 1], [90, 1], [20, 2], [80, 0.5], [60, 3], [120, 1.5], [50, 2]]);
    const target = peakFrequency(natural(k, m), 10);
    return {
      text: `Пружина ${k} Н/м, груз ${ru(m)} кг. С какой частотой толкать, чтобы раскачать сильнее всего?`,
      fixed: { k, m, z: 10 },
      target,
      hint: `f_{\\max}=f_0\\sqrt{1-2\\zeta^2}\\approx f_0=\\dfrac{1}{2\\pi}\\sqrt{\\dfrac{k}{m}}`,
    };
  },

  formulas(p, task) {
    const law = `f_0=\\dfrac{1}{2\\pi}\\sqrt{\\dfrac{k}{m}}`;
    if (task) return [law];
    return [law, `f_0\\approx ${red(n(natural(p.k, p.m), 2))}\\,\\text{Гц},\\ \\text{размах больше в }${yellow(n(response(p.f, natural(p.k, p.m), p.z), 1))}\\,\\text{раз}`];
  },

  duration: () => 6,

  draw(view, p, _t, task, clock = 0) {
    const [main, graph] = split(view, 0.42);
    stage(view, '#141238', '#0a0c1c', '#c9a7ff');
    const f0 = natural(p.k, p.m);
    const gain = response(p.f, f0, p.z);
    const r = p.f / f0;
    const lag = Math.atan2(2 * (p.z / 100) * r, 1 - r * r);
    const mid = main.x + main.w / 2;
    const unit = main.h / 26;
    const push = Math.sin(TAU * p.f * clock) * unit * 0.9;
    const move = Math.sin(TAU * p.f * clock - lag) * unit * 0.9 * gain;
    const roof = main.y + 14 + push;
    const rest = main.y + main.h * 0.56;
    const weight = 16 + p.m * 5;
    const top = clamp(rest + move - weight, roof + 20, main.y + main.h - weight * 2 - 4);
    panel(view, main.x, main.y, main.w, main.h, '#c9a7ff', 0.05);
    fill(view, [[mid - 55, roof - 8], [mid + 55, roof - 8], [mid + 55, roof], [mid - 55, roof]], YELLOW);
    const coil: P[] = [[mid, roof]];
    for (let i = 1; i < 22; i++) coil.push([mid + (i % 2 ? 14 : -14), roof + ((top - roof) * i) / 22]);
    coil.push([mid, top]);
    curve(view, coil, '#d9ccff', 1.5 + p.k / 45);
    glow(view, [mid, top + weight], weight * 2.4, '#7cc4ff', 0.12 + Math.min(0.4, gain / 14));
    view.ctx.fillStyle = gradient(view, mid - weight, 0, mid + weight, 0, [[0, '#2c5a8c'], [0.45, '#9ad1ff'], [1, '#234a75']]);
    view.ctx.beginPath();
    view.ctx.roundRect(mid - weight, top, weight * 2, weight * 2, 7);
    view.ctx.fill();
    line(view, main.x + 14, rest, main.x + main.w - 14, rest, 'rgba(255,255,255,0.2)', 1, [4, 6]);
    const peak = response(f0, f0, p.z) * 1.1;
    const at = plot(view, graph, [{ color: '#c9a7ff', value: (f) => response(f, f0, p.z), width: 2.5 }], { xmax: 3, ymax: peak, x: 'частота толчков, Гц', y: 'размах', till: 3 });
    if (!task) {
      line(view, ...at(f0, 0), ...at(f0, peak), tint('#ff8a7a', 0.7), 1.2, [4, 4]);
      text(view, `${ru(f0, 2)} Гц`, at(f0, peak)[0] + 4, at(f0, peak)[1] + 10, RED, 'left');
    }
    mark(view, at(p.f, Math.min(peak, gain)), YELLOW);
    hint(view, 'Тяни по графику: меняется частота толчков');
    finish(view, `Размах больше толчка в ${ru(gain)} раз`);
  },

  judge(p, task) {
    return judged(Math.abs(p.f - task.target) <= 0.06, `Резонанс! Наибольший размах на ${ru(task.target, 2)} Гц.`, p.f > task.target ? 'Толкаешь слишком часто.' : 'Толкаешь слишком редко.');
  },
};

// ——— Закон Бернулли ———

export const AIR = 1.2; // кг/м³
/** neck — ширина узкого места в процентах от трубы. Плоская труба: скорость обратно пропорциональна ширине. */
export const venturi = (v: number, neck: number) => {
  const fast = (v * 100) / neck;
  return { fast, drop: (AIR / 2) * (fast * fast - v * v) };
};
/** Коэффициент подъёмной силы тонкого крыла; после 15° поток срывается. */
export const liftFactor = (deg: number) => (deg <= 15 ? (TAU * deg * Math.PI) / 180 : Math.max(0.7, 1.64 - (deg - 15) * 0.12));

export const bernoulli: Scene = {
  drag: true,
  alive: true,
  tap(view, p, _x, y, first): Values | null {
    if (first !== false) return { gy: y, gn: p.neck, ga: p.a };
    return p.what === 2
      ? { a: snap(p.ga + (p.gy - y) / 6, 0, 24, 1) }
      : { neck: snap(p.gn + ((y - p.gy) / view.h) * 120, 25, 100, 5) };
  },
  section: 'Механика',
  nav: 'Закон Бернулли',
  title: 'Где поток быстрее, там давление меньше',
  subtitle: 'В узком месте трубы воздух разгоняется и давит на стенки слабее. На крыле сверху поток быстрее, и крыло тянет вверх.',
  params: [
    { key: 'what', label: 'Что обдуваем: 1 труба, 2 крыло', unit: '', color: PURPLE, min: 1, max: 2, step: 1, value: 1 },
    { key: 'v', label: 'Скорость потока', unit: 'м/с', color: YELLOW, min: 5, max: 40, step: 1, value: 15 },
    { key: 'neck', label: 'Ширина узкого места', unit: '%', color: BLUE, min: 25, max: 100, step: 5, value: 45 },
    { key: 'a', label: 'Наклон крыла', unit: '°', color: GREEN, min: 0, max: 24, step: 1, value: 6 },
  ],
  legend: [[BLUE, 'высокое давление'], [RED, 'низкое давление'], [YELLOW, 'скорость']],

  makeTask() {
    const v = pick([8, 10, 12, 15]);
    const neck = pick([25, 40, 50]);
    const fast = venturi(v, neck).fast;
    return {
      text: `Воздух входит в трубу со скоростью ${v} м/с. Насколько сузить середину, чтобы там стало ${ru(fast)} м/с?`,
      fixed: { what: 1, v },
      target: neck,
      hint: `S_1v_1=S_2v_2`,
    };
  },

  formulas(p, task) {
    const law = `p+\\dfrac{\\rho v^2}{2}=\\text{const}`;
    if (p.what === 2) return [law, `F=C_y\\,\\dfrac{\\rho v^2}{2}S,\\ C_y\\approx ${green(n(liftFactor(p.a), 2))}`];
    if (task) return [law];
    const { fast, drop } = venturi(p.v, p.neck);
    return [law, `v_2=${yellow(n(fast))}\\,\\text{м/с},\\ \\Delta p\\approx ${red(n(drop, 0))}\\,\\text{Па}`];
  },

  duration: () => 6,

  draw(view, p, _t, _task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    stage(view, '#0b1a2e', '#070d18', '#7cc4ff');
    const mid = h * 0.45;
    if (p.what === 2) {
      const chord = Math.min(w * 0.55, h * 0.8);
      const x0 = w / 2 - chord / 2;
      const tilt = (p.a * Math.PI) / 180;
      const stall = p.a > 15;
      for (let i = 0; i < 11; i++) {
        const base = mid + (i - 5) * h * 0.055;
        const above = i < 5.5;
        const path = (x: number) => {
          const u = (x - w / 2) / (chord * 0.55);
          const near = Math.exp(-u * u * 1.6) * Math.exp(-((i - 5.2) ** 2) / 14);
          let y = base - near * (above ? chord * (0.06 + tilt * 0.2) : chord * (0.012 - tilt * 0.12));
          y += clamp((x - w / 2) / chord, 0, 1) * chord * tilt * 0.55 * Math.exp(-((i - 5) ** 2) / 20);
          if (stall && above && i > 1 && x > w / 2 - chord * 0.2) y += Math.sin(x * 0.06 - clock * 9 + i * 2) * Math.min(14, (x - w / 2 + chord * 0.2) * 0.08);
          return y;
        };
        const points: P[] = [];
        for (let x = 0; x <= w; x += 8) points.push([x, path(x)]);
        curve(view, points, above ? 'rgba(255,138,122,0.45)' : 'rgba(124,196,255,0.45)', 1.3);
        const speed = p.v * (above ? 1 + 0.25 * Math.min(p.a, 15) / 15 : 1 - 0.15 * Math.min(p.a, 15) / 15);
        for (let k = 0; k < 4; k++) {
          const x = ((clock * speed * 9 + k * (w / 4) + noise(i) * 90) % w);
          dot(view, [x, path(x)], 2.4, YELLOW, 0.85);
        }
      }
      // сам профиль
      c.save();
      c.translate(x0 + chord * 0.3, mid);
      c.rotate(tilt);
      c.fillStyle = gradient(view, 0, -chord * 0.1, 0, chord * 0.06, [[0, '#eef3ff'], [1, '#6c7896']]);
      c.beginPath();
      c.moveTo(-chord * 0.3, 0);
      c.bezierCurveTo(-chord * 0.26, -chord * 0.11, chord * 0.12, -chord * 0.11, chord * 0.7, 0);
      c.bezierCurveTo(chord * 0.3, chord * 0.025, -chord * 0.22, chord * 0.045, -chord * 0.3, 0);
      c.fill();
      c.restore();
      const force = (AIR / 2) * p.v * p.v * liftFactor(p.a); // на 1 м² крыла
      vector(view, [w / 2, mid - 6], [w / 2, mid - 6 - Math.min(h * 0.3, force * 0.09)], GREEN);
      text(view, 'низкое давление', 14, 44, RED, 'left');
      text(view, 'высокое давление', 14, h - 52, BLUE, 'left');
      hint(view, 'Тяни вверх и вниз: меняется наклон крыла');
      finish(view, stall ? 'Поток сорвался: подъёмная сила упала' : `Подъёмная сила: ${ru(force, 0)} Н на квадратный метр крыла`);
      return;
    }
    const { fast, drop } = venturi(p.v, p.neck);
    const wide = h * 0.15;
    const left = 16;
    const right = w - 16;
    /** Полуширина трубы в точке x. */
    const half = (x: number) => {
      const u = clamp(1 - Math.abs((x - w / 2) / ((right - left) * 0.26)), 0, 1);
      return wide * (1 - (1 - p.neck / 100) * ease(u * 1.4));
    };
    const top: P[] = [];
    const bottom: P[] = [];
    for (let x = left; x <= right; x += 6) {
      top.push([x, mid - half(x)]);
      bottom.push([x, mid + half(x)]);
    }
    const hot = clamp(drop / 2500, 0, 1);
    fill(view, [...top, ...[...bottom].reverse()], gradient(view, left, 0, right, 0, [[0, 'rgba(70,140,230,0.45)'], [0.5, tint(blend('#468ce6', '#ff6a5a', hot), 0.45)], [1, 'rgba(70,140,230,0.45)']]));
    stroke(view, top, '#dce8ff', 3);
    stroke(view, bottom, '#dce8ff', 3);
    // частицы идут медленнее в широкой части
    for (let i = 0; i < 60; i++) {
      const lane = noise(i + 5) * 1.7 - 0.85;
      // равные промежутки по времени прохода дают сгущение там, где медленно
      const phase = (noise(i) + clock * p.v * 0.012) % 1;
      let total = 0;
      for (let x = left; x < right; x += 8) total += half(x);
      let left_ = phase * total;
      let x = left;
      while (x < right - 8 && left_ > half(x)) { left_ -= half(x); x += 8; }
      x += (left_ / half(x)) * 8;
      dot(view, [x, mid + lane * half(x)], 2.6, YELLOW, 0.9);
    }
    // манометры: чем выше столбик, тем больше давление
    const tube = (x: number, level: number, color: string) => {
      const base = mid - half(x);
      const tall = h * 0.2;
      line(view, x - 9, base - tall, x - 9, base, '#aab8d6', 1.5);
      line(view, x + 9, base - tall, x + 9, base, '#aab8d6', 1.5);
      c.fillStyle = tint(color, 0.75);
      c.fillRect(x - 8, base - tall * level, 16, tall * level);
    };
    const low = clamp(0.85 - drop / 3200, 0.06, 0.85);
    tube(w * 0.18, 0.85, BLUE);
    tube(w / 2, low, RED);
    tube(w * 0.82, 0.85, BLUE);
    vector(view, [w * 0.12, mid + wide + 22], [w * 0.12 + 20 + p.v, mid + wide + 22], YELLOW);
    vector(view, [w / 2 - 24, mid + wide + 22], [w / 2 - 24 + Math.min(w * 0.3, 20 + fast), mid + wide + 22], YELLOW);
    text(view, `${p.v} м/с`, w * 0.12 + 12, mid + wide + 42, YELLOW);
    text(view, `${ru(fast)} м/с`, w / 2, mid + wide + 42, YELLOW);
    hint(view, 'Тяни вверх и вниз: труба сужается');
    finish(view, `В узком месте давление меньше на ${ru(drop, 0)} Па`);
  },

  judge(p, task) {
    return judged(p.neck === task.target, 'Верно: во столько же раз уже, во сколько быстрее.', p.neck > task.target ? 'Пока слишком широко: поток медленнее нужного.' : 'Слишком узко: поток быстрее нужного.');
  },
};

// ——— Тепловой двигатель ———

export const efficiency = (hot: number, cold: number) => 1 - cold / hot;

export const engine: Scene = {
  drag: true,
  alive: true,
  tap(view, p, x, y): Values {
    return x < view.w / 2
      ? { ...p, Th: snap(400 + ((view.h - y) / view.h) * 700, 400, 1000, 20) }
      : { ...p, Tc: snap(250 + ((view.h - y) / view.h) * 170, 250, 400, 10) };
  },
  section: 'Механика',
  nav: 'Тепловой двигатель',
  title: 'Почему всё тепло в работу не превратить',
  subtitle: 'Газ греется от горячего, толкает поршень, отдаёт остаток холодному и сжимается обратно. Это цикл Карно — самый выгодный из возможных.',
  params: [
    { key: 'Th', label: 'Нагреватель', unit: 'К', color: RED, min: 400, max: 1000, step: 20, value: 600 },
    { key: 'Tc', label: 'Холодильник', unit: 'К', color: BLUE, min: 250, max: 400, step: 10, value: 300 },
  ],
  legend: [[RED, 'тепло от нагревателя'], [BLUE, 'тепло холодильнику'], [GREEN, 'полезная работа']],

  makeTask() {
    const [Th, Tc] = pick([[500, 300], [600, 300], [800, 320], [1000, 300], [640, 320], [800, 400], [400, 300]]);
    const share = Math.round(efficiency(Th, Tc) * 100);
    return {
      text: `Холодильник ${Tc} К. Каким должен быть нагреватель, чтобы КПД был ${share}%?`,
      fixed: { Tc },
      target: Th,
      hint: `\\eta=1-\\dfrac{T_x}{T_{\\text{н}}}`,
    };
  },

  formulas(p, task) {
    const law = `\\eta_{\\max}=1-\\dfrac{T_2}{T_1}`;
    if (task) return [law];
    return [law, `\\eta=1-\\dfrac{${blue(p.Tc)}}{${red(p.Th)}}=${green(n(efficiency(p.Th, p.Tc) * 100, 0))}\\%`];
  },

  duration: () => 6,

  draw(view, p, _t, task, clock = 0) {
    const c = view.ctx;
    const [main, graph] = split(view, 0.55);
    stage(view, '#1d1230', '#0b0a16', '#ff8a7a');
    const phase = (clock / 6) % 1;
    const step = Math.floor(phase * 4); // 0 расширение с нагревом, 1 без тепла, 2 сжатие с отдачей, 3 без тепла
    const s = (phase * 4) % 1;
    const volumes = [1, 1.9, 3, 1.6, 1];
    const volume = volumes[step] + (volumes[step + 1] - volumes[step]) * s;
    const temp = [p.Th, p.Th + (p.Tc - p.Th) * s, p.Tc, p.Tc + (p.Th - p.Tc) * s][step];
    const hotness = clamp((temp - 250) / 750, 0, 1);
    const cx = main.x + main.w / 2;
    const width = Math.min(150, main.w * 0.45);
    const bottom = main.y + main.h - Math.min(70, main.h * 0.2);
    const tall = bottom - main.y - 46;
    const top = bottom - (volume / 3.2) * tall;
    const color = blend('#5aa9ff', '#ff5a3c', hotness);
    glow(view, [cx, (top + bottom) / 2], width, color, 0.2);
    c.fillStyle = tint(color, 0.35);
    c.fillRect(cx - width / 2, top, width, bottom - top);
    for (let i = 0; i < 26; i++) {
      const fast = 0.25 + hotness * 1.3;
      const bounce = (seed: number, size: number) => Math.abs(((noise(seed) + clock * fast * (0.3 + noise(seed + 1) * 0.5)) % 2) - 1) * size;
      ball(view, [cx - width / 2 + 7 + bounce(i * 3, width - 14), top + 7 + bounce(i * 3 + 100, Math.max(1, bottom - top - 14))], 3.6, color);
    }
    stroke(view, [[cx - width / 2, main.y + 16], [cx - width / 2, bottom], [cx + width / 2, bottom], [cx + width / 2, main.y + 16]], '#cfd8ec', 3.5);
    fill(view, [[cx - width / 2 + 2, top - 14], [cx + width / 2 - 2, top - 14], [cx + width / 2 - 2, top], [cx - width / 2 + 2, top]], gradient(view, 0, top - 14, 0, top, [[0, '#f2f5ff'], [1, '#7a849c']]));
    line(view, cx, top - 14, cx, Math.max(main.y + 8, top - 60), '#aab4cc', 7);
    // под цилиндром — тот, с кем он сейчас касается
    const base = bottom + 8;
    if (step === 0) {
      for (const dx of [-width * 0.28, 0, width * 0.28]) flame(view, cx + dx, base + 36, (p.Th - 400) / 600, clock + dx);
    } else if (step === 2) {
      c.fillStyle = gradient(view, 0, base, 0, base + 30, [[0, '#bfe4ff'], [1, '#2f6fae']]);
      c.beginPath();
      c.roundRect(cx - width / 2, base, width, 30, 8);
      c.fill();
    } else {
      c.fillStyle = '#4a4658';
      c.fillRect(cx - width / 2, base, width, 10);
    }
    // диаграмма давление — объём: изотермы и адиабаты одноатомного газа
    const gamma = 5 / 3;
    const factor = Math.pow(p.Th / p.Tc, 1 / (gamma - 1));
    const [V1, V2] = [1, 2];
    const [V3, V4] = [V2 * factor, V1 * factor];
    const xmax = V3 * 1.06;
    const ymax = p.Th * 1.08;
    const iso = (T: number) => (v: number) => T / v;
    const at = plot(view, graph, [], { xmax, ymax, x: 'объём', y: 'давление' });
    const path = (from: number, to: number, pressure: (v: number) => number): P[] => Array.from({ length: 40 }, (_, i) => {
      const v = from + ((to - from) * i) / 39;
      return at(v, pressure(v));
    });
    const legs = [
      path(V1, V2, iso(p.Th)),
      path(V2, V3, (v) => (p.Th / V2) * Math.pow(V2 / v, gamma)),
      path(V3, V4, iso(p.Tc)),
      path(V4, V1, (v) => (p.Tc / V4) * Math.pow(V4 / v, gamma)),
    ];
    fill(view, legs.flat(), 'rgba(140,233,154,0.2)');
    legs.forEach((leg, i) => curve(view, leg, [RED, '#cfd2e0', BLUE, '#cfd2e0'][i], i === step ? 4 : 2));
    mark(view, legs[step][Math.floor(s * 39)], YELLOW);
    hint(view, 'Тяни вверх и вниз: слева — нагреватель, справа — холодильник');
    const what = ['Берёт тепло и расширяется', 'Расширяется и остывает', 'Отдаёт тепло и сжимается', 'Сжимается и нагревается'][step];
    finish(view, task ? what : `${what}. КПД ${ru(efficiency(p.Th, p.Tc) * 100, 0)}%`);
  },

  judge(p, task) {
    return judged(p.Th === task.target, 'Верно: КПД зависит только от двух температур.', p.Th > task.target ? 'КПД выше нужного: нагреватель холоднее.' : 'КПД ниже нужного: нагреватель горячее.');
  },
};
