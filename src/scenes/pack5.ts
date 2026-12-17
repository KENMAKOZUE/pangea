// Пятая пачка: механика, тепло и оптика. Полиспаст, трение, центр масс, гидравлический пресс, капиллярность,
// закон Стокса, броуновское движение, энтропия, стоячие волны в трубе, дифракция на щели, зеркала, призма, RGB и CMY.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, blue, dot, green, red, vector, yellow, type P } from './common.ts';
import { stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, split, stage, type Rect } from './kit.ts';
import { ease, slab } from './pack2.ts';

const G = 9.8;
const PURPLE_ = '#b27cff';
const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const clock0 = (t: number, clock: number) => (t > 0 ? t : clock);
const arc = (view: { ctx: CanvasRenderingContext2D }, x: number, y: number, r: number, a0: number, a1: number, color: string, w = 2) => {
  view.ctx.strokeStyle = color;
  view.ctx.lineWidth = w;
  view.ctx.beginPath();
  view.ctx.arc(x, y, r, a0, a1);
  view.ctx.stroke();
};
const poly = (view: { ctx: CanvasRenderingContext2D }, pts: P[], color: string) => {
  view.ctx.fillStyle = color;
  view.ctx.beginPath();
  pts.forEach((q, i) => (i ? view.ctx.lineTo(q[0], q[1]) : view.ctx.moveTo(q[0], q[1])));
  view.ctx.closePath();
  view.ctx.fill();
};
const fullBox = (view: { w: number; h: number }): Rect => ({ x: 12, y: 28, w: view.w - 24, h: view.h - 68 });

// ——— Полиспаст ———

export const pulley: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Блоки и полиспаст',
  title: 'Выигрыш в силе и проигрыш в пути',
  subtitle: 'Чем больше верёвок держит груз, тем меньшая сила нужна, но тем длиннее надо вытянуть верёвку. Работа остаётся той же.',
  params: [
    { key: 'k', label: 'Верёвок держит груз', unit: '', color: BLUE, min: 1, max: 6, step: 1, value: 2 },
    { key: 'm', label: 'Масса груза', unit: 'кг', color: RED, min: 10, max: 100, step: 5, value: 60 },
  ],
  legend: [[RED, 'вес груза'], [YELLOW, 'сила руки'], [BLUE, 'верёвка']],

  makeTask() {
    const m = pick([40, 60, 80]);
    const k = pick([2, 3, 4]);
    return { text: `Груз массой ${m} кг надо держать силой ${ru((m * G) / k, 0)} Н. Сколько верёвок должны его держать? Трением и весом блоков пренебречь.`, fixed: { m }, target: k, hint: `F=\\dfrac{mg}{k}` };
  },

  formulas(p, task) {
    const law = `F=\\dfrac{mg}{k},\\qquad s=kh`;
    if (task) return [law];
    return [law, `F=\\dfrac{${red(n(p.m, 0))}\\cdot9{,}8}{${blue(n(p.k, 0))}}=${yellow(n((p.m * G) / p.k, 0))}\\,\\text{Н}`, `A=F\\,s=mgh`];
  },

  duration: () => 4,

  draw(view, p, t) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const k = Math.round(p.k);
    const lift = (t > 0 ? ease(Math.min(1, t / 3.5)) : 0) * 0.8;
    const cx = view.w * 0.42;
    const top = 44;
    slab(view, cx - 90, top - 14, 180, 12, '#5b6b92', 4);
    const upper = Math.ceil(k / 2);
    const gx = cx;
    const gy = top + 96 + (view.h - 230) * (1 - lift) * 0.55;
    // верхние блоки
    for (let i = 0; i < upper; i++) dot(view, [cx - 30 + i * 60 - (upper - 1) * 30, top + 24], 14, '#8d9ac8');
    // нижний блок с грузом
    dot(view, [gx, gy], 14, '#8d9ac8');
    for (let i = 0; i < k; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = gx + side * (i < 2 ? 14 : 14 + 14 * Math.floor(i / 2));
      line(view, x, top + 24, x, gy, BLUE, 2);
    }
    slab(view, gx - 34, gy + 20, 68, 52, RED, 8);
    text(view, `${ru(p.m, 0)} кг`, gx, gy + 51, '#fff');
    const pullY = top + 40 + (view.h - 230) * lift * 0.8 * k * 0.18;
    const hx = cx + 120;
    line(view, gx + 14, top + 24, hx, top + 24, BLUE, 2);
    line(view, hx, top + 24, hx, pullY + 24, BLUE, 2);
    vector(view, [hx, pullY + 24], [hx, pullY + 24 + Math.min(80, ((p.m * G) / p.k) / 12)], YELLOW, '');
    if (hx > view.w * 0.55) text(view, `F = ${ru((p.m * G) / p.k, 0)} Н`, hx - 14, pullY + 70, YELLOW, 'right');
    else text(view, `F = ${ru((p.m * G) / p.k, 0)} Н`, hx + 14, pullY + 70, YELLOW, 'left');
    text(view, `верёвок: ${k}`, view.w - 20, 48, '#c9d2e8', 'right');
    hint(view, 'Нажми «Запустить»: груз поднимется, а верёвку придётся тянуть дальше');
    finish(view, 'Тянуть надо в k раз дальше, зато сила в k раз меньше');
  },

  judge(p, task) {
    const ok = Math.round(p.k) === task.target;
    return judged(ok, `Верно: число верёвок ${task.target}.`, `Тогда нужна сила ${ru((p.m * G) / p.k, 0)} Н, а не та, что в условии.`);
  },
};

// ——— Трение покоя и скольжения ———

const MU_S = 0.5;
const MU_K = 0.4;
const fric = (m: number, F: number) => (F <= MU_S * m * G ? F : MU_K * m * G);

