// Третья пачка: физика. Падение с сопротивлением, ракета, движение по окружности, момент силы, вторая космическая,
// спутник, опыт Торричелли, тепловое расширение, калориметрия, распределение Максвелла, закон Малюса,
// конденсатор, RC-цепь, трансформатор, сила Лоренца, радиоуглерод, закон Вина, параллакс.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { glow } from './chem-art.ts';
import { fill, gradient, stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, split, stage } from './kit.ts';
import { ease, slab } from './pack2.ts';

const G = 9.81;
const arc = (view: { ctx: CanvasRenderingContext2D }, x: number, y: number, r: number, a0: number, a1: number, color: string, w = 2) => {
  view.ctx.strokeStyle = color;
  view.ctx.lineWidth = w;
  view.ctx.beginPath();
  view.ctx.arc(x, y, r, a0, a1);
  view.ctx.stroke();
};
const clock0 = (t: number, clock: number) => (t > 0 ? t : clock);

// ——— Падение с сопротивлением воздуха ———

const vTerm = (m: number, k: number) => Math.sqrt((m * G) / k);

export const dragFall: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Падение с сопротивлением',
  title: 'Падение с сопротивлением воздуха',
  subtitle: 'Сила сопротивления растёт со скоростью, и в какой-то момент уравновешивает тяжесть. Тогда скорость перестаёт расти и становится предельной.',
  params: [
    { key: 'm', label: 'Масса', unit: 'кг', color: RED, min: 1, max: 100, step: 1, value: 80 },
    { key: 'k', label: 'Коэффициент сопротивления k', unit: 'кг/м', color: BLUE, min: 0.05, max: 2, step: 0.01, value: 0.25 },
  ],
  legend: [[YELLOW, 'с сопротивлением'], [BLUE, 'без сопротивления'], [GREEN, 'предельная скорость']],

  makeTask() {
    const m = pick([60, 80, 100]);
    const v = pick([30, 40, 50]);
    return { text: `Парашютист массой ${m} кг при падении достигает предельной скорости ${v} м/с. Подбери коэффициент сопротивления k, при котором это так.`, fixed: { m }, target: (m * G) / (v * v), hint: `mg=kv_{\\text{пред}}^2\\;\\Rightarrow\\;k=\\dfrac{mg}{v^2}` };
  },

  formulas(p, task) {
    const law = `ma=mg-kv^2,\\qquad v_{\\text{пред}}=\\sqrt{\\dfrac{mg}{k}}`;
    if (task) return [law];
    return [law, `v_{\\text{пред}}=\\sqrt{\\dfrac{${red(n(p.m, 0))}\\cdot9{,}8}{${blue(n(p.k, 2))}}}=${green(n(vTerm(p.m, p.k), 1))}\\,\\text{м/с}`];
  },

  duration: () => 10,

  draw(view, p, t, task) {
    stage(view, '#10203a', '#070b16', '#7cc4ff');
    const [pane, chart] = split(view, 0.34);
    const vt = vTerm(p.m, p.k);
    const T = 20;
    const now = t > 0 ? (t / this.duration(p, task)) * T : 0;
    const v = (x: number) => vt * Math.tanh((G * x) / vt);
    const s = (x: number) => ((vt * vt) / G) * Math.log(Math.cosh((G * x) / vt));
    const scale = (pane.h - 70) / (0.5 * G * T * T);
    const cx = pane.x + pane.w / 2;
    for (let i = 0; i <= 5; i++) line(view, pane.x + 10, pane.y + 20 + (i * (pane.h - 60)) / 5, pane.x + 22, pane.y + 20 + (i * (pane.h - 60)) / 5, 'rgba(255,255,255,0.3)');
    dot(view, [cx - 16, pane.y + 20 + Math.min(pane.h - 40, 0.5 * G * now * now * scale * 1.0 * 1)], 8, 'rgba(124,196,255,0.6)');
    const y = pane.y + 20 + Math.min(pane.h - 40, s(now) * scale);
    dot(view, [cx + 16, y], 9, YELLOW);
    line(view, cx + 16, y - 9, cx + 16, y - 9 - Math.min(26, (v(now) / vt) * 26), YELLOW, 2);
    const at = plot(view, chart, [{ color: BLUE, value: (x) => G * x }, { color: YELLOW, value: v, width: 2.5 }], { xmax: T, ymin: 0, ymax: Math.max(10, vt * 1.4), x: 'время, с', y: 'скорость, м/с', till: t > 0 ? now : T });
    line(view, ...at(0, vt), ...at(T, vt), GREEN, 1.5, [6, 5]);
    mark(view, at(now, v(now)), YELLOW);
    hint(view, 'Жёлтый шарик догоняет предельную скорость, голубой падает всё быстрее');
    finish(view, task ? 'Подбери k под условие' : `Предельная скорость ${ru(vt, 1)} м/с`);
  },

  judge(p, task) {
    const ok = Math.abs(p.k - task.target) < 0.04;
    return judged(ok, `Верно: k ≈ ${ru(task.target, 2)} кг/м.`, vTerm(p.m, p.k) > vTerm(p.m, task.target) ? 'Предельная скорость вышла больше: сопротивление мало.' : 'Предельная скорость вышла меньше: сопротивление велико.');
  },
};

// ——— Ракета ———

