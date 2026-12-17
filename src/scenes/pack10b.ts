// Десятая пачка, механика: цепная линия, гироскоп, часы со спуском, дифференциал и катки.
// Первые четыре темы нарисованы в духе своих разделов (математика и физика), катки остались в мастерской Леонардо
// и выполнены чернилами по пергаменту, как и остальные его листы.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import type { View } from '../draw.ts';
import { INK, STONE, circlePoints, endGrain, hatch, ink, person, rope, shadow, sheet, solid } from '../leonardo/sketch.ts';
import { ball, glow, shade, tint } from './chem-art.ts';
import { BLUE, GREEN, RED, YELLOW, blue, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { caption } from './euclid.ts';
import { TAU, clamp, finish, hint, judged, stage } from './kit.ts';
import { fill, gradient, stroke } from './land-art.ts';

const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const ease = (f: number) => f * f * (3 - 2 * f);

/** Тёмная «доска» физики и математики: тот же фон, что у соседних тем раздела. */
const PHYSICS: [string, string, string] = ['#101a2e', '#060a14', '#7cc4ff'];
const MATH: [string, string, string] = ['#14182e', '#080a14', '#a99cff'];
const BRASS = '#e0b25a';

// ——— Цепная линия (раздел «Анализ») ———

const sag = (a: number) => a * (Math.cosh(2 / a) - 1);

export const catenary: Scene = {
  alive: false,
  section: 'Анализ',
  nav: 'Арка и цепная линия',
  title: 'Как провисает цепь',
  subtitle: 'Цепь, подвешенная за концы, провисает по линии y = a·ch(x/a), а не по параболе. Если перевернуть её вверх ногами, получится идеальная арка, в которой нет изгибающих напряжений.',
  params: [{ key: 'a', label: 'Параметр цепи a', unit: 'м', color: YELLOW, min: 0.5, max: 3, step: 0.5, value: 1.5 }],
  legend: [[YELLOW, 'цепная линия'], [BLUE, 'арка']],

  makeTask() {
    const a = pick([1, 1.5, 2, 2.5]);
    return { text: `Цепь подвешена в точках на расстоянии 4 м друг от друга и провисает на ${ru(sag(a), 2)} м. Найди параметр a.`, fixed: {}, target: a, hint: `s=a\\left(\\operatorname{ch}\\dfrac{2}{a}-1\\right)` };
  },

  formulas(p, task) {
    const law = `y=a\\,\\operatorname{ch}\\dfrac{x}{a},\\qquad s=a\\left(\\operatorname{ch}\\dfrac{L}{a}-1\\right)`;
    if (task) return [law];
    return [law, `s=${yellow(n(sag(p.a), 2))}\\,\\text{м}\\quad(L=2\\,\\text{м})`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, ...MATH);
    const { w, h } = view;
    const s = sag(p.a);
    const k = Math.min((w - 90) / 5.4, (h - 110) / (2 * s + 1.4), 96);
    const cx = w / 2;
    const cy = h / 2 - 4;
    const X = (x: number) => cx + x * k;
    const Y = (y: number) => cy - y * k;
    // координатная сетка: метровые клетки и оси
    const gx = Math.floor((w / 2 - 10) / k);
    const gy = Math.floor((h / 2 - 34) / k);
    for (let i = -gx; i <= gx; i++) line(view, X(i), Y(-gy), X(i), Y(gy), i ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.3)');
    for (let j = -gy; j <= gy; j++) line(view, X(-gx), Y(j), X(gx), Y(j), j ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.3)');
    // y = a·ch(x/a) − a − s: концы цепи на оси, середина на s ниже; арка — то же, но вверх
    const chain = (x: number) => p.a * (Math.cosh(x / p.a) - 1) - s;
    const sample = (f: (x: number) => number): P[] => Array.from({ length: 81 }, (_, i) => {
      const x = -2 + (i / 80) * 4;
      return [X(x), Y(f(x))];
    });
    const parabola = (x: number) => (s * x * x) / 4 - s;
    stroke(view, sample(parabola), 'rgba(255,170,120,0.8)', 1.6, [6, 5]);
    stroke(view, sample((x) => -chain(x)), BLUE, 3);
    // звенья цепи — равные дуги, а не равные шаги по x
    const dense = sample(chain);
    const arc = [0];
    for (let i = 1; i < dense.length; i++) arc.push(arc[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    stroke(view, dense, shade(YELLOW, 0.65), 5.5);
    const links = 16;
    for (let i = 0; i <= links; i++) {
      const at = (arc[arc.length - 1] * i) / links;
      const j = Math.max(1, arc.findIndex((d) => d >= at));
      dot(view, dense[Math.min(j, dense.length - 1)], 4, YELLOW);
    }
    // точки подвеса и глубина провисания
    for (const x of [-2, 2]) {
      glow(view, [X(x), Y(0)], 14, '#ffffff', 0.4);
      dot(view, [X(x), Y(0)], 5, '#fff');
    }
    line(view, X(2.35), Y(0), X(2.35), Y(-s), '#fff', 1.4);
    line(view, X(2.28), Y(0), X(2.42), Y(0), '#fff', 1.4);
    line(view, X(2.28), Y(-s), X(2.42), Y(-s), '#fff', 1.4);
    text(view, `${ru(s, 2)} м`, X(2.35) + 8, Y(-s / 2), '#fff', 'left');
    text(view, 'пунктир — парабола', cx, Y(-s) + 24, 'rgba(255,170,120,0.95)');
    hint(view, 'Перевёрнутая цепь — устойчивая арка');
    finish(view, task ? 'Подбери параметр a' : `Провисание ${ru(s, 2)} м`);
  },

  judge(p, task) {
    const ok = same(p.a, task.target);
    return judged(ok, `Верно: a = ${ru(task.target, 1)} м.`, p.a > task.target ? 'Провисание меньше нужного: цепь слишком натянута.' : 'Провисание больше нужного.');
  },
};

// ——— Гироскоп (раздел «Механика») ———

const prec = (omega: number, r: number) => (0.5 * 9.81 * r) / (0.002 * omega);

export const gyro: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Гироскоп',
  title: 'Волчок не падает',
  subtitle: 'Быстро вращающийся волчок не опрокидывается под действием силы тяжести, а медленно описывает круг вокруг вертикали. Чем быстрее он вращается, тем медленнее прецессия.',
  params: [
    { key: 'w', label: 'Вращение диска', unit: 'рад/с', color: YELLOW, min: 20, max: 200, step: 10, value: 100 },
    { key: 'r', label: 'Расстояние до центра тяжести', unit: 'м', color: RED, min: 0.05, max: 0.2, step: 0.05, value: 0.1 },
  ],
  legend: [[YELLOW, 'ось волчка'], [RED, 'сила тяжести']],

  makeTask() {
    const w = pick([50, 70, 100, 140, 200]);
    return { text: `Диск массой 0,5 кг и моментом инерции 0,002 кг·м² закреплён на оси на расстоянии 0,1 м от опоры. Прецессия идёт со скоростью ${ru(prec(w, 0.1), 2)} рад/с. Какова скорость вращения диска?`, fixed: { r: 0.1 }, target: w, hint: `\\Omega=\\dfrac{m g r}{I\\,\\omega}` };
  },

  formulas(p, task) {
    const law = `\\Omega=\\dfrac{m\\,g\\,r}{I\\,\\omega}`;
    if (task) return [law];
    return [law, `\\Omega=\\dfrac{0{,}5\\cdot9{,}81\\cdot${red(n(p.r, 2))}}{0{,}002\\cdot${yellow(n(p.w, 0))}}=${green(n(prec(p.w, p.r), 2))}\\,\\text{рад/с}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    stage(view, ...PHYSICS);
    const { w, h } = view;
    const now = t > 0 ? t : 0;
    const Om = prec(p.w, p.r);
    const a = now * Om + 0.75; // куда повёрнута ось в горизонтальной плоскости (+ угол обзора, чтобы диск не был ребром)
    const spin = now * p.w * 0.12;
    const cx = w / 2;
    const floor = h - 98;
    const pivot: P = [cx, floor - Math.min(78, h * 0.22)];
    const reach = Math.min(w * 0.34, 150);
    const tilt = 0.36; // сжатие глубины: вид чуть сверху
    const dir: P = [Math.cos(a), Math.sin(a)]; // (вправо, к зрителю)
    const at = (d: number): P => [pivot[0] + dir[0] * d, pivot[1] + dir[1] * d * tilt - d * 0.1];
    const R = Math.min(52, reach * 0.4);
    const disk = at(reach * 0.78);
    const tip = at(reach * 1.08);
    const near = dir[1] > 0; // диск ближе к зрителю, чем опора

    // пол, тень и след, который чертит конец оси
    const floorGlow = gradient(view, 0, floor - 40, 0, h, [[0, 'rgba(124,196,255,0)'], [1, 'rgba(124,196,255,0.16)']]);
    view.ctx.fillStyle = floorGlow;
    view.ctx.fillRect(0, floor - 40, w, h - floor + 40);
    stroke(view, Array.from({ length: 73 }, (_, i): P => [pivot[0] + Math.cos((i / 72) * TAU) * reach * 1.08, pivot[1] + Math.sin((i / 72) * TAU) * reach * 1.08 * tilt - reach * 0.108]), 'rgba(255,217,122,0.3)', 1.4, [5, 6]);
    glow(view, [cx, floor + 6], 56, '#000000', 0.55);

    const axle = () => {
      stroke(view, [pivot, tip], '#2a3042', 7);
      stroke(view, [pivot, tip], '#aeb7cc', 4);
      stroke(view, [pivot, tip], '#eef2ff', 1.4);
    };
    const drawDisk = () => {
      const pts = (rr: number): P[] => Array.from({ length: 49 }, (_, i) => {
        const f = (i / 48) * TAU;
        return [disk[0] - Math.cos(f) * rr * dir[1], disk[1] + Math.cos(f) * rr * dir[0] * tilt - Math.sin(f) * rr];
      });
      fill(view, pts(R), gradient(view, disk[0] - R, disk[1] - R, disk[0] + R, disk[1] + R, [[0, '#ffe39a'], [0.55, BRASS], [1, '#7a5a22']]));
      stroke(view, [...pts(R), pts(R)[0]], '#fff3c9', 1.6);
      fill(view, pts(R * 0.78), 'rgba(16,12,6,0.45)');
      for (let i = 0; i < 6; i++) {
        const f = spin + (i / 6) * TAU;
        const e = (rr: number): P => [disk[0] - Math.cos(f) * rr * dir[1], disk[1] + Math.cos(f) * rr * dir[0] * tilt - Math.sin(f) * rr];
        stroke(view, [e(R * 0.14), e(R * 0.96)], i === 0 ? RED : 'rgba(255,243,201,0.75)', i === 0 ? 3 : 1.6);
      }
      ball(view, disk, R * 0.16, '#cfd6e8');
    };

    if (!near) drawDisk();
    // опора: конус и круглая подставка
    const base = gradient(view, cx - 30, 0, cx + 30, 0, [[0, '#56627e'], [0.5, '#c4cde4'], [1, '#3a4358']]);
    fill(view, [[cx - 8, pivot[1] + 4], [cx + 8, pivot[1] + 4], [cx + 26, floor], [cx - 26, floor]], base);
    fill(view, circlePoints([cx, floor], 34, 0, TAU, 28, 0.28), gradient(view, cx - 34, floor, cx + 34, floor, [[0, '#3a4358'], [0.5, '#8d99b6'], [1, '#2c3346']]));
    axle();
    if (near) drawDisk();
    ball(view, pivot, 6, '#e9eeff');

    // векторы: сила тяжести, момент импульса и направление прецессии
    const arrowLen = 14 + 54 * clamp(p.r / 0.2, 0.25, 1);
    const tag = (s: string, x: number, y: number, color: string) => {
      const px = clamp(x, 18, w - 18);
      view.ctx.fillStyle = 'rgba(10,14,28,0.85)';
      view.ctx.beginPath();
      view.ctx.roundRect(px - 11, y - 10, 22, 16, 5);
      view.ctx.fill();
      text(view, s, px, y + 2, color);
    };
    const gEnd: P = [disk[0], disk[1] + arrowLen];
    vector(view, disk, gEnd, RED, '');
    tag('mg', gEnd[0], gEnd[1] + 14, RED);
    const spinTip: P = [clamp(disk[0] + dir[0] * 34, 24, w - 24), disk[1] + dir[1] * 34 * tilt - 4];
    vector(view, disk, spinTip, GREEN, '');
    tag('L', spinTip[0] + (dir[0] >= 0 ? 12 : -12), spinTip[1] - 8, GREEN);
    line(view, cx, pivot[1] - 4, cx, pivot[1] - 58, 'rgba(255,255,255,0.45)', 1.2, [3, 4]);
    const sweepFrom = -2.1;
    stroke(view, Array.from({ length: 21 }, (_, i): P => {
      const f = sweepFrom + (i / 20) * 1.5;
      return [cx + Math.cos(f) * 34, pivot[1] - 40 + Math.sin(f) * 34 * tilt];
    }), YELLOW, 2.2);
    text(view, 'Ω', cx + 44, pivot[1] - 62, YELLOW);

    text(view, `прецессия ${ru(Om, 2)} рад/с`, w / 2, h - 62, YELLOW);
    hint(view, 'Нажми «Запустить»: ось медленно обходит вертикаль');
    finish(view, task ? 'Подбери скорость вращения' : `Ω = ${ru(Om, 2)} рад/с`);
  },

  judge(p, task) {
    const ok = p.w === task.target;
    return judged(ok, `Верно: ${task.target} рад/с.`, p.w > task.target ? 'Диск вращается слишком быстро: прецессия медленнее.' : 'Диск вращается слишком медленно: прецессия быстрее.');
  },
};

// ——— Часы со спуском (раздел «Механика») ———

const period = (L: number) => TAU * Math.sqrt(L / 9.81);

export const clockwork: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Часовой механизм',
  title: 'Маятник и спусковое колесо',
  subtitle: 'В часах спусковое колесо пропускает по одному зубцу за каждое качание маятника. Период маятника зависит только от его длины, поэтому число зубцов и длина определяют, за какое время колесо сделает оборот.',
  params: [
    { key: 'L', label: 'Длина маятника', unit: 'м', color: YELLOW, min: 0.25, max: 1, step: 0.25, value: 1 },
    { key: 'z', label: 'Зубцов у колеса', unit: '', color: RED, min: 10, max: 60, step: 5, value: 30 },
  ],
  legend: [[YELLOW, 'маятник'], [RED, 'зубец колеса']],

  makeTask() {
    const L = pick([0.25, 0.5, 1]);
    const z = pick([20, 30, 40, 60]);
    return { text: `Маятник длиной ${ru(L, 2)} м. Спусковое колесо делает полный оборот за ${ru(z * period(L), 1)} с. Сколько у него зубцов?`, fixed: { L }, target: z, hint: `T=2\\pi\\sqrt{\\dfrac{L}{g}},\\;t=zT` };
  },

  formulas(p, task) {
    const law = `T=2\\pi\\sqrt{\\dfrac{L}{g}},\\qquad t_{\\text{оборота}}=z\\,T`;
    if (task) return [law];
    return [law, `T=${yellow(n(period(p.L), 2))}\\,\\text{с},\\;t=${green(n(p.z * period(p.L), 1))}\\,\\text{с}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    stage(view, ...PHYSICS);
    const { w, h } = view;
    const T = period(p.L);
    const now = t > 0 ? t : 0;
    const R = Math.min(50, (h - 190) / 2.6, w * 0.17);
    const cx = w / 2;
    const wy = 40 + 1.5 * R;
    const pivot: P = [cx, wy - 1.5 * R];
    const th = 0.28 * Math.sin((now / T) * TAU);
    // колесо сдвигается на зубец за один период, рывком в начале качания
    const turns = Math.floor(now / T) + ease(clamp((now / T - Math.floor(now / T)) * 5, 0, 1));
    const rot = (turns / p.z) * TAU;

    // задняя стенка часов и циферблат-шкала
    fill(view, circlePoints([cx, wy], R * 1.5, 0, TAU, 40), 'rgba(124,196,255,0.06)');
    ring(view, [cx, wy], R * 1.5, 'rgba(124,196,255,0.25)', 1.2);

    // маятник: стержень и груз, он за колесом
    const avail = h - 96 - pivot[1] - 14;
    const len = Math.max(R * 1.8, avail * (0.45 + 0.55 * p.L));
    const bob: P = [pivot[0] + Math.sin(th) * len, pivot[1] + Math.cos(th) * len];
    stroke(view, [pivot, bob], '#2a3042', 5);
    stroke(view, [pivot, bob], '#c9d2e8', 2.4);
    glow(view, bob, 30, YELLOW, 0.4);
    ball(view, bob, 13, YELLOW);

    // спусковое колесо: пильчатые зубцы
    const teeth: P[] = [];
    const pitch = TAU / p.z;
    const toothDepth = Math.max(4, R * 0.2);
    for (let i = 0; i < p.z; i++) {
      const a = rot + i * pitch;
      teeth.push([cx + Math.cos(a) * (R - toothDepth), wy + Math.sin(a) * (R - toothDepth)], [cx + Math.cos(a + pitch * 0.18) * R, wy + Math.sin(a + pitch * 0.18) * R]);
    }
    fill(view, teeth, gradient(view, cx - R, wy - R, cx + R, wy + R, [[0, '#ffe39a'], [0.5, BRASS], [1, '#7a5a22']]));
    stroke(view, [...teeth, teeth[0]], '#fff3c9', 1);
    fill(view, circlePoints([cx, wy], R * 0.62, 0, TAU, 32), '#0d1220');
    for (let k = 0; k < 5; k++) {
      const a = rot * 3 + (k / 5) * TAU;
      stroke(view, [[cx, wy], [cx + Math.cos(a) * R * 0.66, wy + Math.sin(a) * R * 0.66]], BRASS, Math.max(2, R * 0.07));
    }
    ball(view, [cx, wy], R * 0.1, '#cfd6e8');
    // красный зубец-метка: первый зубец колеса
    const mark0 = [[cx + Math.cos(rot) * (R - toothDepth), wy + Math.sin(rot) * (R - toothDepth)], [cx + Math.cos(rot + pitch * 0.18) * R, wy + Math.sin(rot + pitch * 0.18) * R], [cx + Math.cos(rot + pitch * 0.08) * (R * 0.7), wy + Math.sin(rot + pitch * 0.08) * (R * 0.7)]] as P[];
    fill(view, mark0, RED);

    // анкер качается вместе с маятником; палеты заходят между зубцами
    const rotate = (q: P): P => {
      const dx = q[0] - pivot[0];
      const dy = q[1] - pivot[1];
      return [pivot[0] + dx * Math.cos(-th) - dy * Math.sin(-th), pivot[1] + dx * Math.sin(-th) + dy * Math.cos(-th)];
    };
    const left = rotate([cx - Math.sin(0.58) * R, wy - Math.cos(0.58) * R]);
    const right = rotate([cx + Math.sin(0.58) * R, wy - Math.cos(0.58) * R]);
    const arm = tint('#a9b4d0', 1);
    stroke(view, [pivot, left], '#2a3042', 7);
    stroke(view, [pivot, right], '#2a3042', 7);
    stroke(view, [pivot, left], arm, 3.4);
    stroke(view, [pivot, right], arm, 3.4);
    for (const q of [left, right]) ball(view, q, 4.2, '#eef2ff');
    ball(view, pivot, 6, '#e9eeff');

    text(view, `период ${ru(T, 2)} с, оборот колеса ${ru(p.z * T, 1)} с`, w / 2, h - 62, YELLOW);
    hint(view, 'Нажми «Запустить»: каждое качание сдвигает колесо на один зубец');
    finish(view, task ? 'Подбери число зубцов' : `Оборот за ${ru(p.z * T, 1)} с`);
  },

  judge(p, task) {
    const ok = p.z === task.target;
    return judged(ok, `Верно: ${task.target} зубцов.`, p.z > task.target ? 'Зубцов слишком много: оборот был бы дольше.' : 'Зубцов слишком мало: оборот был бы короче.');
  },
};

// ——— Дифференциал (раздел «Механика») ———

export const differential: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Дифференциал',
  title: 'Колёса на повороте',
  subtitle: 'На повороте внешнее колесо проходит больший путь, чем внутреннее. Дифференциал позволяет им вращаться с разной скоростью, сохраняя неизменной их полусумму, равную скорости вращения корпуса.',
  params: [
    { key: 'c', label: 'Вращение корпуса', unit: 'об/мин', color: YELLOW, min: 20, max: 100, step: 10, value: 60 },
    { key: 'l', label: 'Левое колесо', unit: 'об/мин', color: BLUE, min: 0, max: 200, step: 10, value: 50 },
  ],
  legend: [[BLUE, 'левое колесо'], [RED, 'правое колесо'], [YELLOW, 'корпус']],

  makeTask() {
    const c = pick([40, 60, 80, 100]);
    const r = pick([20, 40, 120, 160].filter((q) => 2 * c - q >= 0 && 2 * c - q <= 200));
    return { text: `Корпус дифференциала вращается со скоростью ${c} об/мин, правое колесо — ${r} об/мин. Подбери скорость левого колеса.`, fixed: { c }, target: 2 * c - r, hint: `\\omega_L+\\omega_R=2\\,\\omega_c` };
  },

  formulas(p, task) {
    const law = `\\omega_L+\\omega_R=2\\,\\omega_c`;
    if (task) return [law];
    return [law, `\\omega_R=2\\cdot${yellow(n(p.c, 0))}-${blue(n(p.l, 0))}=${red(n(2 * p.c - p.l, 0))}\\,\\text{об/мин}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    stage(view, ...PHYSICS);
    const { w, h } = view;
    const now = t > 0 ? t : 0;
    const r = 2 * p.c - p.l;
    const cx = w / 2;
    const cy = h / 2 - 8;
    const Rg = Math.min(50, w / 7, (h - 200) / 2);
    const colW = Math.min(30, w / 11);
    const half = Math.min(h * 0.3, 118);
    const px = (v: number) => v * 0.55; // пикселей в секунду на оборот в минуту

    // бегущая лента: деления сдвигаются со скоростью колеса, поэтому разность скоростей видна сразу
    const strip = (x: number, v: number, color: string, name: string, num: number) => {
      const g = gradient(view, x - colW / 2, 0, x + colW / 2, 0, [[0, shade(color, 0.45)], [0.5, color], [1, shade(color, 0.45)]]);
      view.ctx.save();
      view.ctx.beginPath();
      view.ctx.roundRect(x - colW / 2, cy - half, colW, half * 2, 6);
      view.ctx.clip();
      view.ctx.fillStyle = g;
      view.ctx.fillRect(x - colW / 2, cy - half, colW, half * 2);
      const gap = 14;
      const off = (((px(v) * now) % gap) + gap) % gap;
      for (let y = cy + half + gap - off; y > cy - half - gap; y -= gap) line(view, x - colW / 2, y, x + colW / 2, y, 'rgba(8,10,20,0.55)', 2.4);
      view.ctx.restore();
      text(view, name, x, cy - half - 12, '#c9d2e8');
      text(view, `${num}`, x, cy + half + 18, color);
    };
    const gx = Rg + colW / 2;
    strip(cx - gx, p.l, BLUE, 'левое', p.l);
    strip(cx + gx, r, RED, 'правое', r);
    // корпус — узкая жёлтая лента за сателлитом
    line(view, cx, cy - half, cx, cy + half, tint(YELLOW, 0.3), 8);
    const gap = 14;
    const off = (((px(p.c) * now) % gap) + gap) % gap;
    for (let y = cy + half + gap - off; y > cy - half - gap; y -= gap) {
      if (y < cy - half || y > cy + half) continue;
      line(view, cx - 7, y, cx + 7, y, YELLOW, 2);
    }
    text(view, 'корпус', cx, cy - half - 12, '#c9d2e8');
    text(view, `${p.c}`, cx, cy + half + 18, YELLOW);

    // сателлит зацепляется с обеими лентами и вращается на разности их скоростей
    const spinA = (-(px(r) - px(p.l)) / (2 * Rg)) * now;
    const teeth = 14;
    const gear: P[] = [];
    for (let i = 0; i < teeth; i++) {
      const a = spinA + (i / teeth) * TAU;
      for (const [d, rr] of [[-0.3, -0.12], [-0.12, 0.1], [0.12, 0.1], [0.3, -0.12]] as const) gear.push([cx + Math.cos(a + (d * TAU) / teeth) * (Rg + rr * Rg * 0.5), cy + Math.sin(a + (d * TAU) / teeth) * (Rg + rr * Rg * 0.5)]);
    }
    glow(view, [cx, cy], Rg * 1.8, YELLOW, 0.14);
    fill(view, gear, gradient(view, cx - Rg, cy - Rg, cx + Rg, cy + Rg, [[0, '#dfe6f8'], [0.5, '#8f9bb8'], [1, '#444c66']]));
    stroke(view, [...gear, gear[0]], '#f2f5ff', 1.2);
    fill(view, circlePoints([cx, cy], Rg * 0.55, 0, TAU, 28), '#0d1220');
    for (let k = 0; k < 3; k++) {
      const a = spinA + (k / 3) * TAU;
      stroke(view, [[cx, cy], [cx + Math.cos(a) * Rg * 0.56, cy + Math.sin(a) * Rg * 0.56]], '#8f9bb8', 3);
    }
    ball(view, [cx, cy], Rg * 0.16, YELLOW);
    view.ctx.fillStyle = 'rgba(10,14,28,0.9)';
    view.ctx.fillRect(cx - 32, cy + Rg + 8, 64, 17);
    text(view, 'сателлит', cx, cy + Rg + 21, 'rgba(201,210,232,0.95)');

    line(view, cx - gx, cy - half - 2, cx + gx, cy - half - 2, 'rgba(255,255,255,0.28)', 1, [4, 4]);
    hint(view, 'Сумма скоростей колёс всегда равна удвоенной скорости корпуса');
    finish(view, task ? 'Подбери скорость левого колеса' : `Левое ${p.l}, правое ${r}, корпус ${p.c}`);
  },

  judge(p, task) {
    const ok = p.l === task.target;
    return judged(ok, `Верно: ${task.target} об/мин.`, `При такой скорости правое колесо вращается со скоростью ${2 * p.c - p.l} об/мин.`);
  },
};

// ——— Катки (мастерская Леонардо) ———

const dragRoll = (m: number, r: number) => (m * 9.81 * 0.5) / r;
const dragSlide = (m: number) => 0.4 * m * 9.81;

/** Полоса силы в чернильном стиле: заливка с косой штриховкой. */
function forceBar(view: View, x: number, y: number, len: number, tone: [string, string], edge: string) {
  const box: P[] = [[x, y], [x + len, y], [x + len, y + 13], [x, y + 13]];
  solid(view, box, tone, [x, y], [x, y + 13], edge, 1.2);
  hatch(view, box, 5, '#2a1a0c', 0.3);
}

export const rollers: Scene = {
  alive: false,
  section: 'Леонардо',
  nav: 'Катки и трение',
  title: 'Груз на круглых брёвнах',
  subtitle: 'Леонардо заметил, что тащить груз на катках намного легче, чем волоком. Сопротивление качению обратно пропорционально радиусу каток, поэтому толстые брёвна лучше тонких.',
  params: [
    { key: 'm', label: 'Масса груза', unit: 'кг', color: YELLOW, min: 100, max: 1000, step: 100, value: 500 },
    { key: 'r', label: 'Радиус катка', unit: 'см', color: BLUE, min: 5, max: 20, step: 5, value: 10 },
  ],
  legend: [[RED, 'тянуть волоком'], [GREEN, 'тянуть на катках']],

  makeTask() {
    const m = pick([500, 1000]);
    const r = pick([5, 10, 15, 20]);
    return { text: `Груз ${m} кг везут на катках, сила тяги ${ru(dragRoll(m, r), 0)} Н (сопротивление считать как 0,5 см × вес / радиус). Каков радиус катка?`, fixed: { m }, target: r, hint: `F=\\dfrac{c\\,m\\,g}{r},\\;c=0{,}5\\,\\text{см}` };
  },

  formulas(p, task) {
    const law = `F_{\\text{катки}}=\\dfrac{c\\,m g}{r},\\qquad F_{\\text{волоком}}=\\mu\\,m g`;
    if (task) return [law];
    return [law, `F_{\\text{катки}}=${green(n(dragRoll(p.m, p.r), 0))}\\,\\text{Н},\\;F_{\\text{волоком}}=${red(n(dragSlide(p.m), 0))}\\,\\text{Н}`];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    const { w, h } = view;
    sheet(view, 'rulli');
    const now = clamp(t > 0 ? t : 0, 0, 6);
    const ground = h - 112;
    const rr = clamp(7 + p.r * 1.2, 11, 30);
    const bw = clamp(w * 0.36, 96, 180);
    const bh = Math.min(58, h * 0.17);
    const room = Math.max(0, w - bw - 28 - 96);
    const dist = (now / 6) * room;
    const bx = 28 + dist;
    const top = ground - 2 * rr - bh;

    // земля: линия и густая штриховка
    ink(view, [[14, ground], [w - 14, ground]], INK, 1.8);
    hatch(view, [[14, ground], [w - 14, ground], [w - 14, ground + 12], [14, ground + 12]], 5, INK, 0.35);
    shadow(view, [bx + bw / 2, ground + 2], bw * 0.5);

    // катки: торцы брёвен, видны сбоку. Они едут вдвое медленнее груза, а выехавшие сзади переносят вперёд
    const spacing = bw / 3;
    const count = 5;
    const turn = dist / (2 * rr);
    for (let i = 0; i < count; i++) {
      const u = (((i * spacing - dist / 2 + spacing / 2) % (count * spacing)) + count * spacing) % (count * spacing) - spacing / 2;
      const cx = bx + u;
      if (cx + rr < 16 || cx - rr > w - 16) continue;
      endGrain(view, [cx, ground - rr], rr);
      ink(view, [[cx, ground - rr], [cx + Math.cos(turn) * rr * 0.85, ground - rr + Math.sin(turn) * rr * 0.85]], 'rgba(60,35,12,0.9)', 1.3);
    }

    // груз: тёсаный камень со штриховкой
    const block: P[] = [[bx, top], [bx + bw, top], [bx + bw, top + bh], [bx, top + bh]];
    solid(view, block, STONE, [bx, top], [bx + bw, top + bh], '#2a1a0c', 1.6);
    hatch(view, block, 7, INK, 0.2);
    ink(view, [[bx + 4, top + 5], [bx + bw - 4, top + 5]], 'rgba(255,255,255,0.35)', 0.8);
    text(view, `${ru(p.m, 0)} кг`, bx + bw / 2, top + bh / 2 + 4, '#f0e3c4');

    // мастер тянет верёвку
    const ph = Math.min(104, ground - 40);
    const px = Math.min(w - 40, bx + bw + 84);
    const hands: P = [px - 12, ground - ph * 0.62];
    rope(view, [[bx + bw, top + bh * 0.5], [(bx + bw + hands[0]) / 2, (top + bh * 0.5 + hands[1]) / 2 + 4], hands], 2);
    person(view, px, ground, ph, now > 0 && now < 6 ? now * 5 : 0, hands);

    // силы: две полосы в одном масштабе
    const mx = Math.max(dragSlide(1000), 1);
    const x0 = 34;
    const bar = w - 68;
    text(view, `волоком: ${ru(dragSlide(p.m), 0)} Н`, x0, h - 96, '#e08a6e', 'left');
    forceBar(view, x0, h - 92, Math.max(4, (dragSlide(p.m) / mx) * bar), ['#d9795f', '#7a3a2a'], '#2a1a0c');
    text(view, `на катках: ${ru(dragRoll(p.m, p.r), 0)} Н`, x0, h - 70, '#a8c67e', 'left');
    forceBar(view, x0, h - 66, Math.max(4, (dragRoll(p.m, p.r) / mx) * bar), ['#a8c67e', '#4d6a2c'], '#2a1a0c');
    caption(view, task ? 'Подбери радиус катка' : `На катках в ${ru(dragSlide(p.m) / dragRoll(p.m, p.r), 0)} раз легче`);
  },

  judge(p, task) {
    const ok = p.r === task.target;
    return judged(ok, `Верно: ${task.target} см.`, p.r > task.target ? 'Каток слишком толстый: тянуть было бы легче.' : 'Каток слишком тонкий: тянуть было бы тяжелее.');
  },
};

export const pack10bScenes: Scene[] = [catenary, gyro, clockwork, differential, rollers];