export const friction: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Сила трения',
  title: 'Трение покоя и скольжения',
  subtitle: 'Пока ящик стоит, трение равно тянущей силе. Когда сила превысит предел покоя, ящик срывается с места, и трение скольжения оказывается меньше.',
  params: [
    { key: 'F', label: 'Тянущая сила', unit: 'Н', color: YELLOW, min: 0, max: 200, step: 5, value: 20 },
    { key: 'm', label: 'Масса ящика', unit: 'кг', color: RED, min: 5, max: 30, step: 5, value: 10 },
  ],
  legend: [[YELLOW, 'тянущая сила'], [RED, 'сила трения']],

  makeTask() {
    const m = pick([10, 15, 20]);
    return { text: `Ящик массой ${m} кг стоит на столе, коэффициент трения покоя 0,5. Подбери наименьшую тянущую силу, при которой он сдвинется.`, fixed: { m }, target: MU_S * m * G, hint: `F_{\\text{пред}}=\\mu_s m g` };
  },

  formulas(p, task) {
    const law = `F_{\\text{тр}}\\le\\mu_s mg,\\qquad F_{\\text{ск}}=\\mu_k mg`;
    if (task) return [law];
    const moves = p.F > MU_S * p.m * G;
    return [law, `\\mu_s mg=${red(n(MU_S * p.m * G, 0))}\\,\\text{Н},\\quad F_{\\text{тр}}=${red(n(fric(p.m, p.F), 0))}\\,\\text{Н}\\;${moves ? '\\Rightarrow\\text{скользит}' : '\\Rightarrow\\text{стоит}'}`];
  },

  duration: () => 3,

  draw(view, p, t) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const [pane, chart] = split(view, 0.5);
    const moves = p.F > MU_S * p.m * G;
    const slide = moves && t > 0 ? Math.min(pane.w * 0.4, 0.5 * (p.F - MU_K * p.m * G) / p.m * t * t * 3) : 0;
    const floor = pane.y + pane.h * 0.7;
    line(view, pane.x + 6, floor, pane.x + pane.w - 6, floor, '#8a6a3c', 3);
    const bw = 40 + p.m * 1.4;
    const bx = pane.x + 30 + slide;
    slab(view, bx, floor - bw * 0.8, bw, bw * 0.8, '#b98a52', 6);
    vector(view, [bx + bw, floor - bw * 0.4], [bx + bw + Math.min(100, p.F * 0.7), floor - bw * 0.4], YELLOW, '');
    const ft = fric(p.m, p.F);
    if (ft > 0) vector(view, [bx, floor - bw * 0.15], [bx - Math.min(100, ft * 0.7), floor - bw * 0.15], RED, '');
    text(view, `F = ${ru(p.F, 0)} Н, трение ${ru(ft, 0)} Н`, pane.x + pane.w / 2, pane.y + 22, '#c9d2e8');
    const at = plot(view, chart, [{ color: YELLOW, value: (x) => x, width: 1.5 }, { color: RED, value: (x) => fric(p.m, x), width: 3 }], { xmax: 200, ymin: 0, ymax: 200, x: 'сила, Н', y: 'трение, Н' });
    mark(view, at(p.F, ft), RED);
    hint(view, 'Трение растёт вместе с силой, пока ящик не сорвётся');
    finish(view, moves ? 'Ящик сдвинулся: трение упало до трения скольжения' : 'Ящик стоит: трение равно тянущей силе');
  },

  judge(p, task) {
    const lim = task.target;
    const ok = p.F > lim && p.F - lim <= 5.001;
    return judged(ok, `Верно: предел покоя ${ru(lim, 0)} Н, сила ${ru(p.F, 0)} Н.`, p.F <= lim ? 'Ящик не сдвинулся: силы мало.' : 'Сдвинется, но сила больше наименьшей: попробуй поменьше.');
  },
};

// ——— Центр масс и устойчивость ———

const tipAngle = (w: number, h: number) => (Math.atan(w / h) * 180) / Math.PI;

export const tilt: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Центр масс',
  title: 'Когда брусок опрокинется',
  subtitle: 'Тело устойчиво, пока отвесная линия из центра масс падает внутрь опоры. Высокий узкий брусок опрокидывается при малом наклоне, низкий широкий — при большом.',
  params: [
    { key: 'a', label: 'Наклон доски', unit: '°', color: YELLOW, min: 0, max: 80, step: 1, value: 10 },
    { key: 'w', label: 'Ширина бруска', unit: 'см', color: BLUE, min: 2, max: 10, step: 1, value: 4 },
    { key: 'h', label: 'Высота бруска', unit: 'см', color: RED, min: 2, max: 14, step: 1, value: 8 },
  ],
  legend: [[YELLOW, 'отвес из центра масс'], [RED, 'центр масс']],

  makeTask() {
    const [w, h] = pick([[4, 8], [3, 9], [5, 5], [6, 4], [4, 12]] as [number, number][]);
    return { text: `Брусок шириной ${w} см и высотой ${h} см стоит на наклонной доске. Подбери угол наклона, при котором он начнёт опрокидываться (в ближайший градус).`, fixed: { w, h }, target: tipAngle(w, h), hint: `\\operatorname{tg}\\alpha=\\dfrac{w}{h}` };
  },

  formulas(p, task) {
    const law = `\\operatorname{tg}\\alpha_{\\text{пред}}=\\dfrac{w}{h}`;
    if (task) return [law];
    return [law, `\\alpha_{\\text{пред}}=${yellow(n(tipAngle(p.w, p.h), 1))}^\\circ,\\quad\\alpha=${red(n(p.a, 0))}^\\circ`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#1f1812', '#0c0806', '#ffd36a');
    const a = (p.a * Math.PI) / 180;
    const k = Math.min((view.w - 90) / (p.w + 6), (view.h - 130) / (p.h + 6), 28);
    const ox = view.w / 2;
    const oy = view.h * 0.72;
    const rot = (x: number, y: number): P => [ox + x * Math.cos(a) + y * Math.sin(a), oy + x * Math.sin(a) - y * Math.cos(a)];
    const tip = p.a > tipAngle(p.w, p.h);
    const L = view.w * 0.38;
    line(view, ox - L * Math.cos(a), oy - L * Math.sin(a), ox + L * Math.cos(a), oy + L * Math.sin(a), '#8a6a3c', 4);
    // положение бруска: нижний угол ставим на доску
    const pts: P[] = [rot(-p.w * k / 2, 0), rot(p.w * k / 2, 0), rot(p.w * k / 2, p.h * k), rot(-p.w * k / 2, p.h * k)];
    poly(view, pts, tip ? 'rgba(255,107,107,0.55)' : 'rgba(124,196,255,0.5)');
    stroke(view, [...pts, pts[0]], tip ? RED : BLUE, 2);
    const cm = rot(0, (p.h * k) / 2);
    dot(view, cm, 5, RED);
    line(view, cm[0], cm[1], cm[0], Math.min(view.h - 52, cm[1] + 190), YELLOW, 1.5, [5, 4]);
    text(view, tip ? 'опрокидывается' : 'устойчив', view.w / 2, 46, tip ? RED : '#c9d2e8');
    hint(view, 'Пока жёлтая линия падает на основание, брусок стоит');
    finish(view, task ? 'Подбери угол опрокидывания' : `Предельный угол ${ru(tipAngle(p.w, p.h), 1)}°`);
  },

  judge(p, task) {
    const ok = Math.abs(p.a - task.target) < 1.01;
    return judged(ok, `Верно: примерно ${ru(task.target, 1)}°.`, p.a > task.target ? 'Уже перевернулся: угол больше предельного.' : 'Ещё стоит: угол меньше предельного.');
  },
};

// ——— Гидравлический пресс ———