export const rocket: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Ракета',
  title: 'Формула Циолковского',
  subtitle: 'Ракета разгоняется, выбрасывая газ назад. Прирост скорости зависит от скорости струи и от того, во сколько раз масса ракеты падает при сгорании топлива.',
  params: [
    { key: 'u', label: 'Скорость струи u', unit: 'км/с', color: BLUE, min: 1, max: 5, step: 0.1, value: 3 },
    { key: 'ratio', label: 'Отношение масс m₀/m', unit: '', color: GREEN, min: 1, max: 20, step: 0.1, value: 5 },
  ],
  legend: [[YELLOW, 'прирост скорости'], [BLUE, 'ракета'], [RED, 'газ']],

  makeTask() {
    const u = pick([2, 3, 4]);
    const r = pick([3, 5, 8, 10, 15]);
    const dv = +(u * Math.log(r)).toFixed(1);
    return { text: `Скорость газовой струи ${u} км/с. Какое отношение начальной массы ракеты к конечной даёт прирост скорости ${ru(dv, 1)} км/с?`, fixed: { u }, target: Math.exp(dv / u), hint: `\\Delta v=u\\ln\\dfrac{m_0}{m}` };
  },

  formulas(p, task) {
    const law = `\\Delta v=u\\ln\\dfrac{m_0}{m}`;
    if (task) return [law];
    return [law, `\\Delta v=${blue(n(p.u, 1))}\\cdot\\ln ${green(n(p.ratio, 1))}=${yellow(n(p.u * Math.log(p.ratio), 2))}\\,\\text{км/с}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    stage(view, '#0c1226', '#04060e', '#7cc4ff');
    const [pane, chart] = split(view, 0.36);
    const dv = p.u * Math.log(p.ratio);
    const k = t > 0 ? ease(Math.min(1, t / 5)) : 0;
    const cx = pane.x + pane.w / 2;
    const base = pane.y + pane.h - 28;
    const top = pane.y + 44;
    const y = base - 70 - k * (base - top - 90);
    const w = 22;
    // корпус, обтекатель и стабилизаторы
    fill(view, [[cx - w, y + 60], [cx - w, y + 14], [cx, y - 20], [cx + w, y + 14], [cx + w, y + 60]], gradient(view, cx - w, 0, cx + w, 0, [[0, '#dfe7ff'], [1, '#7f8fb8']]));
    fill(view, [[cx - w, y + 44], [cx - w - 14, y + 66], [cx - w, y + 60]], '#e0526a');
    fill(view, [[cx + w, y + 44], [cx + w + 14, y + 66], [cx + w, y + 60]], '#e0526a');
    // уровень топлива в баке падает вместе с массой
    const fuel = 1 - k * (1 - 1 / p.ratio);
    slab(view, cx - 10, y + 16, 20, 40, 'rgba(0,0,0,0.35)', 4);
    slab(view, cx - 10, y + 16 + 40 * (1 - fuel), 20, 40 * fuel, RED, 4);
    if (t > 0) for (let i = 0; i < 9; i++) glow(view, [cx + Math.sin(i * 3 + t * 20) * 4, y + 66 + i * 7], 7 - i * 0.6, '#ffb454', 0.5 - i * 0.04);
    const at = plot(view, chart, [{ color: YELLOW, value: (r) => p.u * Math.log(Math.max(1, r)), width: 2.5 }], { xmin: 1, xmax: 20, ymin: 0, ymax: 16, x: 'отношение масс', y: 'Δv, км/с' });
    line(view, ...at(1, 7.8), ...at(20, 7.8), 'rgba(255,255,255,0.3)', 1, [4, 4]);
    if (chart.w > 200) text(view, 'первая космическая 7,8', at(20, 7.8)[0] - 4, at(20, 7.8)[1] - 4, 'rgba(255,255,255,0.55)', 'right');
    mark(view, at(p.ratio, dv), GREEN);
    hint(view, 'Топливо в баке тает, ракета разгоняется');
    finish(view, task ? 'Подбери отношение масс' : `Прирост скорости ${ru(dv, 1)} км/с`);
  },

  judge(p, task) {
    const ok = Math.abs(p.ratio - task.target) < Math.max(0.16, task.target * 0.012);
    return judged(ok, `Верно: отношение масс около ${ru(task.target, 1)}.`, p.ratio > task.target ? 'Топлива слишком много: скорость вышла больше.' : 'Топлива мало: скорость вышла меньше.');
  },
};

// ——— Движение по окружности ———

export const circular: Scene = {
  alive: true,
  section: 'Механика',
  nav: 'Движение по окружности',
  title: 'Движение по окружности',
  subtitle: 'Скорость направлена по касательной, а ускорение — к центру. Оно меняет направление скорости, а не её величину: a = v²/r.',
  params: [
    { key: 'v', label: 'Скорость v', unit: 'м/с', color: YELLOW, min: 1, max: 30, step: 1, value: 10 },
    { key: 'r', label: 'Радиус r', unit: 'м', color: BLUE, min: 1, max: 20, step: 1, value: 5 },
  ],
  legend: [[YELLOW, 'скорость'], [RED, 'ускорение к центру']],

  makeTask() {
    const r = pick([4, 5, 8, 10, 16]);
    const v = pick([4, 6, 8, 10, 12]);
    const a = +((v * v) / r).toFixed(1);
    return { text: `Тело движется по окружности радиусом ${r} м с центростремительным ускорением ${ru(a, 1)} м/с². Подбери скорость.`, fixed: { r }, target: Math.sqrt(a * r), hint: `a=\\dfrac{v^2}{r}\\;\\Rightarrow\\;v=\\sqrt{ar}` };
  },

  formulas(p, task) {
    const law = `a=\\dfrac{v^2}{r}=\\omega^2r`;
    if (task) return [law];
    return [law, `a=\\dfrac{${yellow(n(p.v, 0))}^2}{${blue(n(p.r, 0))}}=${red(n((p.v * p.v) / p.r, 1))}\\,\\text{м/с}^2`, `\\omega=\\dfrac{v}{r}=${n(p.v / p.r, 2)}\\,\\text{рад/с}`];
  },

  duration: () => 6,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const cx = view.w / 2;
    const cy = view.h / 2 + 4;
    const R = Math.min(view.w, view.h) * 0.32;
    const om = p.v / p.r;
    const a = clock0(t, clock) * om * 0.6;
    const pos: P = [cx + R * Math.cos(a), cy + R * Math.sin(a)];
    ring(view, [cx, cy], R, 'rgba(255,255,255,0.25)', 1.5);
    dot(view, [cx, cy], 3, 'rgba(255,255,255,0.7)');
    line(view, cx, cy, pos[0], pos[1], 'rgba(255,255,255,0.28)', 1, [4, 4]);
    const acc = (p.v * p.v) / p.r;
    const toC: P = [(cx - pos[0]) / R, (cy - pos[1]) / R];
    vector(view, pos, [pos[0] + toC[0] * clamp(acc * 2.2, 14, R * 0.9), pos[1] + toC[1] * clamp(acc * 2.2, 14, R * 0.9)], RED);
    const tan: P = [-Math.sin(a), Math.cos(a)];
    vector(view, pos, [pos[0] + tan[0] * clamp(p.v * 3, 16, 110), pos[1] + tan[1] * clamp(p.v * 3, 16, 110)], YELLOW);
    dot(view, pos, 11, BLUE);
    hint(view, 'Скорость вдоль траектории, ускорение к центру');
    finish(view, task ? 'Подбери скорость под условие' : `Ускорение ${ru(acc, 1)} м/с², период ${ru((TAU * p.r) / p.v, 1)} с`);
  },

  judge(p, task) {
    const ok = Math.abs(p.v - task.target) < 0.6;
    return judged(ok, `Верно: v ≈ ${ru(task.target, 1)} м/с.`, p.v > task.target ? 'Скорость великовата: ускорение получилось больше.' : 'Скорость мала: ускорение получилось меньше.');
  },
};

// ——— Момент силы ———

export const torque: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Момент силы',
  title: 'Момент силы и дверь',
  subtitle: 'Вращает не сила, а её момент: M = F·d·sin θ. Дверь легче открыть, толкая подальше от петель и под прямым углом.',
  params: [
    { key: 'F', label: 'Сила F', unit: 'Н', color: RED, min: 5, max: 100, step: 5, value: 40 },
    { key: 'd', label: 'Расстояние до петель d', unit: 'м', color: BLUE, min: 0.1, max: 1, step: 0.05, value: 0.5 },
    { key: 'theta', label: 'Угол силы θ', unit: '°', color: YELLOW, min: 10, max: 90, step: 5, value: 90 },
  ],
  legend: [[RED, 'сила'], [BLUE, 'плечо'], [YELLOW, 'поворот двери']],

  makeTask() {
    const F = pick([40, 50, 80]);
    const d = pick([0.5, 0.75, 1]);
    const th = pick([30, 45, 60]);
    return { text: `Сила ${F} Н приложена к двери на расстоянии ${ru(d, 2)} м от петель. Под каким углом θ к двери надо толкать, чтобы момент равнялся ${ru(F * d * Math.sin((th * Math.PI) / 180), 1)} Н·м?`, fixed: { F, d }, target: th, hint: `M=Fd\\sin\\theta` };
  },

  formulas(p, task) {
    const law = `M=F\\,d\\,\\sin\\theta`;
    if (task) return [law];
    return [law, `M=${red(n(p.F, 0))}\\cdot${blue(n(p.d, 2))}\\cdot\\sin${yellow(n(p.theta, 0))}^\\circ=${green(n(p.F * p.d * Math.sin((p.theta * Math.PI) / 180), 1))}\\,\\text{Н·м}`];
  },

  duration: () => 3,

  draw(view, p, t, task) {
    stage(view, '#1a1626', '#0a0810', '#ffb86c');
    const M = p.F * p.d * Math.sin((p.theta * Math.PI) / 180);
    const swing = ease(t > 0 ? Math.min(1, t / 2.5) : 1) * clamp(M / 100, 0, 1) * 1.1;
    const hx = view.w * 0.2;
    const hy = view.h * 0.62;
    const L = Math.min(view.w * 0.55, 380);
    // вид сверху: дверь поворачивается вокруг петли
    const ang = -swing;
    const tip: P = [hx + L * Math.cos(ang), hy + L * Math.sin(ang)];
    line(view, hx - 24, hy, hx + L + 30, hy, 'rgba(255,255,255,0.2)', 2, [6, 6]);
    stroke(view, [[hx, hy], tip], 'rgba(255,184,108,0.35)', 16);
    stroke(view, [[hx, hy], tip], '#ffb86c', 6);
    dot(view, [hx, hy], 7, '#fff');
    const px = hx + p.d * (L / 1) * Math.cos(ang);
    const py = hy + p.d * (L / 1) * Math.sin(ang);
    // направление силы: угол θ отсчитан от двери
    const dir = ang - (p.theta * Math.PI) / 180;
    const len = clamp(p.F * 1.3, 24, 130);
    vector(view, [px - Math.cos(dir) * len, py - Math.sin(dir) * len], [px, py], RED);
    line(view, hx, hy + 22, px, hy + 22 + (py - hy) * 0, BLUE, 2);
    text(view, `d = ${ru(p.d, 2)} м`, (hx + px) / 2, hy + 40, BLUE);
    arc(view, px, py, 26, ang - (p.theta * Math.PI) / 180 + Math.PI, ang + Math.PI, 'rgba(255,224,102,0.8)', 1.5);
    hint(view, 'Чем дальше от петель и ближе к прямому углу, тем сильнее вращение');
    finish(view, task ? 'Подбери угол под условие' : `Момент силы ${ru(M, 1)} Н·м`);
  },

  judge(p, task) {
    const ok = Math.abs(p.theta - task.target) < 2.6;
    return judged(ok, `Верно: θ = ${ru(task.target, 0)}°.`, p.theta > task.target ? 'Угол великоват: момент получился больше.' : 'Угол мал: момент получился меньше.');
  },
};

// ——— Вторая космическая скорость ———

const planets: [string, number, number][] = [['Луна', 7.35e22, 1.737e6], ['Марс', 6.42e23, 3.39e6], ['Земля', 5.97e24, 6.371e6], ['Юпитер', 1.9e27, 6.99e7]];
const G0 = 6.674e-11;
const escape = (i: number) => Math.sqrt((2 * G0 * planets[i - 1][1]) / planets[i - 1][2]) / 1000;

export const escapeSpeed: Scene = {
  alive: false,
  section: 'Космос',
  nav: 'Вторая космическая',
  title: 'Улетит или упадёт',
  subtitle: 'Ракета, брошенная вертикально, вернётся, если её скорость меньше второй космической v = √(2GM/R), и улетит навсегда, если больше.',
  params: [
    { key: 'planet', label: 'Планета (1 Луна … 4 Юпитер)', unit: '', color: BLUE, min: 1, max: 4, step: 1, value: 3 },
    { key: 'v0', label: 'Начальная скорость', unit: 'км/с', color: YELLOW, min: 0.5, max: 70, step: 0.1, value: 8 },
  ],
  legend: [[YELLOW, 'расстояние от центра'], [GREEN, 'уровень поверхности']],

  makeTask() {
    const i = pick([1, 2, 3]);
    return { text: `На какой планете (${planets[i - 1][0]}) нужно разогнать ракету до наименьшей скорости, при которой она не вернётся? Подбери эту скорость.`, fixed: { planet: i }, target: escape(i), hint: `v_2=\\sqrt{\\dfrac{2GM}{R}}` };
  },

  formulas(p, task) {
    const law = `v_2=\\sqrt{\\dfrac{2GM}{R}}`;
    if (task) return [law];
    return [law, `v_2=${yellow(n(escape(p.planet), 1))}\\,\\text{км/с}\\;\\;(\\text{${planets[p.planet - 1][0]}})`];
  },

  duration: () => 8,

  draw(view, p, t, task) {
    stage(view, '#0c1226', '#04060e', '#7cc4ff');
    const [pane, chart] = split(view, 0.34);
    const ve = escape(p.planet);
    const u = p.v0 / ve;
    // в единицах R и R/v₂: dr/dt = w, dw/dt = −1/(2r²)
    const path: [number, number][] = [];
    let r = 1;
    let w = u;
    const dt = 0.01;
    for (let i = 0; i <= 700; i++) {
      path.push([i * dt, r]);
      w -= (0.5 / (r * r)) * dt;
      r += w * dt;
      if (r < 1) {
        r = 1;
        w = Math.max(0, -w * 0);
      }
    }
    const xmax = 7;
    const rAt = (x: number) => path[Math.min(path.length - 1, Math.round(x / dt))][1];
    const now = t > 0 ? (t / this.duration(p, task)) * xmax : 0;
    const cx = pane.x + pane.w / 2;
    const base = pane.y + pane.h - 20;
    const pr = Math.min(pane.w * 0.4, 46);
    ring(view, [cx, base + pr - 20], pr, '#5b7ca8', 3);
    fill(view, Array.from({ length: 33 }, (_, i) => [cx + pr * Math.cos((i / 32) * TAU), base + pr - 20 + pr * Math.sin((i / 32) * TAU)] as P), '#2c4a78');
    const hmax = Math.max(1.5, ...path.map((q) => q[1]));
    const scale = (base - 8 - pane.y - 20) / Math.min(7, hmax);
    const ry = base - clamp(rAt(now) - 1, 0, 7) * scale - 6;
    fill(view, [[cx - 4, ry + 10], [cx - 4, ry - 2], [cx, ry - 10], [cx + 4, ry - 2], [cx + 4, ry + 10]], '#e8eefc');
    const at = plot(view, chart, [{ color: YELLOW, value: rAt, width: 2.5 }], { xmax, ymin: 0.8, ymax: 7, x: 'время', y: 'расстояние, R', till: t > 0 ? now : xmax });
    line(view, ...at(0, 1), ...at(xmax, 1), GREEN, 1, [4, 4]);
    mark(view, at(now, rAt(now)), YELLOW);
    hint(view, u >= 1 ? 'Скорости хватает: ракета не вернётся' : 'Скорости не хватает: ракета вернётся');
    finish(view, task ? 'Подбери начальную скорость' : `${planets[p.planet - 1][0]}: v₂ = ${ru(ve, 1)} км/с, у тебя ${ru(p.v0, 1)} км/с`);
  },

  judge(p, task) {
    const ok = Math.abs(p.v0 - task.target) < Math.max(0.3, task.target * 0.04);
    return judged(ok, `Верно: примерно ${ru(task.target, 1)} км/с.`, p.v0 > task.target ? 'Скорость больше нужной: ракета улетит с запасом.' : 'Скорость меньше нужной: ракета вернётся.');
  },
};

// ——— Спутник ———

const GM = 3.986e14;
const RE = 6371;
const orbitPeriod = (h: number) => (TAU * Math.sqrt(((RE + h) * 1000) ** 3 / GM)) / 60;

export const satellite: Scene = {
  alive: true,
  section: 'Космос',
  nav: 'Спутник',
  title: 'Спутник на круговой орбите',
  subtitle: 'Чем выше орбита, тем медленнее спутник и тем дольше его оборот. На высоте 35 786 км период ровно сутки: так висят геостационарные спутники.',
  params: [{ key: 'h', label: 'Высота орбиты', unit: 'км', color: BLUE, min: 200, max: 40000, step: 50, value: 400 }],
  legend: [[BLUE, 'орбита'], [YELLOW, 'спутник'], [GREEN, 'период от высоты']],

  makeTask() {
    const T = pick([90, 100, 120, 240, 720, 1436]);
    const r = Math.cbrt((GM * (T * 60) ** 2) / (4 * Math.PI ** 2)) / 1000;
    return { text: `Спутник должен обращаться вокруг Земли за ${T} мин. На какой высоте над поверхностью должна быть его круговая орбита?`, fixed: {}, target: r - RE, hint: `T=2\\pi\\sqrt{\\dfrac{r^3}{GM}}` };
  },

  formulas(p, task) {
    const law = `v=\\sqrt{\\dfrac{GM}{r}},\\qquad T=2\\pi\\sqrt{\\dfrac{r^3}{GM}}`;
    if (task) return [law];
    const r = (RE + p.h) * 1000;
    return [law, `v=${yellow(n(Math.sqrt(GM / r) / 1000, 2))}\\,\\text{км/с}`, `T=${green(n(orbitPeriod(p.h), 0))}\\,\\text{мин}`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#0b1020', '#04060e', '#7cc4ff');
    const [pane, chart] = split(view, 0.5);
    const cx = pane.x + pane.w / 2;
    const cy = pane.y + pane.h / 2;
    const half = Math.min(pane.w, pane.h) / 2 - 12;
    const Rp = half * 0.3;
    const rOrb = Rp + (half - Rp) * Math.sqrt((p.h - 0) / 40000) * 0.98 + 6;
    const g = view.ctx.createRadialGradient(cx - Rp * 0.3, cy - Rp * 0.3, Rp * 0.2, cx, cy, Rp);
    g.addColorStop(0, '#5aa8ff');
    g.addColorStop(1, '#1b4a8a');
    view.ctx.fillStyle = g;
    view.ctx.beginPath();
    view.ctx.arc(cx, cy, Rp, 0, TAU);
    view.ctx.fill();
    ring(view, [cx, cy], rOrb, 'rgba(124,196,255,0.45)', 1.5);
    const T = orbitPeriod(p.h);
    const a = (clock0(t, clock) / 8) * TAU * (90 / T) ** 0.55 * 2;
    dot(view, [cx + rOrb * Math.cos(a), cy + rOrb * Math.sin(a)], 5, YELLOW);
    text(view, 'орбита не в масштабе', cx, pane.y + pane.h - 4, 'rgba(255,255,255,0.45)');
    const at = plot(view, chart, [{ color: GREEN, value: orbitPeriod, width: 2.5 }], { xmin: 200, xmax: 40000, ymin: 0, ymax: 1500, x: 'высота, км', y: 'период, мин' });
    mark(view, at(p.h, T), YELLOW);
    line(view, ...at(200, 1436), ...at(40000, 1436), 'rgba(255,255,255,0.3)', 1, [4, 4]);
    hint(view, 'Выше орбита — медленнее спутник');
    finish(view, task ? 'Подбери высоту под условие' : `Период ${ru(T, 0)} мин, скорость ${ru(Math.sqrt(GM / ((RE + p.h) * 1000)) / 1000, 2)} км/с`);
  },

  judge(p, task) {
    const ok = Math.abs(p.h - task.target) < Math.max(120, task.target * 0.02);
    return judged(ok, `Верно: около ${ru(Math.round(task.target / 50) * 50, 0)} км.`, p.h > task.target ? 'Орбита выше нужной: оборот длиннее.' : 'Орбита ниже нужной: оборот короче.');
  },
};

// ——— Опыт Торричелли ———

export const torricelli: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Опыт Торричелли',
  title: 'Опыт Торричелли',
  subtitle: 'Атмосфера давит на жидкость в чашке и поднимает её в перевёрнутой трубке. Высота столба h = P/(ρg): в ртути 760 мм, а в воде больше десяти метров.',
  params: [
    { key: 'rho', label: 'Плотность жидкости', unit: 'кг/м³', color: BLUE, min: 800, max: 13600, step: 50, value: 13600 },
    { key: 'P', label: 'Давление воздуха', unit: 'кПа', color: RED, min: 60, max: 105, step: 1, value: 101 },
  ],
  legend: [[BLUE, 'жидкость'], [RED, 'давление воздуха']],

  makeTask() {
    const h = pick([0.76, 1, 2, 5]);
    return { text: `При давлении 101 кПа столб жидкости в трубке Торричелли поднялся на ${ru(h, 2)} м. Какова плотность жидкости?`, fixed: { P: 101 }, target: 101000 / (G * h), hint: `h=\\dfrac{P}{\\rho g}\\;\\Rightarrow\\;\\rho=\\dfrac{P}{gh}` };
  },

  formulas(p, task) {
    const law = `P=\\rho g h`;
    if (task) return [law];
    return [law, `h=\\dfrac{${red(n(p.P * 1000, 0))}}{${blue(n(p.rho, 0))}\\cdot9{,}8}=${green(n((p.P * 1000) / (p.rho * G), 2))}\\,\\text{м}`];
  },

  duration: () => 3,

  draw(view, p, t, task) {
    stage(view, '#142030', '#070b16', '#7cc4ff');
    const h = (p.P * 1000) / (p.rho * G);
    const grow = t > 0 ? ease(Math.min(1, t / 2)) : 1;
    const top = 44;
    const bottom = view.h - 78;
    const cx = view.w * 0.38;
    const scale = (bottom - top) / 12;
    const hp = Math.min(h, 11.5) * scale * grow;
    // чашка, трубка, столб
    slab(view, cx - 80, bottom, 160, 28, 'rgba(90,168,255,0.35)', 6);
    slab(view, cx - 10, top, 20, bottom + 14 - top, 'rgba(255,255,255,0.1)', 6);
    slab(view, cx - 8, bottom + 14 - hp, 16, hp, p.rho > 5000 ? '#9aa4b8' : '#5aa8ff', 5);
    for (let i = 0; i < 6; i++) vector(view, [cx + 110 + (i % 2) * 24, 60 + i * 30], [cx + 110 + (i % 2) * 24, 60 + i * 30 + 26 + p.P * 0.1], 'rgba(255,107,107,0.6)');
    // линейка
    const rx = view.w * 0.7;
    line(view, rx, top, rx, bottom + 14, 'rgba(255,255,255,0.35)');
    for (let m = 0; m <= 12; m++) {
      const y = bottom + 14 - m * scale;
      line(view, rx - 6, y, rx, y, 'rgba(255,255,255,0.45)');
      if (m % 2 === 0) text(view, `${m} м`, rx + 8, y + 4, 'rgba(255,255,255,0.55)', 'left');
    }
    line(view, cx + 14, bottom + 14 - hp, rx, bottom + 14 - hp, YELLOW, 1.5, [4, 4]);
    hint(view, 'Тяжёлая жидкость — короткий столб');
    finish(view, task ? 'Подбери плотность под условие' : `Высота столба ${ru(h, 2)} м`);
  },

  judge(p, task) {
    const ok = Math.abs(p.rho - task.target) < Math.max(100, task.target * 0.03);
    return judged(ok, `Верно: около ${ru(Math.round(task.target / 50) * 50, 0)} кг/м³.`, p.rho > task.target ? 'Жидкость тяжелее нужной: столб был бы ниже.' : 'Жидкость легче нужной: столб был бы выше.');
  },
};

// ——— Тепловое расширение ———

export const expansion: Scene = {
  alive: false,
  section: 'Вещества',
  nav: 'Тепловое расширение',
  title: 'Тепловое расширение рельса',
  subtitle: 'Тела при нагревании удлиняются: ΔL = αLΔT. У стального рельса длиной 100 м на 40 градусов набегает почти 5 сантиметров.',
  params: [
    { key: 'alpha', label: 'Коэффициент α', unit: '·10⁻⁶ 1/К', color: BLUE, min: 5, max: 30, step: 1, value: 12 },
    { key: 'dT', label: 'Нагрев ΔT', unit: 'К', color: RED, min: 0, max: 100, step: 5, value: 40 },
  ],
  legend: [[BLUE, 'рельс'], [RED, 'нагрев'], [YELLOW, 'зазор']],

  makeTask() {
    const alpha = pick([12, 17, 23]);
    const dT = pick([20, 30, 40, 50, 60]);
    return { text: `Рельс длиной 100 м с α = ${alpha}·10⁻⁶ 1/К удлинился на ${ru(alpha * 0.1 * dT, 0)} мм. На сколько градусов его нагрели?`, fixed: { alpha }, target: dT, hint: `\\Delta L=\\alpha L\\Delta T` };
  },

  formulas(p, task) {
    const law = `\\Delta L=\\alpha\\,L\\,\\Delta T`;
    if (task) return [law];
    return [law, `\\Delta L=${blue(n(p.alpha, 0))}\\cdot10^{-6}\\cdot100\\cdot${red(n(p.dT, 0))}=${green(n(p.alpha * 0.1 * p.dT, 0))}\\,\\text{мм}`];
  },

  duration: () => 3,

  draw(view, p, t, task) {
    stage(view, '#1f1612', '#0c0806', '#ff8a5b');
    const dl = p.alpha * 0.1 * p.dT;
    const k = t > 0 ? ease(Math.min(1, t / 2.5)) : 1;
    const gapPx = clamp(40 - dl * 0.2 * k, 0, 40);
    const cy = view.h * 0.46;
    const w = (view.w - 80 - 40) / 2;
    const grow = 1 + (p.dT * k) / 800;
    const warm = clamp((p.dT * k) / 100, 0, 1);
    const color = `rgb(${Math.round(120 + 120 * warm)}, ${Math.round(140 - 70 * warm)}, ${Math.round(170 - 110 * warm)})`;
    for (const side of [0, 1]) {
      const x0 = side ? view.w / 2 + gapPx / 2 : view.w / 2 - gapPx / 2 - w;
      slab(view, x0, cy, w, 18, color, 4);
      slab(view, x0 + 2, cy + 18, w - 4, 6, 'rgba(255,255,255,0.18)', 2);
      for (let i = 0; i < 5; i++) slab(view, x0 + 14 + i * ((w - 40) / 4), cy + 26, 10, 12, '#6b5a48', 2);
    }
    void grow;
    line(view, view.w / 2 - 20, cy - 24, view.w / 2 - gapPx / 2, cy - 4, YELLOW, 1.5);
    line(view, view.w / 2 + 20, cy - 24, view.w / 2 + gapPx / 2, cy - 4, YELLOW, 1.5);
    text(view, `зазор ${ru(Math.max(0, 40 - dl * 0.2 * k) * 0.5, 0)} мм`, view.w / 2, cy - 34, YELLOW);
    for (let i = 0; i < 4; i++) glow(view, [view.w * (0.2 + i * 0.2), cy - 60 - (p.dT / 100) * 24], 16 + p.dT * 0.2, '#ff8a5b', 0.1 + warm * 0.2);
    hint(view, 'Зазоры между рельсами оставляют именно для этого');
    finish(view, task ? 'Подбери нагрев под условие' : `Рельс удлинился на ${ru(dl, 0)} мм`);
  },

  judge(p, task) {
    const ok = Math.abs(p.dT - task.target) < 2.6;
    return judged(ok, `Верно: на ${ru(task.target, 0)} К.`, p.dT > task.target ? 'Нагрев больше нужного: рельс удлинился сильнее.' : 'Нагрев меньше нужного: удлинение мало.');
  },
};

// ——— Калориметрия ———

export const calorimetry: Scene = {
  alive: false,
  section: 'Вещества',
  nav: 'Калориметрия',
  title: 'Смешали горячую и холодную воду',
  subtitle: 'Тепло, отданное горячей водой, получает холодная: m₁(T₁ − T) = m₂(T − T₂). Из равенства находят итоговую температуру.',
  params: [
    { key: 'm1', label: 'Горячая вода m₁', unit: 'кг', color: RED, min: 0.1, max: 1, step: 0.1, value: 0.5 },
    { key: 'T1', label: 'Её температура T₁', unit: '°C', color: RED, min: 40, max: 100, step: 5, value: 80 },
    { key: 'm2', label: 'Холодная вода m₂', unit: 'кг', color: BLUE, min: 0.1, max: 1, step: 0.1, value: 0.5 },
    { key: 'T2', label: 'Её температура T₂', unit: '°C', color: BLUE, min: 0, max: 30, step: 5, value: 10 },
  ],
  legend: [[RED, 'горячая вода'], [BLUE, 'холодная вода'], [YELLOW, 'смесь']],

  makeTask() {
    const m1 = pick([0.5, 1]);
    const m2 = pick([0.5, 1]);
    const T2 = pick([10, 20]);
    const T1 = pick([50, 60, 70, 80, 90]);
    const Tf = (m1 * T1 + m2 * T2) / (m1 + m2);
    return { text: `Смешали ${ru(m1, 1)} кг горячей воды и ${ru(m2, 1)} кг воды при ${T2} °C. Получилась смесь при ${ru(Tf, 1)} °C. Какой была температура горячей воды?`, fixed: { m1, m2, T2 }, target: T1, hint: `T=\\dfrac{m_1T_1+m_2T_2}{m_1+m_2}` };
  },

  formulas(p, task) {
    const law = `T=\\dfrac{m_1T_1+m_2T_2}{m_1+m_2}`;
    if (task) return [law];
    const T = (p.m1 * p.T1 + p.m2 * p.T2) / (p.m1 + p.m2);
    return [law, `T=\\dfrac{${red(n(p.m1))}\\cdot${red(n(p.T1, 0))}+${blue(n(p.m2))}\\cdot${blue(n(p.T2, 0))}}{${n(p.m1 + p.m2)}}=${yellow(n(T, 1))}\\,^\\circ\\text{C}`];
  },

  duration: () => 3,

  draw(view, p, t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const T = (p.m1 * p.T1 + p.m2 * p.T2) / (p.m1 + p.m2);
    const mix = t > 0 ? ease(Math.min(1, t / 2.5)) : 0;
    const heat = (c: number) => `rgb(${Math.round(60 + 195 * clamp(c / 100, 0, 1))}, ${Math.round(150 - 60 * clamp(c / 100, 0, 1))}, ${Math.round(230 - 190 * clamp(c / 100, 0, 1))})`;
    const bw = Math.min(110, view.w * 0.2);
    const base = view.h - 80;
    const glass = (x: number, level: number, color: string, label: string, mass: number) => {
      const h = 40 + level * 120;
      slab(view, x - bw / 2, base - 170, bw, 170, 'rgba(255,255,255,0.05)', 10);
      slab(view, x - bw / 2 + 3, base - h, bw - 6, h - 3, color, 8);
      text(view, label, x, base + 18, '#c9d2e8');
      text(view, `${ru(mass, 1)} кг`, x, base - h - 8, '#fff');
    };
    glass(view.w * 0.2, p.m1, heat(p.T1), `${ru(p.T1, 0)} °C`, p.m1);
    glass(view.w * 0.5, p.m2, heat(p.T2), `${ru(p.T2, 0)} °C`, p.m2);
    const x3 = view.w * 0.8;
    const tot = p.m1 + p.m2;
    const mixC = mix < 1 ? heat(p.T1 * (1 - mix) + T * mix) : heat(T);
    const hh = 40 + (tot / 2) * 120 * mix;
    slab(view, x3 - bw / 2, base - 170, bw, 170, 'rgba(255,255,255,0.05)', 10);
    if (mix > 0) slab(view, x3 - bw / 2 + 3, base - hh, bw - 6, hh - 3, heat(T), 8);
    text(view, mix > 0.95 ? `${ru(T, 1)} °C` : '?', x3, base + 18, YELLOW);
    void mixC;
    text(view, '+', view.w * 0.35, base - 70, 'rgba(255,255,255,0.6)');
    text(view, '=', view.w * 0.65, base - 70, 'rgba(255,255,255,0.6)');
    hint(view, 'Нажми «Запустить»: воду сливают вместе');
    finish(view, task ? 'Подбери температуру горячей воды' : `В смеси ${ru(T, 1)} °C`);
  },

  judge(p, task) {
    const ok = Math.abs(p.T1 - task.target) < 2.6;
    return judged(ok, `Верно: ${ru(task.target, 0)} °C.`, p.T1 > task.target ? 'Горячая вода слишком горяча: смесь вышла бы теплее.' : 'Горячая вода холодновата: смесь вышла бы прохладнее.');
  },
};

// ——— Распределение Максвелла ———

const R_GAS = 8.314;
const maxwell = (v: number, T: number, M: number) => {
  const m = M / 1000 / 6.022e23;
  const kB = 1.381e-23;
  return 4 * Math.PI * (m / (TAU * kB * T)) ** 1.5 * v * v * Math.exp((-m * v * v) / (2 * kB * T));
};
const vProb = (T: number, M: number) => Math.sqrt((2 * R_GAS * T) / (M / 1000));

export const maxwellDist: Scene = {
  alive: false,
  section: 'Вещества',
  nav: 'Скорости молекул',
  title: 'Распределение молекул по скоростям',
  subtitle: 'Молекулы газа летят с разной скоростью. Кривая Максвелла показывает, какая доля имеет данную скорость: с нагревом пик смещается вправо и расплывается.',
  params: [
    { key: 'T', label: 'Температура', unit: 'К', color: RED, min: 100, max: 1000, step: 10, value: 300 },
    { key: 'M', label: 'Молярная масса', unit: 'г/моль', color: BLUE, min: 2, max: 44, step: 2, value: 28 },
  ],
  legend: [[YELLOW, 'доля молекул'], [GREEN, 'наиболее вероятная скорость']],

  makeTask() {
    const M = pick([28, 32, 4]);
    const vp = pick([300, 400, 500, 600].filter((v) => M !== 4 || v >= 600));
    return { text: `Молярная масса газа ${M} г/моль. Какая температура нужна, чтобы наиболее вероятная скорость молекул была ${vp} м/с?`, fixed: { M: M === 4 ? 4 : M }, target: (vp * vp * (M / 1000)) / (2 * R_GAS), hint: `v_p=\\sqrt{\\dfrac{2RT}{M}}` };
  },

  formulas(p, task) {
    const law = `v_p=\\sqrt{\\dfrac{2RT}{M}}`;
    if (task) return [law];
    return [law, `v_p=\\sqrt{\\dfrac{2\\cdot8{,}31\\cdot${red(n(p.T, 0))}}{${blue(n(p.M / 1000, 3))}}}=${green(n(vProb(p.T, p.M), 0))}\\,\\text{м/с}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1f1612', '#0c0806', '#ffb86c');
    const box = { x: 12, y: 28, w: view.w - 24, h: view.h - 68 };
    const xmax = 2500;
    const peak = maxwell(vProb(p.T, p.M), p.T, p.M);
    const at = plot(view, box, [{ color: YELLOW, value: (v) => maxwell(v, p.T, p.M), width: 3 }, { color: 'rgba(124,196,255,0.4)', value: (v) => maxwell(v, 300, 28) }], { xmax, ymin: 0, ymax: 0.0042, x: 'скорость, м/с', y: 'доля молекул' });
    const vp = vProb(p.T, p.M);
    line(view, ...at(vp, 0), ...at(vp, peak), GREEN, 1.5, [5, 4]);
    mark(view, at(vp, peak), GREEN);
    if (box.w > 300) text(view, `${ru(vp, 0)} м/с`, at(vp, peak)[0] + 10, at(vp, peak)[1] + 4, GREEN, 'left');
    hint(view, 'Голубая кривая: азот при 300 К для сравнения');
    finish(view, task ? 'Подбери температуру под условие' : `Наиболее вероятная скорость ${ru(vp, 0)} м/с`);
  },

  judge(p, task) {
    const ok = Math.abs(p.T - task.target) < Math.max(20, task.target * 0.05);
    return judged(ok, `Верно: примерно ${ru(Math.round(task.target / 10) * 10, 0)} К.`, p.T > task.target ? 'Слишком жарко: пик скоростей ушёл правее.' : 'Слишком холодно: пик скоростей левее нужного.');
  },
};

