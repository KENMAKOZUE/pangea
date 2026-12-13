// Три закона Кеплера.
import { C } from '../colors.ts';
import { line, text, type View } from '../draw.ts';
import { period, position } from '../orbit.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { camera, caption } from './euclid.ts';
import { earth, planet as ball, starfield, sun as star } from './sky.ts';

const RUST: [string, string] = ['#ffb59a', '#4a150c'];

type P = [number, number];

const RED = C.force;
const BLUE = C.mass;
const GREEN = C.accel;
const YELLOW = C.velocity;
const paint = (color: string) => (s: string | number) => `\\textcolor{${color}}{${s}}`;
const red = paint(RED);
const blue = paint(BLUE);
const green = paint(GREEN);
const yellow = paint(YELLOW);

const LOOP = 8; // секунд на один показанный оборот

function dot(view: View, [x, y]: P, r: number, color: string) {
  const c = view.ctx;
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

/** Камера, в которую целиком помещается орбита. */
function frame(view: View, a: number, e: number) {
  const b = a * Math.sqrt(1 - e * e);
  return camera(view, -a * (1 + e) - a * 0.1, a * (1 - e) + a * 0.1, -b * 1.1, b * 1.1);
}

function orbit(view: View, to: (p: P) => P, a: number, e: number, color: string) {
  const c = view.ctx;
  c.strokeStyle = color;
  c.lineWidth = 1.5;
  c.beginPath();
  for (let i = 0; i <= 180; i++) {
    const p = position(a, e, i / 180);
    const [x, y] = to([p.x, p.y]);
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  c.stroke();
}

export const ellipses: Scene = {
  section: 'Космос',
  nav: 'I · Эллипсы',
  title: 'Первый закон Кеплера',
  subtitle: 'Планета движется по эллипсу, в одном из фокусов которого находится Солнце. Сумма расстояний до двух фокусов не меняется.',
  params: [
    { key: 'e', label: 'Вытянутость орбиты e', unit: '', color: YELLOW, min: 0, max: 0.8, step: 0.05, value: 0.5 },
    { key: 'a', label: 'Большая полуось a', unit: 'а. е.', color: GREEN, min: 2, max: 8, step: 0.5, value: 5 },
  ],
  legend: [[RED, 'расстояние до Солнца r₁'], [BLUE, 'расстояние до второго фокуса r₂'], [GREEN, 'большая полуось']],

  makeTask() {
    const rp = pick([1.5, 2, 3, 4]);
    return {
      text: `Большая полуось 5 а. е. Подбери вытянутость так, чтобы в ближайшей точке планета была в ${ru(rp)} а. е. от Солнца.`,
      fixed: { a: 5 },
      target: rp,
      hint: `r_{\\min}=${green('a')}(1-${yellow('e')})`,
    };
  },

  formulas(p, task) {
    const law = `${red('r_1')}+${blue('r_2')}=2${green('a')}`;
    if (task) return [law, `${n(task.target)}=${green(5)}\\cdot(1-${yellow('?')})`];
    return [
      law,
      `r_{\\min}=${green('a')}(1-${yellow('e')})=${n(p.a * (1 - p.e), 2)}`,
      `r_{\\max}=${green('a')}(1+${yellow('e')})=${n(p.a * (1 + p.e), 2)}`,
    ];
  },

  duration: () => LOOP,

  draw(view, p, t) {
    starfield(view, t);
    const { to } = frame(view, p.a, p.e);
    const now = position(p.a, p.e, t / LOOP);
    const sun: P = [0, 0];
    const other: P = [-2 * p.a * p.e, 0];
    const planet: P = [now.x, now.y];
    orbit(view, to, p.a, p.e, 'rgba(170,190,255,0.5)');
    line(view, ...to([-p.a * p.e, 0]), ...to([p.a * (1 - p.e), 0]), GREEN, 2, [5, 4]);
    line(view, ...to(sun), ...to(planet), RED, 2);
    line(view, ...to(other), ...to(planet), BLUE, 2);
    dot(view, to(other), 3, C.dim);
    star(view, to(sun), 12);
    ball(view, to(planet), 9, RUST, to(sun), 'rgba(255,160,120,0.35)');
    text(view, 'Солнце', to(sun)[0], to(sun)[1] + 26, YELLOW);
    const r2 = 2 * p.a - now.r;
    caption(view, `r₁ + r₂ = ${ru(now.r, 2)} + ${ru(r2, 2)} = ${ru(2 * p.a, 2)}`);
  },

  judge(p, task) {
    const rp = p.a * (1 - p.e);
    return Math.abs(rp - task.target) < 1e-6
      ? { ok: true, message: `Верно: ближайшая точка в ${ru(rp, 2)} а. е.` }
      : { ok: false, message: `Получилось ${ru(rp, 2)} а. е., а нужно ${ru(task.target)}.` };
  },
};

export const areas: Scene = {
  section: 'Космос',
  nav: 'II · Площади',
  title: 'Второй закон Кеплера',
  subtitle: 'Отрезок от Солнца до планеты за равные промежутки времени заметает равные площади. Поэтому у Солнца планета летит быстрее.',
  params: [{ key: 'e', label: 'Вытянутость орбиты e', unit: '', color: YELLOW, min: 0, max: 0.8, step: 0.05, value: 0.6 }],
  legend: [[RED, 'радиус и площади'], [BLUE, 'соседние площади'], [GREEN, 'скорость']],

  makeTask() {
    const ratio = pick([1.5, 3, 4, 9]);
    return {
      text: `Подбери вытянутость орбиты так, чтобы у Солнца планета летела в ${ru(ratio)} раза быстрее, чем в самой дальней точке.`,
      fixed: {},
      target: ratio,
      hint: `\\dfrac{v_{\\max}}{v_{\\min}}=\\dfrac{1+${yellow('e')}}{1-${yellow('e')}}`,
    };
  },

  formulas(p, task) {
    const law = `\\dfrac{\\Delta ${red('S')}}{\\Delta t}=\\text{const}`;
    if (task) return [law, `${n(task.target)}=\\dfrac{1+${yellow('?')}}{1-${yellow('?')}}`];
    return [law, `\\dfrac{${green('v_{\\max}')}}{${green('v_{\\min}')}}=\\dfrac{1+${yellow(n(p.e, 2))}}{1-${yellow(n(p.e, 2))}}=${n((1 + p.e) / (1 - p.e), 2)}`];
  },

  duration: () => LOOP,

  draw(view, p, t) {
    const a = 5;
    const parts = 8;
    const { to } = frame(view, a, p.e);
    const phase = t / LOOP;
    starfield(view, t);
    const c = view.ctx;
    for (let k = 0; k < parts && k / parts < phase; k++) {
      const end = Math.min(phase, (k + 1) / parts);
      c.fillStyle = k % 2 ? BLUE : RED;
      c.globalAlpha = 0.3;
      c.beginPath();
      c.moveTo(...to([0, 0]));
      for (let i = 0; i <= 30; i++) {
        const q = position(a, p.e, k / parts + ((end - k / parts) * i) / 30);
        c.lineTo(...to([q.x, q.y]));
      }
      c.fill();
      c.globalAlpha = 1;
    }
    const now = position(a, p.e, phase);
    const next = position(a, p.e, phase + 0.035);
    orbit(view, to, a, p.e, 'rgba(170,190,255,0.5)');
    const here = to([now.x, now.y]);
    line(view, ...to([0, 0]), ...here, RED, 2);
    line(view, ...here, ...to([next.x, next.y]), GREEN, 4);
    star(view, to([0, 0]), 12);
    ball(view, here, 9, RUST, to([0, 0]), 'rgba(255,160,120,0.35)');
    caption(view, `Восемь равных промежутков времени, восемь равных площадей. r = ${ru(now.r, 1)}`);
  },

  judge(p, task) {
    const ratio = (1 + p.e) / (1 - p.e);
    return Math.abs(ratio - task.target) < 1e-6
      ? { ok: true, message: `Верно: скорости отличаются в ${ru(ratio, 2)} раза.` }
      : { ok: false, message: `Получилось в ${ru(ratio, 2)} раза, а нужно в ${ru(task.target)}.` };
  },
};

export const periods: Scene = {
  section: 'Космос',
  nav: 'III · Периоды',
  title: 'Третий закон Кеплера',
  subtitle: 'Квадрат периода обращения пропорционален кубу большой полуоси. Дальняя планета и путь проходит длиннее, и движется медленнее.',
  params: [{ key: 'a', label: 'Орбита второй планеты a', unit: 'а. е.', color: GREEN, min: 0.5, max: 9, step: 0.25, value: 4 }],
  legend: [[BLUE, 'Земля: a = 1, T = 1 год'], [RED, 'вторая планета'], [YELLOW, 'Солнце']],

  makeTask() {
    const [a, years] = pick([[2.25, 3.375], [4, 8], [6.25, 15.625], [9, 27]]);
    return {
      text: `Подбери орбиту так, чтобы год на планете длился ${ru(years, 3)} земных лет.`,
      fixed: {},
      target: a,
      hint: `${green('a')}=\\sqrt[3]{${red('T')}^2}`,
    };
  },

  formulas(p, task) {
    const law = `\\dfrac{${red('T')}^2}{${green('a')}^3}=1`;
    if (task) return [law, `${red(n(period(task.target), 3))}^2=${green('?')}^3`];
    return [law, `${red('T')}=\\sqrt{${green(n(p.a, 2))}^3}=${red(n(period(p.a), 2))}\\;\\text{лет}`];
  },

  duration: () => LOOP,

  draw(view, p, t) {
    const size = Math.max(p.a, 1) * 1.15;
    const { to, k } = camera(view, -size, size, -size, size);
    const slow = Math.max(period(p.a), 1);
    const years = (t / LOOP) * slow;
    starfield(view, t);
    const c = view.ctx;
    const planet = (a: number, color: string) => {
      const angle = (2 * Math.PI * years) / period(a);
      c.strokeStyle = color;
      c.globalAlpha = 0.45;
      c.beginPath();
      c.arc(...to([0, 0]), a * k, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = 1;
      const at = to([a * Math.cos(angle), a * Math.sin(angle)]);
      if (color === BLUE) earth(view, at, 8, to([0, 0]));
      else ball(view, at, 8, RUST, to([0, 0]), 'rgba(255,160,120,0.35)');
    };
    star(view, to([0, 0]), Math.min(10, 0.6 * k));
    planet(1, BLUE);
    planet(p.a, RED);
    caption(view, `Земных лет: ${ru(years, 1)} · оборотов второй планеты: ${ru(years / period(p.a), 2)}`);
  },

  judge(p, task) {
    return p.a === task.target
      ? { ok: true, message: `Верно: a = ${ru(p.a, 2)} а. е.` }
      : { ok: false, message: `Год получился ${ru(period(p.a), 2)} земных лет.` };
  },
};