export const hydraulic: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Гидравлический пресс',
  title: 'Закон Паскаля и гидравлический пресс',
  subtitle: 'Давление в жидкости передаётся по всем направлениям одинаково. Если площадь второго поршня больше, то и сила на нём больше во столько же раз.',
  params: [
    { key: 'F1', label: 'Сила на малом поршне', unit: 'Н', color: YELLOW, min: 10, max: 250, step: 5, value: 50 },
    { key: 'A1', label: 'Площадь малого поршня', unit: 'см²', color: BLUE, min: 2, max: 20, step: 1, value: 5 },
    { key: 'A2', label: 'Площадь большого поршня', unit: 'см²', color: RED, min: 20, max: 200, step: 10, value: 100 },
  ],
  legend: [[YELLOW, 'сила на малом поршне'], [RED, 'сила на большом'], [BLUE, 'жидкость']],

  makeTask() {
    const F2 = pick([1000, 2000, 3000, 4000]);
    return { text: `Малый поршень имеет площадь 5 см², большой — 100 см². Какую силу приложить к малому, чтобы большой давил с силой ${F2} Н?`, fixed: { A1: 5, A2: 100 }, target: F2 / 20, hint: `\\dfrac{F_1}{A_1}=\\dfrac{F_2}{A_2}` };
  },

  formulas(p, task) {
    const law = `p=\\dfrac{F_1}{A_1}=\\dfrac{F_2}{A_2}`;
    if (task) return [law];
    return [law, `F_2=F_1\\dfrac{A_2}{A_1}=${yellow(n(p.F1, 0))}\\cdot\\dfrac{${red(n(p.A2, 0))}}{${blue(n(p.A1, 0))}}=${red(n((p.F1 * p.A2) / p.A1, 0))}\\,\\text{Н}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#10203a', '#070b16', '#7cc4ff');
    const w1 = 24 + Math.sqrt(p.A1) * 7;
    const w2 = 24 + Math.sqrt(p.A2) * 7;
    const base = view.h - 90;
    const cx = view.w / 2;
    const x1 = cx - (w1 + w2) / 2 - 40;
    const x2 = cx + 40;
    slab(view, x1 - 10, base, x2 + w2 - x1 + 20, 24, '#3e5a8a', 8);
    slab(view, x1, base - 90, w1, 92, 'rgba(90,168,255,0.45)', 3);
    slab(view, x2, base - 90, w2, 92, 'rgba(90,168,255,0.45)', 3);
    slab(view, x1 + w1, base - 22, x2 - x1 - w1, 22, 'rgba(90,168,255,0.45)', 3);
    slab(view, x1 - 2, base - 100, w1 + 4, 14, '#c9d2e8', 3);
    slab(view, x2 - 2, base - 100, w2 + 4, 14, '#c9d2e8', 3);
    vector(view, [x1 + w1 / 2, base - 170], [x1 + w1 / 2, base - 104], YELLOW, '');
    vector(view, [x2 + w2 / 2, base - 170], [x2 + w2 / 2, base - 104], RED, '');
    text(view, `${ru(p.F1, 0)} Н`, x1 + w1 / 2, base - 182, YELLOW);
    text(view, `${ru((p.F1 * p.A2) / p.A1, 0)} Н`, x2 + w2 / 2, base - 182, RED);
    text(view, `${ru(p.A1, 0)} см²`, x1 + w1 / 2, base + 44, '#c9d2e8');
    text(view, `${ru(p.A2, 0)} см²`, x2 + w2 / 2, base + 44, '#c9d2e8');
    hint(view, 'Во сколько раз больше площадь, во столько раз больше сила');
    finish(view, task ? 'Подбери силу на малом поршне' : `Выигрыш в силе ×${ru(p.A2 / p.A1, 1)}`);
  },

  judge(p, task) {
    const ok = Math.abs(p.F1 - task.target) < 1;
    return judged(ok, `Верно: ${ru(task.target, 0)} Н.`, p.F1 > task.target ? 'Сила велика: большой поршень давит сильнее нужного.' : 'Сила мала: большой поршень давит слабее нужного.');
  },
};

// ——— Капиллярность ———

const rise = (sigma: number, r: number) => ((2 * sigma * 1e-3) / (1000 * G * r * 1e-3)) * 1000; // мм

export const capillary: Scene = {
  alive: false,
  section: 'Вещества',
  nav: 'Капиллярность',
  title: 'Подъём воды в тонкой трубке',
  subtitle: 'Поверхностное натяжение тянет воду вверх по стенкам тонкой трубки. Чем уже трубка, тем выше поднимается столбик: h = 2σ/(ρgr).',
  params: [
    { key: 'r', label: 'Радиус трубки', unit: 'мм', color: BLUE, min: 0.1, max: 2, step: 0.1, value: 0.5 },
    { key: 's', label: 'Поверхностное натяжение σ', unit: 'мН/м', color: YELLOW, min: 20, max: 80, step: 1, value: 73 },
  ],
  legend: [[BLUE, 'вода в трубке'], [YELLOW, 'уровень в стакане']],

  makeTask() {
    const r = pick([0.3, 0.5, 0.6, 1, 1.5]);
    return { text: `Вода (σ = 73 мН/м) поднялась в тонкой трубке на ${ru(rise(73, r), 1)} мм. Подбери радиус трубки.`, fixed: { s: 73 }, target: r, hint: `h=\\dfrac{2\\sigma}{\\rho g r}` };
  },

  formulas(p, task) {
    const law = `h=\\dfrac{2\\sigma\\cos\\theta}{\\rho g r}`;
    if (task) return [law];
    return [law, `h=\\dfrac{2\\cdot${yellow(n(p.s / 1000, 3))}}{1000\\cdot9{,}8\\cdot${blue(n(p.r / 1000, 4))}}=${blue(n(rise(p.s, p.r), 1))}\\,\\text{мм}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const base = view.h - 90;
    const cx = view.w / 2;
    const gw = Math.min(260, view.w * 0.7);
    slab(view, cx - gw / 2, base - 80, gw, 80, 'rgba(90,168,255,0.35)', 10);
    line(view, cx - gw / 2 + 4, base - 80, cx + gw / 2 - 4, base - 80, YELLOW, 1.5, [5, 4]);
    const tw = 6 + p.r * 14;
    const hh = Math.min(rise(p.s, p.r) * 1.1, base - 120);
    const x = cx - tw / 2;
    slab(view, x - 3, base - 80 - 190, 3, 190 + 70, 'rgba(255,255,255,0.45)', 0);
    slab(view, x + tw, base - 80 - 190, 3, 190 + 70, 'rgba(255,255,255,0.45)', 0);
    slab(view, x, base - 80 - hh, tw, hh + 70, 'rgba(90,168,255,0.65)', 0);
    arc(view, cx, base - 80 - hh, tw / 2, Math.PI, 0, '#cfe8ff', 2);
    line(view, cx + tw / 2 + 20, base - 80, cx + tw / 2 + 20, base - 80 - hh, YELLOW, 1.5);
    text(view, `h = ${ru(rise(p.s, p.r), 1)} мм`, cx + tw / 2 + 28, base - 80 - hh / 2, YELLOW, 'left');
    hint(view, 'Чем уже трубка, тем выше столбик воды');
    finish(view, task ? 'Подбери радиус трубки' : `При радиусе ${ru(p.r, 1)} мм вода поднимается на ${ru(rise(p.s, p.r), 1)} мм`);
  },

  judge(p, task) {
    const ok = Math.abs(p.r - task.target) < 0.06;
    return judged(ok, `Верно: радиус ${ru(task.target, 1)} мм.`, p.r > task.target ? 'Трубка слишком широкая: вода поднялась бы ниже.' : 'Трубка слишком узкая: вода поднялась бы выше.');
  },
};