// ——— Закон Малюса ———

export const malus: Scene = {
  alive: false,
  section: 'Волны и ток',
  nav: 'Поляризация света',
  title: 'Два поляроида: закон Малюса',
  subtitle: 'Первый поляроид оставляет колебания в одной плоскости, второй пропускает только их проекцию: I = I₀cos²θ. При угле 90° свет гаснет.',
  params: [{ key: 'theta', label: 'Угол между поляроидами θ', unit: '°', color: YELLOW, min: 0, max: 90, step: 5, value: 45 }],
  legend: [[YELLOW, 'плоскость колебаний'], [BLUE, 'поляроид'], [GREEN, 'яркость на выходе']],

  makeTask() {
    const th = pick([30, 45, 60, 75]);
    return { text: `Поляризованный свет попадает на второй поляроид, и интенсивность на выходе равна ${ru(Math.cos((th * Math.PI) / 180) ** 2, 2)} от входной. Каков угол между поляроидами?`, fixed: {}, target: th, hint: `I=I_0\\cos^2\\theta` };
  },

  formulas(p, task) {
    const law = `I=I_0\\cos^2\\theta`;
    if (task) return [law];
    return [law, `I=I_0\\cos^2${yellow(n(p.theta, 0))}^\\circ=${green(n(Math.cos((p.theta * Math.PI) / 180) ** 2, 2))}\\,I_0`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const [pane, chart] = split(view, 0.56);
    const a = (p.theta * Math.PI) / 180;
    const I = Math.cos(a) ** 2;
    const cy = pane.y + pane.h / 2;
    const x1 = pane.x + pane.w * 0.3;
    const x2 = pane.x + pane.w * 0.62;
    const r = Math.min(46, pane.h * 0.3);
    // луч, поляроиды и пятно света на экране
    stroke(view, [[pane.x + 10, cy], [x1, cy]], 'rgba(255,255,255,0.7)', 4);
    stroke(view, [[x1, cy], [x2, cy]], 'rgba(255,224,102,0.8)', 4);
    stroke(view, [[x2, cy], [pane.x + pane.w - 28, cy]], `rgba(255,224,102,${0.1 + I * 0.8})`, 4);
    for (const [x, ang] of [[x1, 0], [x2, a]] as [number, number][]) {
      ring(view, [x, cy], r, BLUE, 2);
      for (let k = -3; k <= 3; k++) line(view, x + Math.sin(ang) * k * 10 - Math.cos(ang) * 0 + Math.cos(ang) * 0, cy - Math.cos(ang) * r + k * 0, x + Math.sin(ang) * k * 10, cy + Math.cos(ang) * r, 'rgba(124,140,255,0.3)', 1);
      void 0;
    }
    // стрелки колебаний до и после
    const osc = (x: number, ang: number, len: number, color: string) => line(view, x - Math.sin(ang) * len, cy - 30 - Math.cos(ang) * len, x + Math.sin(ang) * len, cy - 30 + Math.cos(ang) * len, color, 2.5);
    osc((pane.x + x1) / 2, 0, 18, YELLOW);
    osc((x1 + x2) / 2, 0, 18, YELLOW);
    osc((x2 + pane.x + pane.w) / 2, a, 18 * Math.cos(a), YELLOW);
    glow(view, [pane.x + pane.w - 22, cy], 22, '#ffe066', 0.15 + I * 0.7);
    const at = plot(view, chart, [{ color: GREEN, value: (x) => Math.cos((x * Math.PI) / 180) ** 2, width: 2.5 }], { xmax: 90, ymin: 0, ymax: 1, x: 'угол θ, °', y: 'I/I₀' });
    mark(view, at(p.theta, I), YELLOW);
    hint(view, 'Чем больше угол, тем меньше света проходит');
    finish(view, task ? 'Подбери угол под условие' : `Проходит ${ru(I * 100, 0)} % света`);
  },

  judge(p, task) {
    const ok = Math.abs(p.theta - task.target) < 2.6;
    return judged(ok, `Верно: θ = ${ru(task.target, 0)}°.`, p.theta > task.target ? 'Угол великоват: света проходит меньше.' : 'Угол мал: света проходит больше.');
  },
};

// ——— Конденсатор ———

const capacity = (A: number, d: number, er: number) => 0.8854 * A * er / d;

export const capacitor: Scene = {
  alive: false,
  section: 'Электромагнетизм',
  nav: 'Конденсатор',
  title: 'Плоский конденсатор',
  subtitle: 'Две пластины хранят заряд. Ёмкость C = ε₀εS/d растёт с площадью и диэлектриком и падает с расстоянием между пластинами.',
  params: [
    { key: 'A', label: 'Площадь пластин S', unit: 'см²', color: BLUE, min: 10, max: 200, step: 10, value: 100 },
    { key: 'd', label: 'Расстояние d', unit: 'мм', color: RED, min: 0.5, max: 5, step: 0.5, value: 1 },
    { key: 'er', label: 'Диэлектрик ε', unit: '', color: GREEN, min: 1, max: 10, step: 0.5, value: 1 },
  ],
  legend: [[BLUE, 'пластины'], [YELLOW, 'заряды'], [GREEN, 'диэлектрик']],

  makeTask() {
    const A = pick([50, 100, 200]);
    const d = pick([1, 2, 2.5, 4, 5]);
    return { text: `Конденсатор с пластинами по ${A} см² без диэлектрика имеет ёмкость ${ru(capacity(A, d, 1), 1)} пФ. Каково расстояние между пластинами?`, fixed: { A, er: 1 }, target: d, hint: `C=\\dfrac{\\varepsilon_0\\varepsilon S}{d}` };
  },

  formulas(p, task) {
    const law = `C=\\dfrac{\\varepsilon_0\\,\\varepsilon\\,S}{d}`;
    if (task) return [law];
    const C = capacity(p.A, p.d, p.er);
    return [law, `C=${green(n(C, 1))}\\,\\text{пФ}`, `q=CU=${yellow(n(C * 12, 0))}\\,\\text{пКл}\\;\\;(U=12\\,\\text{В})`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#10203a', '#070b16', '#7cc4ff');
    const C = capacity(p.A, p.d, p.er);
    const cx = view.w / 2;
    const cy = view.h / 2;
    const pw = Math.min(clamp(80 + p.A * 1.5, 100, 360), view.w - 40);
    const gap = 16 + p.d * 14;
    const top = cy - gap / 2;
    const bot = cy + gap / 2;
    if (p.er > 1) slab(view, cx - pw / 2, top, pw, gap, `rgba(124,255,160,${0.08 + p.er * 0.03})`, 2);
    slab(view, cx - pw / 2, top - 10, pw, 10, BLUE, 3);
    slab(view, cx - pw / 2, bot, pw, 10, BLUE, 3);
    const q = clamp(C / 20, 3, 22);
    for (let i = 0; i < q; i++) {
      const x = cx - pw / 2 + 12 + ((pw - 24) * (i + 0.5)) / q;
      text(view, '+', x, top - 14, YELLOW);
      text(view, '−', x, bot + 22, YELLOW);
      line(view, x, top, x, bot, 'rgba(255,224,102,0.35)', 1);
    }
    hint(view, 'Ближе и шире — больше ёмкость');
    finish(view, task ? 'Подбери расстояние между пластинами' : `Ёмкость ${ru(C, 1)} пФ`);
  },

  judge(p, task) {
    const ok = Math.abs(p.d - task.target) < 0.26;
    return judged(ok, `Верно: d = ${ru(task.target, 1)} мм.`, p.d > task.target ? 'Пластины далековаты: ёмкость меньше нужной.' : 'Пластины слишком близко: ёмкость больше нужной.');
  },
};

// ——— RC-цепь ———

export const rcCircuit: Scene = {
  alive: false,
  section: 'Электромагнетизм',
  nav: 'RC-цепь',
  title: 'Зарядка конденсатора через резистор',
  subtitle: 'Напряжение на конденсаторе растёт по экспоненте: U = U₀(1 − e^(−t/RC)). Время τ = RC показывает, как быстро идёт зарядка.',
  params: [
    { key: 'R', label: 'Сопротивление R', unit: 'кОм', color: RED, min: 1, max: 100, step: 1, value: 20 },
    { key: 'C', label: 'Ёмкость C', unit: 'мкФ', color: BLUE, min: 1, max: 100, step: 1, value: 10 },
  ],
  legend: [[YELLOW, 'напряжение на конденсаторе'], [GREEN, 'τ = RC']],

  makeTask() {
    const C = pick([10, 20, 50]);
    const R = pick([5, 10, 20, 40]);
    return { text: `Конденсатор ${C} мкФ заряжается через резистор. Постоянная времени цепи должна быть ${R * C} мс. Каким должно быть сопротивление?`, fixed: { C }, target: R, hint: `\\tau=RC` };
  },

  formulas(p, task) {
    const law = `U(t)=U_0\\left(1-e^{-t/\\tau}\\right),\\qquad\\tau=RC`;
    if (task) return [law];
    return [law, `\\tau=${red(n(p.R, 0))}\\,\\text{кОм}\\cdot${blue(n(p.C, 0))}\\,\\text{мкФ}=${green(n(p.R * p.C, 0))}\\,\\text{мс}`];
  },

  duration: (p) => clamp((p.R * p.C) / 100, 2, 8),

  draw(view, p, t, task) {
    stage(view, '#10203a', '#070b16', '#7cc4ff');
    const [pane, chart] = split(view, 0.4);
    const tau = p.R * p.C;
    const xmax = Math.max(5 * tau, 50);
    const now = t > 0 ? (t / this.duration(p, task)) * xmax : xmax;
    const U = (x: number) => 1 - Math.exp(-x / tau);
    // схема: батарея, резистор, конденсатор, заряд заполняет конденсатор
    const x0 = pane.x + 16;
    const x1 = pane.x + pane.w - 16;
    const y0 = pane.y + 24;
    const y1 = pane.y + pane.h - 30;
    stroke(view, [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], 'rgba(255,255,255,0.5)', 2);
    slab(view, (x0 + x1) / 2 - 22, y0 - 8, 44, 16, '#13203a', 3);
    ring(view, [(x0 + x1) / 2, y0], 0, 'transparent');
    text(view, 'R', (x0 + x1) / 2, y0 + 4, RED);
    slab(view, x1 - 6, (y0 + y1) / 2 - 22, 12, 44, 'rgba(255,255,255,0.12)', 2);
    slab(view, x1 - 6, (y0 + y1) / 2 + 22 - 44 * U(now), 12, 44 * U(now), YELLOW, 2);
    text(view, 'C', x1 - 18, (y0 + y1) / 2 + 4, BLUE);
    text(view, '5 В', x0 + 4, (y0 + y1) / 2 + 4, GREEN, 'left');
    const at = plot(view, chart, [{ color: YELLOW, value: U, width: 2.5 }], { xmax, ymin: 0, ymax: 1.05, x: 'время, мс', y: 'U/U₀', till: now });
    line(view, ...at(tau, 0), ...at(tau, 0.632), GREEN, 1.5, [4, 4]);
    line(view, ...at(0, 0.632), ...at(tau, 0.632), GREEN, 1, [4, 4]);
    mark(view, at(now, U(now)), YELLOW);
    hint(view, 'За время τ напряжение достигает 63 % от предельного');
    finish(view, task ? 'Подбери сопротивление под условие' : `τ = ${ru(tau, 0)} мс`);
  },

  judge(p, task) {
    const ok = Math.abs(p.R - task.target) < 0.6;
    return judged(ok, `Верно: R = ${ru(task.target, 0)} кОм.`, p.R > task.target ? 'Сопротивление велико: зарядка идёт дольше.' : 'Сопротивление мало: зарядка идёт быстрее нужного.');
  },
};

// ——— Трансформатор ———

export const transformer: Scene = {
  alive: true,
  section: 'Электромагнетизм',
  nav: 'Трансформатор',
  title: 'Трансформатор',
  subtitle: 'Переменный ток в первичной обмотке создаёт переменный поток в сердечнике, и во вторичной обмотке наводится напряжение. Оно относится к первичному как числа витков.',
  params: [
    { key: 'Np', label: 'Витки первичной обмотки', unit: '', color: RED, min: 50, max: 500, step: 50, value: 200 },
    { key: 'Ns', label: 'Витки вторичной обмотки', unit: '', color: BLUE, min: 50, max: 1000, step: 50, value: 100 },
  ],
  legend: [[RED, 'первичная обмотка, 220 В'], [BLUE, 'вторичная обмотка']],

  makeTask() {
    const Np = pick([100, 200, 400]);
    const Ns = pick([50, 100, 150, 200, 300, 400, 500]);
    return { text: `Первичная обмотка трансформатора имеет ${Np} витков, на неё подано 220 В. Сколько витков должно быть во вторичной, чтобы получить ${ru((220 * Ns) / Np, 1)} В?`, fixed: { Np }, target: Ns, hint: `\\dfrac{U_s}{U_p}=\\dfrac{N_s}{N_p}` };
  },

  formulas(p, task) {
    const law = `\\dfrac{U_s}{U_p}=\\dfrac{N_s}{N_p}`;
    if (task) return [law];
    return [law, `U_s=220\\cdot\\dfrac{${blue(n(p.Ns, 0))}}{${red(n(p.Np, 0))}}=${green(n((220 * p.Ns) / p.Np, 1))}\\,\\text{В}`];
  },

  duration: () => 4,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#1a1626', '#0a0810', '#a99cff');
    const cx = view.w / 2;
    const cy = view.h / 2 + 4;
    const cw = Math.min(view.w * 0.5, 320);
    const ch = Math.min(view.h * 0.5, 190);
    ring(view, [cx, cy], 0, 'transparent');
    slab(view, cx - cw / 2, cy - ch / 2, cw, ch, '#5b6b92', 8);
    slab(view, cx - cw / 2 + 28, cy - ch / 2 + 28, cw - 56, ch - 56, '#0a0f1c', 4);
    const coil = (x: number, turns: number, color: string) => {
      const k = Math.round(clamp(turns / 25, 2, 20));
      for (let i = 0; i < k; i++) {
        const y = cy - ch / 2 + 40 + ((ch - 80) * i) / Math.max(1, k - 1);
        slab(view, x - 20, y - 3, 40, 6, color, 3);
      }
    };
    coil(cx - cw / 2 + 14, p.Np, RED);
    coil(cx + cw / 2 - 14, p.Ns, BLUE);
    const a = clock0(t, clock) * 6;
    const wave = (x: number, amp: number, color: string) => {
      const pts: P[] = [];
      for (let i = 0; i <= 40; i++) pts.push([x - 50 + i * 2.5, view.h * 0.86 - Math.sin(i * 0.3 + a) * amp]);
      stroke(view, pts, color, 2.5);
    };
    wave(cx - cw / 2 - 40, 14, RED);
    wave(cx + cw / 2 + 40, clamp(14 * (p.Ns / p.Np), 3, 40), BLUE);
    text(view, `${p.Np} витков`, cx - cw / 2 + 14, cy - ch / 2 - 10, RED);
    text(view, `${p.Ns} витков`, cx + cw / 2 - 14, cy - ch / 2 - 10, BLUE);
    hint(view, 'Больше витков — больше напряжение');
    finish(view, task ? 'Подбери число витков' : `Вторичное напряжение ${ru((220 * p.Ns) / p.Np, 1)} В`);
  },

  judge(p, task) {
    const ok = Math.abs(p.Ns - task.target) < 26;
    return judged(ok, `Верно: ${ru(task.target, 0)} витков.`, p.Ns > task.target ? 'Витков много: напряжение выше нужного.' : 'Витков мало: напряжение ниже нужного.');
  },
};

// ——— Сила Лоренца ———

const rLorentz = (v: number, B: number) => ((9.109e-31 * v * 1e6) / (1.602e-19 * B)) * 1000;

export const lorentz: Scene = {
  alive: true,
  section: 'Электромагнетизм',
  nav: 'Сила Лоренца',
  title: 'Электрон в магнитном поле',
  subtitle: 'Магнитное поле действует на движущийся заряд силой, перпендикулярной скорости. Заряд идёт по окружности радиусом r = mv/(qB).',
  params: [
    { key: 'v', label: 'Скорость электрона', unit: '·10⁶ м/с', color: YELLOW, min: 1, max: 10, step: 1, value: 5 },
    { key: 'B', label: 'Индукция поля B', unit: 'Тл', color: BLUE, min: 0.01, max: 0.5, step: 0.01, value: 0.05 },
  ],
  legend: [[YELLOW, 'траектория'], [BLUE, 'поле направлено от нас'], [RED, 'сила Лоренца']],

  makeTask() {
    const v = pick([2, 4, 5]);
    const B = pick([0.02, 0.05, 0.1, 0.2]);
    return { text: `Электрон со скоростью ${v}·10⁶ м/с описывает в магнитном поле окружность радиусом ${ru(rLorentz(v, B), 2)} мм. Какова индукция поля?`, fixed: { v }, target: B, hint: `r=\\dfrac{mv}{eB}\\;\\Rightarrow\\;B=\\dfrac{mv}{er}` };
  },

  formulas(p, task) {
    const law = `F=qvB,\\qquad r=\\dfrac{mv}{qB}`;
    if (task) return [law];
    return [law, `r=${green(n(rLorentz(p.v, p.B), 2))}\\,\\text{мм}`];
  },

  duration: () => 5,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#0c1226', '#04060e', '#7cc4ff');
    const r = rLorentz(p.v, p.B);
    const scale = Math.min(view.w, view.h) * 0.36 / Math.max(r, 0.2);
    const R = clamp(r * scale, 18, Math.min(view.w, view.h) * 0.36);
    const cx = view.w / 2;
    const cy = view.h / 2;
    for (let i = 0; i < 40; i++) text(view, '×', 24 + ((i % 8) * (view.w - 48)) / 7, 56 + (Math.floor(i / 8) * (view.h - 120)) / 4, 'rgba(124,196,255,0.28)');
    ring(view, [cx, cy], R, 'rgba(255,224,102,0.45)', 2);
    const a = clock0(t, clock) * 2.2 * (p.v / 5) * (R > 0 ? Math.min(2, 60 / R) : 1);
    const pos: P = [cx + R * Math.cos(a), cy + R * Math.sin(a)];
    vector(view, pos, [pos[0] - 36 * Math.cos(a), pos[1] - 36 * Math.sin(a)], RED);
    dot(view, pos, 7, YELLOW);
    text(view, `r = ${ru(r, 2)} мм`, cx, cy + 4, '#c9d2e8');
    hint(view, 'Сильнее поле — круче поворот');
    finish(view, task ? 'Подбери индукцию поля' : `Радиус ${ru(r, 2)} мм`);
  },

  judge(p, task) {
    const ok = Math.abs(p.B - task.target) < 0.006;
    return judged(ok, `Верно: B = ${ru(task.target, 2)} Тл.`, p.B > task.target ? 'Поле сильнее нужного: окружность получилась меньше.' : 'Поле слабее нужного: окружность получилась больше.');
  },
};