// ——— Закон Стокса ———

const stokesV = (r: number, eta: number) => ((2 / 9) * (7800 - 1000) * G * (r * 1e-3) ** 2) / eta; // м/с

export const stokes: Scene = {
  alive: false,
  section: 'Вещества',
  nav: 'Закон Стокса',
  title: 'Шарик в вязкой жидкости',
  subtitle: 'В вязкой жидкости шарик быстро выходит на постоянную скорость, пропорциональную квадрату радиуса и обратно пропорциональную вязкости. По ней измеряют вязкость.',
  params: [
    { key: 'r', label: 'Радиус шарика', unit: 'мм', color: RED, min: 1, max: 5, step: 0.5, value: 2 },
    { key: 'eta', label: 'Вязкость η', unit: 'Па·с', color: BLUE, min: 0.1, max: 5, step: 0.1, value: 1 },
  ],
  legend: [[RED, 'стальной шарик'], [BLUE, 'жидкость']],

  makeTask() {
    const r = pick([2, 3, 4]);
    const eta = pick([0.5, 1, 2, 4]);
    return { text: `Стальной шарик радиусом ${r} мм тонет в жидкости с постоянной скоростью ${ru(stokesV(r, eta) * 1000, 1)} мм/с (плотность жидкости 1000 кг/м³). Найди вязкость жидкости.`, fixed: { r }, target: eta, hint: `\\eta=\\dfrac{2(\\rho-\\rho_0)gr^2}{9v}` };
  },

  formulas(p, task) {
    const law = `v=\\dfrac{2(\\rho-\\rho_0)\\,g\\,r^2}{9\\eta}`;
    if (task) return [law];
    return [law, `v=\\dfrac{2\\cdot6800\\cdot9{,}8\\cdot(${red(n(p.r / 1000, 4))})^2}{9\\cdot${blue(n(p.eta, 1))}}=${yellow(n(stokesV(p.r, p.eta) * 1000, 1))}\\,\\text{мм/с}`];
  },

  duration: () => 5,

  draw(view, p, t, task) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const cx = view.w / 2;
    const top = 52;
    const bottom = view.h - 80;
    const w = Math.min(180, view.w * 0.4);
    slab(view, cx - w / 2, top, w, bottom - top, `rgba(90,168,255,${0.18 + Math.min(0.45, p.eta * 0.09)})`, 10);
    const v = stokesV(p.r, p.eta) * 1000;
    const travel = (bottom - top - 40) * 0.9;
    const prog = t > 0 ? clamp((t / 5) * Math.min(1, v / 40 + 0.15), 0, 1) : 0;
    const R = 6 + p.r * 2.4;
    const y = top + 14 + R + prog * (travel - R * 2);
    dot(view, [cx, y], R, RED);
    for (let i = 0; i <= 5; i++) line(view, cx + w / 2 - 14, top + 20 + (i * (bottom - top - 40)) / 5, cx + w / 2 - 4, top + 20 + (i * (bottom - top - 40)) / 5, 'rgba(255,255,255,0.35)');
    text(view, `v = ${ru(v, 1)} мм/с`, Math.max(cx - w / 2 - 12, 84), view.h / 2, YELLOW, 'right');
    hint(view, 'Нажми «Запустить»: густая жидкость тормозит шарик сильнее');
    finish(view, task ? 'Подбери вязкость' : `Скорость ${ru(v, 1)} мм/с`);
  },

  judge(p, task) {
    const ok = Math.abs(p.eta - task.target) < 0.06;
    return judged(ok, `Верно: η = ${ru(task.target, 1)} Па·с.`, p.eta > task.target ? 'Жидкость слишком вязкая: шарик шёл бы медленнее.' : 'Жидкость слишком жидкая: шарик шёл бы быстрее.');
  },
};

// ——— Броуновское движение ———

const rms = (T: number, a: number, s = 10) => Math.sqrt(4 * ((7.3e-4 * T) / a) * s);

export const brownian: Scene = {
  alive: true,
  section: 'Вещества',
  nav: 'Броуновское движение',
  title: 'Дрожание крупной частицы',
  subtitle: 'Крупная частица в воде хаотично дрожит от ударов невидимых молекул. Чем теплее и чем мельче частица, тем дальше она уходит от начала.',
  params: [
    { key: 'T', label: 'Температура', unit: 'K', color: RED, min: 250, max: 400, step: 10, value: 300 },
    { key: 'a', label: 'Радиус частицы', unit: 'мкм', color: BLUE, min: 0.5, max: 3, step: 0.5, value: 1 },
  ],
  legend: [[BLUE, 'частица'], [YELLOW, 'след блуждания']],

  makeTask() {
    const a = pick([0.5, 1, 1.5, 2, 3]);
    return { text: `При температуре 300 K частица за 10 с смещается в среднем на ${ru(rms(300, a), 1)} мкм. Каков её радиус?`, fixed: { T: 300 }, target: a, hint: `\\langle r^2\\rangle=4Dt,\\;D=\\dfrac{kT}{6\\pi\\eta a}` };
  },

  formulas(p, task) {
    const law = `\\langle r^2\\rangle=4Dt,\\qquad D=\\dfrac{kT}{6\\pi\\eta a}`;
    if (task) return [law];
    return [law, `r_{10\\,\\text{с}}=${yellow(n(rms(p.T, p.a), 1))}\\,\\text{мкм}`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#132033', '#070b16', '#7cc4ff');
    const now = clock0(t, clock) % 30;
    const cx = view.w / 2;
    const cy = view.h / 2;
    const step = 6 * Math.sqrt((p.T / 300) / p.a) * Math.min(1, view.w / 500);
    const pts: P[] = [[cx, cy]];
    const N = Math.floor(now * 10);
    for (let i = 1; i <= N; i++) {
      const a = hash(i) * TAU;
      const q = pts[i - 1];
      pts.push([clamp(q[0] + Math.cos(a) * step, 30, view.w - 30), clamp(q[1] + Math.sin(a) * step, 50, view.h - 60)]);
    }
    for (let i = 0; i < 70; i++) {
      const sp = 0.6 + (p.T - 250) / 150;
      dot(view, [30 + hash(i) * (view.w - 60) + Math.sin(now * sp * 3 + i) * 8, 50 + hash(i + 300) * (view.h - 110) + Math.cos(now * sp * 3 + i * 1.3) * 8], 2, 'rgba(255,255,255,0.35)');
    }
    stroke(view, pts, 'rgba(255,224,102,0.7)', 1.2);
    const last = pts[pts.length - 1];
    dot(view, last, 6 + p.a * 3, BLUE, 0.9);
    hint(view, 'Белые точки — молекулы воды, которых не видно в микроскоп');
    finish(view, task ? 'Подбери радиус частицы' : `За 10 с в среднем уходит на ${ru(rms(p.T, p.a), 1)} мкм`);
  },

  judge(p, task) {
    const ok = Math.abs(p.a - task.target) < 0.01;
    return judged(ok, `Верно: радиус ${ru(task.target, 1)} мкм.`, p.a > task.target ? 'Частица слишком крупная: она ушла бы меньше.' : 'Частица слишком мелкая: она ушла бы дальше.');
  },
};

// ——— Энтропия ———

const binom = (nn: number, k: number): number => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (nn - k + i)) / i;
  return Math.round(r);
};

export const entropy: Scene = {
  alive: false,
  section: 'Вещества',
  nav: 'Энтропия',
  title: 'Почему газ не собирается в углу',
  subtitle: 'Равномерное распределение частиц можно получить огромным числом способов, а «все в одной половине» — единственным. Поэтому система сама приходит к беспорядку.',
  params: [
    { key: 'N', label: 'Частиц всего', unit: '', color: BLUE, min: 4, max: 20, step: 2, value: 10 },
    { key: 'k', label: 'Частиц в левой половине', unit: '', color: YELLOW, min: 0, max: 20, step: 1, value: 10 },
  ],
  legend: [[YELLOW, 'левая половина'], [BLUE, 'правая половина'], [GREEN, 'число способов']],

  makeTask() {
    const nn = pick([6, 8, 10, 12]);
    const j = pick([0, 1, 2, 3].filter((x) => x <= nn / 2));
    return { text: `Всего частиц в ящике: ${nn}. Подбери число частиц слева, чтобы число способов было равно ${binom(nn, j)}.`, fixed: { N: nn }, target: binom(nn, j), hint: `W=\\dfrac{N!}{k!\\,(N-k)!}` };
  },

  formulas(p, task) {
    const k = Math.min(p.k, p.N);
    const law = `W=\\dfrac{N!}{k!\\,(N-k)!},\\qquad S=k_B\\ln W`;
    if (task) return [law];
    return [law, `W=${green(n(binom(p.N, k), 0))},\\quad\\ln W=${yellow(n(Math.log(binom(p.N, k)), 2))}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const [pane, chart] = split(view, 0.5);
    const N = Math.round(p.N);
    const k = Math.min(Math.round(p.k), N);
    const bw = pane.w - 20;
    const bh = Math.min(pane.h - 60, 120);
    const x0 = pane.x + 10;
    const y0 = pane.y + 30;
    slab(view, x0, y0, bw / 2 - 2, bh, 'rgba(255,224,102,0.1)', 6);
    slab(view, x0 + bw / 2 + 2, y0, bw / 2 - 2, bh, 'rgba(124,196,255,0.1)', 6);
    for (let i = 0; i < N; i++) {
      const left = i < k;
      dot(view, [x0 + (left ? 0 : bw / 2 + 2) + 10 + hash(i + 5) * (bw / 2 - 24), y0 + 10 + hash(i + 55) * (bh - 20)], 4.5, left ? YELLOW : BLUE);
    }
    text(view, `слева ${k}, справа ${N - k}`, pane.x + pane.w / 2, y0 + bh + 22, '#c9d2e8');
    const W = (x: number) => binom(N, Math.round(clamp(x, 0, N)));
    const top = binom(N, Math.floor(N / 2));
    const at = plot(view, chart, [{ color: GREEN, value: (x) => W(Math.round(x)), width: 2.5 }], { xmax: N, ymin: 0, ymax: top * 1.1, x: 'частиц слева', y: 'способов' });
    mark(view, at(k, W(k)), YELLOW);
    hint(view, 'Больше всего способов у равномерного распределения');
    finish(view, task ? 'Подбери число частиц слева' : `Число способов ${binom(N, k)}`);
  },

  judge(p, task) {
    const N = Math.round(p.N);
    const k = Math.min(Math.round(p.k), N);
    const W = binom(N, k);
    return judged(W === task.target, `Верно: слева ${k}, число способов ${W}.`, `Число способов равно ${W}, а нужно ${task.target}.`);
  },
};

// ——— Стоячие волны в трубе ———

const V_SOUND = 340;
const pipeF = (L: number, k: number, closed: boolean) => (closed ? ((2 * k - 1) * V_SOUND) / (4 * L) : (k * V_SOUND) / (2 * L));

export const pipe: Scene = {
  alive: true,
  section: 'Волны и ток',
  nav: 'Звук в трубе',
  title: 'Стоячие волны в трубе',
  subtitle: 'В трубе звук отражается от концов и образует стоячую волну: узлы там, где воздух стоит, пучности — где он колеблется сильнее всего. Закрытый конец всегда узел.',
  params: [
    { key: 'L', label: 'Длина трубы', unit: 'м', color: BLUE, min: 0.2, max: 2, step: 0.05, value: 1 },
    { key: 'k', label: 'Номер гармоники', unit: '', color: YELLOW, min: 1, max: 6, step: 1, value: 1 },
    { key: 'c', label: 'Конец закрыт (1 — да)', unit: '', color: RED, min: 0, max: 1, step: 1, value: 0 },
  ],
  legend: [[YELLOW, 'колебания воздуха'], [RED, 'закрытый конец']],

  makeTask() {
    const L = pick([0.5, 0.85, 1]);
    const k = pick([1, 2, 3, 4]);
    return { text: `Труба длиной ${ru(L, 2)} м закрыта с одного конца и звучит на частоте ${ru(pipeF(L, k, true), 0)} Гц (скорость звука 340 м/с). Какой номер гармоники звучит?`, fixed: { L, c: 1 }, target: k, hint: `f_k=\\dfrac{(2k-1)v}{4L}` };
  },

  formulas(p, task) {
    const closed = p.c > 0.5;
    const law = closed ? `f_k=\\dfrac{(2k-1)\\,v}{4L}` : `f_k=\\dfrac{k\\,v}{2L}`;
    if (task) return [law];
    return [law, `f=${yellow(n(pipeF(p.L, p.k, closed), 0))}\\,\\text{Гц}`];
  },

  duration: () => 4,

  draw(view, p, t, task, clock = 0) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const closed = p.c > 0.5;
    const now = clock0(t, clock);
    const x0 = 36;
    const x1 = view.w - 36;
    const cy = view.h / 2 - 10;
    const hh = 52;
    slab(view, x0 - 6, cy - hh, x1 - x0 + 12, hh * 2, 'rgba(255,255,255,0.06)', 8);
    line(view, x0, cy - hh, x1, cy - hh, '#8d9ac8', 3);
    line(view, x0, cy + hh, x1, cy + hh, '#8d9ac8', 3);
    if (closed) slab(view, x1 - 2, cy - hh, 8, hh * 2, RED, 2);
    const kk = Math.round(p.k);
    const lambdaQ = closed ? 4 / (2 * kk - 1) : 2 / kk; // длина волны в долях L
    const kwave = TAU / lambdaQ;
    const amp = 40 * Math.sin(now * 6);
    const shape = (s: number) => (closed ? Math.cos(kwave * (1 - s)) * -1 + 0 : Math.cos(kwave * s));
    const pts: P[] = [];
    for (let i = 0; i <= 100; i++) {
      const s = i / 100;
      const sh = closed ? Math.sin(kwave * (1 - s) * 1) : Math.cos(kwave * s);
      pts.push([x0 + s * (x1 - x0), cy + sh * amp]);
    }
    shape;
    stroke(view, pts, YELLOW, 2.5);
    for (let i = 0; i < 30; i++) {
      const s = (i + 0.5) / 30;
      const sh = closed ? Math.sin(kwave * (1 - s)) : Math.cos(kwave * s);
      dot(view, [x0 + s * (x1 - x0) + sh * (amp / 40) * 5, cy - hh + 12 + hash(i) * (hh * 2 - 24)], 2.2, 'rgba(255,255,255,0.55)');
    }
    text(view, `f = ${ru(pipeF(p.L, p.k, closed), 0)} Гц`, view.w / 2, view.h - 62, YELLOW);
    hint(view, 'Нажми «Запустить» или просто смотри: узлы стоят на месте');
    finish(view, task ? 'Подбери номер гармоники' : `Гармоника ${kk}: частота ${ru(pipeF(p.L, p.k, closed), 0)} Гц`);
  },

  judge(p, task) {
    const ok = Math.round(p.k) === task.target;
    return judged(ok, `Верно: гармоника ${task.target}.`, 'Эта гармоника звучит на другой частоте.');
  },
};

// ——— Дифракция на щели ———

const sinc2 = (x: number) => (Math.abs(x) < 1e-6 ? 1 : (Math.sin(x) / x) ** 2);

export const slit: Scene = {
  alive: false,
  section: 'Волны и ток',
  nav: 'Дифракция на щели',
  title: 'Свет на узкой щели',
  subtitle: 'Узкая щель разводит свет в стороны: чем щель уже, тем шире картина на экране. Первый тёмный провал стоит под углом sin θ = λ/a.',
  params: [
    { key: 'a', label: 'Ширина щели', unit: 'мкм', color: RED, min: 1, max: 10, step: 0.5, value: 4 },
    { key: 'lam', label: 'Длина волны', unit: 'нм', color: GREEN, min: 400, max: 700, step: 10, value: 550 },
  ],
  legend: [[YELLOW, 'интенсивность на экране']],

  makeTask() {
    const a = pick([2, 2.5, 4, 5]);
    const th = (Math.asin(0.5 / a) * 180) / Math.PI;
    return { text: `Свет с длиной волны 500 нм проходит через щель. Первый тёмный провал виден под углом ${ru(th, 1)}°. Какова ширина щели?`, fixed: { lam: 500 }, target: a, hint: `a\\sin\\theta=\\lambda` };
  },

  formulas(p, task) {
    const law = `I(\\theta)=I_0\\left(\\dfrac{\\sin\\beta}{\\beta}\\right)^2,\\;\\beta=\\dfrac{\\pi a\\sin\\theta}{\\lambda}`;
    if (task) return [law];
    const s = p.lam / 1000 / p.a;
    return [law, `\\sin\\theta_1=\\dfrac{\\lambda}{a}=${yellow(n(s, 3))}\\;\\Rightarrow\\;\\theta_1=${yellow(n((Math.asin(Math.min(1, s)) * 180) / Math.PI, 1))}^\\circ`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e0e1c', '#05050c', '#ff9d6a');
    const [pane, chart] = split(view, 0.5);
    const wl = p.lam;
    const hue = 650 - ((wl - 400) / 300) * 280;
    const color = `hsl(${clamp(hue, 0, 270)}, 95%, 55%)`;
    const th = (x: number) => (x * Math.PI) / 180;
    const I = (deg: number) => sinc2((Math.PI * p.a * Math.sin(th(deg))) / (wl / 1000));
    const screenX = pane.x + pane.w - 40;
    const cy = pane.y + pane.h / 2;
    const slitX = pane.x + 30;
    slab(view, slitX - 4, pane.y + 20, 8, pane.h / 2 - 20 - 6, '#5b6b92', 2);
    slab(view, slitX - 4, cy + 6, 8, pane.h / 2 - 26, '#5b6b92', 2);
    line(view, pane.x + 4, cy, slitX - 4, cy, color, 3);
    const maxDeg = 40;
    for (let i = 0; i <= 120; i++) {
      const deg = -maxDeg + (i / 120) * 2 * maxDeg;
      const y = cy + (deg / maxDeg) * (pane.h / 2 - 24);
      const a = I(deg);
      view.ctx.globalAlpha = Math.min(1, a * 1.1) * 0.9;
      line(view, screenX - 10, y, screenX + 12, y, color, 4);
      view.ctx.globalAlpha = 1;
    }
    line(view, screenX, pane.y + 14, screenX, pane.y + pane.h - 14, 'rgba(255,255,255,0.3)', 1);
    const at = plot(view, chart, [{ color: YELLOW, value: (x) => I(x), width: 2.5 }], { xmin: -maxDeg, xmax: maxDeg, ymin: 0, ymax: 1.05, x: 'угол, °', y: 'интенсивность' });
    const s = wl / 1000 / p.a;
    if (s < 1) {
      const d1 = (Math.asin(s) * 180) / Math.PI;
      if (d1 < maxDeg) {
        mark(view, at(d1, 0), RED);
        mark(view, at(-d1, 0), RED);
      }
    }
    hint(view, 'Уже щель — шире и слабее картина');
    finish(view, task ? 'Подбери ширину щели' : `Первый минимум под углом ${ru(s < 1 ? (Math.asin(s) * 180) / Math.PI : 90, 1)}°`);
  },

  judge(p, task) {
    const ok = Math.abs(p.a - task.target) < 0.01;
    return judged(ok, `Верно: ${ru(task.target, 1)} мкм.`, p.a > task.target ? 'Щель шире нужной: провал был бы ближе к центру.' : 'Щель уже нужной: провал был бы дальше от центра.');
  },
};

// ——— Сферические зеркала ———

const imageV = (u: number, f: number) => (1 / f - 1 / u === 0 ? Infinity : 1 / (1 / f - 1 / u));

export const mirror: Scene = {
  alive: false,
  section: 'Волны и ток',
  nav: 'Зеркала',
  title: 'Изображение в сферическом зеркале',
  subtitle: 'Вогнутое зеркало собирает лучи в фокусе и может дать действительное изображение, а выпуклое всегда даёт уменьшенное мнимое.',
  params: [
    { key: 'u', label: 'Расстояние до предмета', unit: 'см', color: BLUE, min: 5, max: 60, step: 1, value: 25 },
    { key: 'f', label: 'Фокусное расстояние', unit: 'см', color: GREEN, min: 5, max: 30, step: 1, value: 10 },
    { key: 'cv', label: 'Выпуклое (1 — да)', unit: '', color: RED, min: 0, max: 1, step: 1, value: 0 },
  ],
  legend: [[BLUE, 'предмет'], [RED, 'изображение'], [YELLOW, 'лучи']],

  makeTask() {
    const u = pick([12, 15, 20, 30]);
    const v = imageV(u, 10);
    return { text: `Вогнутое зеркало с фокусным расстоянием 10 см даёт изображение на расстоянии ${ru(v, 0)} см. На каком расстоянии стоит предмет?`, fixed: { f: 10, cv: 0 }, target: u, hint: `\\dfrac1u+\\dfrac1v=\\dfrac1f` };
  },

  formulas(p, task) {
    const law = `\\dfrac1u+\\dfrac1v=\\dfrac1f,\\qquad\\Gamma=\\dfrac{v}{u}`;
    if (task) return [law];
    const f = p.cv > 0.5 ? -p.f : p.f;
    const v = imageV(p.u, f);
    return [law, `v=${red(Number.isFinite(v) ? n(v, 1) : '\\infty')}\\,\\text{см},\\quad\\Gamma=${yellow(Number.isFinite(v) ? n(Math.abs(v / p.u), 2) : '\\infty')}`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#14182e', '#080a14', '#a99cff');
    const convex = p.cv > 0.5;
    const f = convex ? -p.f : p.f;
    const v = imageV(p.u, f);
    const k = Math.min((view.w - 120) / 100, 6);
    const mx = view.w - 60;
    const ay = view.h / 2 + 10;
    line(view, 20, ay, view.w - 20, ay, 'rgba(255,255,255,0.3)', 1, [5, 4]);
    // зеркало: дуга
    const R = Math.abs(2 * p.f) * k;
    arc(view, mx + (convex ? -R : R), ay, R, convex ? -0.7 : Math.PI - 0.7, convex ? 0.7 : Math.PI + 0.7, '#c9d2e8', 4);
    const fx = mx - f * k;
    dot(view, [fx, ay], 3, GREEN);
    text(view, 'F', fx, ay + 16, GREEN);
    const ox = mx - p.u * k;
    const oh = 26;
    vector(view, [ox, ay], [ox, ay - oh], BLUE, '');
    line(view, ox, ay - oh, mx, ay - oh, YELLOW, 1.5);
    line(view, ox, ay - oh, mx, ay, YELLOW, 1.5);
    if (Number.isFinite(v)) {
      const vx = mx - v * k;
      const topPt: P = [vx, ay + (v / p.u) * oh];
      const real = v > 0;
      line(view, mx, ay - oh, topPt[0], topPt[1], YELLOW, 1.5, real ? [] : [5, 4]);
      line(view, mx, ay, topPt[0], topPt[1], YELLOW, 1.5, real ? [] : [5, 4]);
      vector(view, [vx, ay], topPt, RED, '');
    }
    text(view, `u = ${ru(p.u, 0)} см, v = ${Number.isFinite(v) ? ru(v, 1) : '∞'} см`, view.w / 2, 46, '#c9d2e8');
    hint(view, 'Если v меньше нуля, изображение мнимое и стоит за зеркалом');
    finish(view, task ? 'Подбери расстояние до предмета' : !Number.isFinite(v) ? 'Предмет в фокусе: лучи идут параллельно' : v > 0 ? 'Изображение действительное и перевёрнутое' : 'Изображение мнимое и прямое');
  },

  judge(p, task) {
    const ok = Math.abs(p.u - task.target) < 0.6;
    return judged(ok, `Верно: u = ${ru(task.target, 0)} см.`, p.u > task.target ? 'Предмет далеко: изображение ближе и меньше.' : 'Предмет близко: изображение дальше и больше.');
  },
};

// ——— Призма ———

const NP = 1.52;
const deviation = (A: number, i: number) => {
  const a = (A * Math.PI) / 180;
  const s = Math.sin((i * Math.PI) / 180) / NP;
  const r = Math.asin(s);
  const s2 = NP * Math.sin(a - r);
  if (Math.abs(s2) > 1) return NaN;
  return (Math.asin(s2) * 180) / Math.PI + i - A;
};
const minDev = (A: number) => 2 * (Math.asin(NP * Math.sin((A * Math.PI) / 360)) * 180) / Math.PI - A;

export const prism: Scene = {
  alive: false,
  section: 'Волны и ток',
  nav: 'Призма',
  title: 'Призма и дисперсия',
  subtitle: 'Стекло преломляет синий свет сильнее красного, поэтому белый луч в призме расходится веером цветов. Наименьшее отклонение луч получает при симметричном ходе.',
  params: [
    { key: 'A', label: 'Угол призмы', unit: '°', color: BLUE, min: 30, max: 70, step: 5, value: 60 },
    { key: 'i', label: 'Угол падения', unit: '°', color: YELLOW, min: 20, max: 80, step: 1, value: 45 },
  ],
  legend: [[YELLOW, 'белый луч'], [RED, 'красный'], [PURPLE_, 'фиолетовый']],

  makeTask() {
    const A = pick([50, 60]);
    return { text: `Угол призмы ${A}°, показатель преломления стекла 1,52. Подбери угол падения, при котором луч отклоняется на наименьший угол.`, fixed: { A }, target: (minDev(A) + A) / 2, hint: `i=\\dfrac{\\delta_{\\min}+A}{2}` };
  },

  formulas(p, task) {
    const law = `\\delta=i+e-A,\\qquad n=\\dfrac{\\sin\\frac{A+\\delta_{\\min}}{2}}{\\sin\\frac{A}{2}}`;
    if (task) return [law];
    const d = deviation(p.A, p.i);
    return [law, `\\delta=${Number.isNaN(d) ? '\\text{луч не выходит}' : yellow(n(d, 1)) + '^\\circ'},\\quad\\delta_{\\min}=${blue(n(minDev(p.A), 1))}^\\circ`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0e0e1c', '#05050c', '#ff9d6a');
    const A = (p.A * Math.PI) / 180;
    const S = Math.min(view.w * 0.18, view.h * 0.3);
    const cx = view.w * 0.5;
    const by = view.h * 0.68;
    const apex: P = [cx, by - S * Math.cos(A / 2) * 1.9];
    const bl: P = [cx - S * Math.sin(A / 2) * 1.9, by];
    const br: P = [cx + S * Math.sin(A / 2) * 1.9, by];
    poly(view, [apex, bl, br], 'rgba(150,200,255,0.2)');
    stroke(view, [apex, bl, br, apex], '#9fc4ff', 2);
    // точка входа на левой грани
    const entry: P = [apex[0] * 0.5 + bl[0] * 0.5, apex[1] * 0.5 + bl[1] * 0.5];
    const faceAng = Math.atan2(bl[1] - apex[1], bl[0] - apex[0]); // направление грани
    const normalIn = faceAng - Math.PI / 2; // наружу влево-вверх
    const rayIn = normalIn + Math.PI; // внутрь
    const ii = (p.i * Math.PI) / 180;
    const dirIn = rayIn - ii; // падающий луч приходит с угла i к нормали
    const start: P = [entry[0] - Math.cos(dirIn) * 150, entry[1] - Math.sin(dirIn) * 150];
    line(view, start[0], start[1], entry[0], entry[1], YELLOW, 3);
    const shown = Number.isFinite(deviation(p.A, p.i));
    if (shown) {
      for (const [nn, color] of [[1.51, '#ff5555'], [1.52, '#ffe066'], [1.53, '#6cff9a'], [1.54, '#6ca8ff'], [1.55, '#b27cff']] as [number, string][]) {
        const r = Math.asin(Math.sin(ii) / nn);
        const inner = rayIn - r; // внутри луч отклонён к основанию
        // найти пересечение с правой гранью
        const dx = Math.cos(inner);
        const dy = Math.sin(inner);
        const ex = br[0] - apex[0];
        const ey = br[1] - apex[1];
        const det = dx * -ey - dy * -ex;
        if (Math.abs(det) < 1e-6) continue;
        const tt = ((apex[0] - entry[0]) * -ey - (apex[1] - entry[1]) * -ex) / det;
        const out: P = [entry[0] + dx * tt, entry[1] + dy * tt];
        line(view, entry[0], entry[1], out[0], out[1], color, 1.2);
        const faceR = Math.atan2(br[1] - apex[1], br[0] - apex[0]);
        const normalOut = faceR + Math.PI / 2 * -1; // наружу вправо-вверх
        const phi = inner - normalOut + 0 * 1; // угол к нормали
        const sinE = nn * Math.sin(phi * -1 * -1);
        if (Math.abs(sinE) <= 1) {
          const e = Math.asin(sinE);
          const outDir = normalOut + e;
          line(view, out[0], out[1], out[0] + Math.cos(outDir) * 170, out[1] + Math.sin(outDir) * 170, color, 2);
        }
      }
    } else text(view, 'луч не выходит из призмы', cx, 46, RED);
    hint(view, 'Белый свет раскладывается в веер цветов');
    finish(view, task ? 'Подбери угол падения' : `Наименьшее отклонение ${ru(minDev(p.A), 1)}°`);
  },

  judge(p, task) {
    const ok = Math.abs(p.i - task.target) < 1.01;
    return judged(ok, `Верно: около ${ru(task.target, 1)}°.`, p.i > task.target ? 'Угол велик: отклонение больше наименьшего.' : 'Угол мал: отклонение больше наименьшего.');
  },
};

// ——— RGB и CMY ———

const COLORS: [string, [number, number, number]][] = [['жёлтый', [255, 255, 0]], ['голубой', [0, 255, 255]], ['пурпурный', [255, 0, 255]], ['оранжевый', [255, 135, 0]], ['салатовый', [135, 255, 0]]];

export const rgb: Scene = {
  alive: false,
  section: 'Волны и ток',
  nav: 'Смешение цветов',
  title: 'Свет RGB и краски CMY',
  subtitle: 'Экран складывает красный, зелёный и синий свет и в сумме даёт белый. Краски, наоборот, вычитают свет и в сумме дают тёмный цвет.',
  params: [
    { key: 'R', label: 'Красный', unit: '', color: RED, min: 0, max: 255, step: 15, value: 255 },
    { key: 'G', label: 'Зелёный', unit: '', color: GREEN, min: 0, max: 255, step: 15, value: 255 },
    { key: 'B', label: 'Синий', unit: '', color: BLUE, min: 0, max: 255, step: 15, value: 0 },
  ],
  legend: [[RED, 'красный'], [GREEN, 'зелёный'], [BLUE, 'синий']],

  makeTask() {
    const c = pick(COLORS);
    return { text: `Составь на экране ${c[0]} цвет из красного, зелёного и синего света.`, fixed: {}, target: COLORS.indexOf(c), hint: `\\text{цвет}=(R,G,B)` };
  },

  formulas(p, task) {
    const law = `\\text{цвет}=(R,\\,G,\\,B)`;
    if (task) return [law];
    return [law, `(${red(n(p.R, 0))},\\;${green(n(p.G, 0))},\\;${blue(n(p.B, 0))})`];
  },

  duration: () => 1,

  draw(view, p, _t, task) {
    stage(view, '#0a0a12', '#04040a', '#ffffff');
    const cx = view.w / 2;
    const cy = view.h / 2 + 6;
    const r = Math.min(view.w * 0.22, view.h * 0.26);
    const ctx = view.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [dx, dy, col] of [[0, -0.55, [p.R, 0, 0]], [-0.5, 0.35, [0, p.G, 0]], [0.5, 0.35, [0, 0, p.B]]] as [number, number, number[]][]) {
      ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      ctx.beginPath();
      ctx.arc(cx + dx * r, cy + dy * r, r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    if (task) {
      const target = COLORS[task.target][1];
      slab(view, 14, view.h - 100, 50, 36, `rgb(${target[0]},${target[1]},${target[2]})`, 6);
      text(view, 'нужный цвет', 72, view.h - 78, '#c9d2e8', 'left');
    }
    slab(view, view.w - 64, view.h - 100, 50, 36, `rgb(${p.R},${p.G},${p.B})`, 6);
    text(view, 'сейчас', view.w - 72, view.h - 78, '#c9d2e8', 'right');
    hint(view, 'Три пересекающихся луча: в центре все цвета складываются');
    finish(view, task ? 'Составь цвет под условие' : `Получился цвет (${ru(p.R, 0)}, ${ru(p.G, 0)}, ${ru(p.B, 0)})`);
  },

  judge(p, task) {
    const t = COLORS[task.target][1];
    const d = Math.abs(p.R - t[0]) + Math.abs(p.G - t[1]) + Math.abs(p.B - t[2]);
    return judged(d <= 30, 'Верно: цвет совпал.', 'Цвет ещё отличается: поправь значения.');
  },
};

export const pack5Scenes: Scene[] = [pulley, friction, tilt, hydraulic, capillary, stokes, brownian, entropy, pipe, slit, mirror, prism, rgb];
void GREEN;
void blue;
void green;