// ——— Радиоуглеродный метод ———

export const radiocarbon: Scene = {
  alive: false,
  section: 'Атомы',
  nav: 'Радиоуглерод',
  title: 'Радиоуглеродное датирование',
  subtitle: 'Пока организм жив, доля углерода-14 в нём постоянна. После смерти она падает вдвое каждые 5730 лет, и по остатку находят возраст находки.',
  params: [{ key: 'age', label: 'Возраст находки', unit: 'лет', color: YELLOW, min: 0, max: 40000, step: 500, value: 5500 }],
  legend: [[YELLOW, 'доля углерода-14'], [GREEN, 'половина, 5730 лет']],

  makeTask() {
    const k = pick([1, 2, 3, 4, 5]);
    return { text: `В кости осталась ${ru(100 / 2 ** k, k > 3 ? 2 : 1)} % углерода-14 от живого организма. Сколько лет кости?`, fixed: {}, target: 5730 * k, hint: `N=N_0\\,2^{-t/5730}` };
  },

  formulas(p, task) {
    const law = `N=N_0\\cdot2^{-t/5730}`;
    if (task) return [law];
    return [law, `N/N_0=2^{-${n(p.age, 0)}/5730}=${yellow(n(2 ** (-p.age / 5730) * 100, 1))}\\,\\%`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1f1812', '#0c0806', '#e0b872');
    const [pane, chart] = split(view, 0.4);
    const f = 2 ** (-p.age / 5730);
    // кость и атомы углерода-14: оставшиеся горят жёлтым, распавшиеся — серые
    const cx = pane.x + pane.w / 2;
    const cy = pane.y + pane.h / 2;
    slab(view, cx - 12, cy - 70, 24, 140, '#e8dcc0', 10);
    slab(view, cx - 28, cy - 84, 56, 24, '#e8dcc0', 12);
    slab(view, cx - 28, cy + 60, 56, 24, '#e8dcc0', 12);
    const total = 48;
    const alive = Math.round(total * f);
    for (let i = 0; i < total; i++) {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const x = cx - 64 + col * 18;
      const y = cy - 52 + row * 20;
      dot(view, [x, y], 4.5, i < alive ? YELLOW : 'rgba(255,255,255,0.12)');
    }
    const at = plot(view, chart, [{ color: YELLOW, value: (x) => 2 ** (-x / 5730), width: 2.5 }], { xmax: 40000, ymin: 0, ymax: 1, x: 'возраст, лет', y: 'доля C-14' });
    line(view, ...at(0, 0.5), ...at(40000, 0.5), 'rgba(255,255,255,0.25)', 1, [4, 4]);
    mark(view, at(p.age, f), YELLOW);
    hint(view, 'Жёлтые точки — ещё не распавшиеся атомы');
    finish(view, task ? 'Подбери возраст находки' : `Осталось ${ru(f * 100, 1)} % углерода-14`);
  },

  judge(p, task) {
    const ok = Math.abs(p.age - task.target) < 300;
    return judged(ok, `Верно: около ${ru(task.target, 0)} лет.`, p.age > task.target ? 'Возраст больше: осталось бы меньше углерода.' : 'Возраст меньше: осталось бы больше углерода.');
  },
};

// ——— Закон Вина ———

const planck = (nm: number, T: number) => {
  const l = nm * 1e-9;
  return 1 / (l ** 5 * (Math.exp(1.4388e-2 / (l * T)) - 1));
};
const starColor = (T: number) => (T < 3500 ? '#ff8a5b' : T < 5000 ? '#ffc275' : T < 6500 ? '#fff1c9' : T < 8500 ? '#dfe8ff' : '#a8c8ff');

export const wien: Scene = {
  alive: false,
  section: 'Астрономия',
  nav: 'Закон Вина',
  title: 'Цвет и температура звезды',
  subtitle: 'Раскалённое тело светит во всех цветах, но сильнее всего на длине волны λ = b/T. Холодные звёзды красные, горячие — голубые.',
  params: [{ key: 'T', label: 'Температура поверхности', unit: 'К', color: RED, min: 2000, max: 12000, step: 100, value: 5800 }],
  legend: [[YELLOW, 'излучение'], [GREEN, 'максимум']],

  makeTask() {
    const T = pick([3000, 4000, 5000, 6000, 8000, 10000]);
    return { text: `Максимум излучения звезды приходится на ${ru(Math.round(2.898e6 / T), 0)} нм. Какова температура её поверхности?`, fixed: {}, target: T, hint: `\\lambda_{\\max}=\\dfrac{b}{T},\\;b=2{,}9\\cdot10^{-3}\\,\\text{м·К}` };
  },

  formulas(p, task) {
    const law = `\\lambda_{\\max}=\\dfrac{b}{T}`;
    if (task) return [law];
    return [law, `\\lambda_{\\max}=\\dfrac{2{,}9\\cdot10^{-3}}{${red(n(p.T, 0))}}=${green(n(2.898e6 / p.T, 0))}\\,\\text{нм}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0c1226', '#04060e', '#ffb86c');
    const [pane, chart] = split(view, 0.28);
    const cx = pane.x + pane.w / 2;
    const cy = pane.y + pane.h / 2 - 8;
    const r = Math.min(pane.w, pane.h) * 0.32 + (p.T - 2000) / 600;
    glow(view, [cx, cy], r * 1.8, starColor(p.T), 0.35);
    dot(view, [cx, cy], r, starColor(p.T));
    const lm = 2.898e6 / p.T;
    const pk = planck(lm, p.T);
    const f = (x: number) => planck(Math.max(80, x), p.T) / pk;
    const at = plot(view, chart, [{ color: YELLOW, value: f, width: 2.5 }], { xmin: 100, xmax: 2500, ymin: 0, ymax: 1.15, x: 'длина волны, нм', y: 'интенсивность' });
    // полоса видимого света 400–700 нм
    const [vx0, vy0] = at(400, 1.15);
    const [vx1, vy1] = at(700, 0);
    view.ctx.fillStyle = 'rgba(255,255,255,0.08)';
    view.ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
    if (chart.w > 220) text(view, 'видимый свет', (vx0 + vx1) / 2, vy0 + 14, 'rgba(255,255,255,0.5)');
    line(view, ...at(lm, 0), ...at(lm, 1), GREEN, 1.5, [5, 4]);
    mark(view, at(lm, 1), GREEN);
    hint(view, 'Чем горячее звезда, тем левее максимум');
    finish(view, task ? 'Подбери температуру под условие' : `Максимум на ${ru(lm, 0)} нм`);
  },

  judge(p, task) {
    const ok = Math.abs(p.T - task.target) < 120;
    return judged(ok, `Верно: примерно ${ru(task.target, 0)} К.`, p.T > task.target ? 'Звезда горячее нужного: максимум левее.' : 'Звезда холоднее нужного: максимум правее.');
  },
};

// ——— Параллакс ———

export const parallax: Scene = {
  alive: false,
  section: 'Астрономия',
  nav: 'Параллакс',
  title: 'Расстояние до звезды по параллаксу',
  subtitle: 'За полгода Земля смещается на два радиуса орбиты, и близкая звезда сдвигается на фоне далёких. Расстояние в парсеках равно единице, делённой на угол в секундах дуги.',
  params: [{ key: 'p', label: 'Параллакс p', unit: '″', color: YELLOW, min: 0.01, max: 0.8, step: 0.01, value: 0.1 }],
  legend: [[YELLOW, 'угол параллакса'], [BLUE, 'орбита Земли']],

  makeTask() {
    const d = pick([2, 4, 5, 10, 20, 25, 50]);
    return { text: `Звезда находится на расстоянии ${d} пк. Каким должен быть её годичный параллакс в секундах дуги?`, fixed: {}, target: 1 / d, hint: `d=\\dfrac{1}{p}` };
  },

  formulas(p, task) {
    const law = `d\\,[\\text{пк}]=\\dfrac{1}{p\\,[\\text{″}]}`;
    if (task) return [law];
    return [law, `d=\\dfrac{1}{${yellow(n(p.p, 2))}}=${green(n(1 / p.p, 1))}\\,\\text{пк}=${n(3.26 / p.p, 1)}\\,\\text{св. лет}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0c1226', '#04060e', '#7cc4ff');
    const cx = view.w / 2;
    const sy = view.h - 70;
    const orbit = Math.min(view.w * 0.2, 90);
    ring(view, [cx, sy], orbit, 'rgba(124,196,255,0.45)', 1.5);
    dot(view, [cx, sy], 9, '#ffd36a');
    glow(view, [cx, sy], 26, '#ffd36a', 0.35);
    const e1: P = [cx - orbit, sy];
    const e2: P = [cx + orbit, sy];
    dot(view, e1, 5, BLUE);
    dot(view, e2, 5, BLUE);
    text(view, 'январь', e1[0], sy + 22, 'rgba(255,255,255,0.5)');
    text(view, 'июль', e2[0], sy + 22, 'rgba(255,255,255,0.5)');
    // звезда: чем меньше параллакс, тем выше она нарисована
    const dist = clamp(60 + ((1 / p.p - 1) / 99) * (sy - 110), 60, sy - 50);
    const star: P = [cx, sy - dist];
    line(view, e1[0], e1[1], star[0], star[1], 'rgba(255,224,102,0.5)', 1.2);
    line(view, e2[0], e2[1], star[0], star[1], 'rgba(255,224,102,0.5)', 1.2);
    glow(view, star, 14, '#ffffff', 0.5);
    dot(view, star, 5, '#fff');
    // далёкий фон и смещение на нём
    line(view, cx - 160, 44, cx + 160, 44, 'rgba(255,255,255,0.25)', 1);
    const shift = clamp(p.p * 140, 4, 140);
    dot(view, [cx - shift / 2, 44], 4, YELLOW);
    dot(view, [cx + shift / 2, 44], 4, YELLOW);
    text(view, 'сдвиг на фоне далёких звёзд', cx, 32, 'rgba(255,255,255,0.55)');
    text(view, `p = ${ru(p.p, 2)}″`, cx + 30, sy - dist / 2, YELLOW, 'left');
    hint(view, 'Чем дальше звезда, тем меньше её сдвиг');
    finish(view, task ? 'Подбери параллакс под условие' : `Расстояние ${ru(1 / p.p, 1)} пк`);
  },

  judge(p, task) {
    const ok = Math.abs(p.p - task.target) < 0.006;
    return judged(ok, `Верно: p = ${ru(task.target, 2)}″.`, p.p > task.target ? 'Параллакс больше нужного: звезда оказалась бы ближе.' : 'Параллакс меньше нужного: звезда оказалась бы дальше.');
  },
};

export const pack3Scenes: Scene[] = [dragFall, rocket, circular, torque, escapeSpeed, satellite, torricelli, expansion, calorimetry, maxwellDist, malus, capacitor, rcCircuit, transformer, lorentz, radiocarbon, wien, parallax];
void RED;
void PURPLE;
void yellow;
void green;
void blue;
void red;
void fill;
void gradient;
