// Новые темы из школьных программ: пружина, наклонная плоскость, парниковый эффект, эпидемия,
// осмос, пищевая пирамида, закон больших чисел, перелёт Гомана, диаграмма Герцшпрунга — Рассела и энергия активации.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, red, ring, vector, yellow, type P } from './common.ts';
import { ball, glow, tint } from './chem-art.ts';
import { fill, gradient, smooth, stroke } from './land-art.ts';
import { TAU, clamp, finish, hint, judged, mark, plot, split, stage } from './kit.ts';
import { panel } from './themes.ts';
import { noise } from './sky.ts';
import { eagle, fox, grass, rabbit } from './animals.ts';
import { pack2Scenes } from './pack2.ts';
import { pack3Scenes } from './pack3.ts';
import { pack4Scenes } from './pack4.ts';
import { pack5Scenes } from './pack5.ts';
import { pack6Scenes } from './pack6.ts';
import { pack7Scenes } from './pack7.ts';
import { pack8Scenes } from './pack8.ts';
import { pack9Scenes } from './pack9.ts';
import { pack10Scenes } from './pack10.ts';
import { pack11Scenes } from './pack11.ts';

const G = 9.81;
const rect = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** Число в научной записи для формул и подписей: 3,6·10⁻¹¹. */
const sci = (x: number) => {
  if (x >= 0.01 && x < 1000) return ru(x, x < 1 ? 3 : 1);
  const e = Math.floor(Math.log10(x));
  const sup = String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
  return `${ru(x / 10 ** e, 1)}·10${sup}`;
};

// ——— Закон Гука ———

export const period = (k: number, m: number) => TAU * Math.sqrt(m / k);

export const hooke: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Закон Гука',
  title: 'Пружина и груз',
  subtitle: 'Сила упругости пропорциональна растяжению: F = kx. Жёсткая пружина раскачивает груз быстро, мягкая и тяжёлая — медленно.',
  params: [
    { key: 'k', label: 'Жёсткость пружины k', unit: 'Н/м', color: BLUE, min: 20, max: 200, step: 10, value: 80 },
    { key: 'm', label: 'Масса груза m', unit: 'кг', color: RED, min: 0.2, max: 2, step: 0.1, value: 0.5 },
  ],
  legend: [[BLUE, 'пружина'], [RED, 'груз'], [YELLOW, 'смещение груза со временем']],

  makeTask() {
    for (;;) {
      const m = pick([0.2, 0.4, 0.5, 0.8, 1, 1.5]);
      const k = pick([40, 60, 80, 100, 120, 160]);
      const T = +period(k, m).toFixed(2);
      // по округлённому периоду жёсткость должна определяться однозначно
      if (Math.abs((4 * Math.PI ** 2 * m) / (T * T) - k) > 3) continue;
      return {
        text: `Груз ${ru(m)} кг должен делать одно полное колебание за ${ru(T, 2)} с. Подбери жёсткость пружины.`,
        fixed: { m },
        target: k,
        hint: `T=2\\pi\\sqrt{\\dfrac{m}{k}}\\;\\Rightarrow\\;k=\\dfrac{4\\pi^2m}{T^2}`,
      };
    }
  },

  formulas(p, task) {
    const law = `F=-kx,\\qquad T=2\\pi\\sqrt{\\dfrac{m}{k}}`;
    if (task) return [law];
    return [law, `T=2\\pi\\sqrt{\\dfrac{${red(n(p.m))}}{${blue(n(p.k, 0))}}}=${yellow(n(period(p.k, p.m), 2))}\\,\\text{с}`, `x_0=\\dfrac{mg}{k}=${n(((p.m * G) / p.k) * 100, 1)}\\,\\text{см}`];
  },

  duration: (p) => clamp(period(p.k, p.m) * 3, 3, 10),

  draw(view, p, t, task) {
    const [pane, chart] = split(view, 0.4);
    stage(view, '#10203a', '#070b16', '#7cc4ff');
    const T = period(p.k, p.m);
    const omega = TAU / T;
    const x0 = (p.m * G) / p.k;
    const stretch = clamp(x0 * 260, 14, 110);
    const swing = t > 0 ? Math.min(28, stretch * 0.6) * Math.cos(omega * t) : 0;
    const cx = pane.x + pane.w / 2;
    const top = pane.y + 14;
    const natural = Math.min(70, pane.h * 0.22);
    const size = 24 + p.m * 14;
    const bottom = top + natural + stretch + swing;
    // потолок, пружина, груз
    fill(view, rect(cx - 46, top - 8, 92, 8), '#8794b2');
    const coils = 14;
    const spring: P[] = [[cx, top]];
    for (let i = 0; i <= coils; i++) spring.push([cx + (i % 2 ? 15 : -15) * (i === 0 || i === coils ? 0 : 1), top + 8 + ((bottom - top - 16) * i) / coils]);
    spring.push([cx, bottom]);
    stroke(view, spring, 'rgba(124,196,255,0.28)', 7);
    stroke(view, spring, BLUE, 2.5);
    fill(view, rect(cx - size / 2, bottom, size, size), gradient(view, 0, bottom, 0, bottom + size, [[0, '#ff9a8a'], [1, '#b8362e']]));
    text(view, `${ru(p.m)} кг`, cx, bottom + size / 2 + 4, '#fff');
    // линейка с отметкой равновесия
    const ruler = cx + size / 2 + 30;
    line(view, ruler, top + natural, ruler, top + natural + 120, 'rgba(255,255,255,0.25)');
    for (let i = 0; i <= 6; i++) line(view, ruler - 5, top + natural + i * 20, ruler, top + natural + i * 20, 'rgba(255,255,255,0.35)');
    line(view, ruler - 40, top + natural + stretch, ruler + 4, top + natural + stretch, YELLOW, 1.5, [4, 4]);
    if (pane.w > 150) text(view, 'равновесие', ruler + 8, top + natural + stretch - 5, YELLOW, 'left');
    if (!task && pane.w > 150) text(view, `растяжение ${ru(x0 * 100)} см`, pane.x + pane.w - 4, top + natural + stretch + 12, '#c9d2e8', 'right');
    // смещение груза со временем: по нему можно измерить период
    const dur = this.duration(p, task);
    const at = plot(view, chart, [{ color: YELLOW, value: (x) => Math.cos(omega * x) }], { xmax: dur, ymin: -1.3, ymax: 1.3, x: 'время, с', y: 'смещение', till: t > 0 ? t : dur });
    for (let k = 1; k * T <= dur + 1e-9; k++) {
      line(view, ...at(k * T, -1.3), ...at(k * T, 1.3), 'rgba(255,255,255,0.22)', 1, [3, 4]);
      text(view, `${k}T`, at(k * T, -1.3)[0], at(k * T, -1.3)[1] - 4, 'rgba(255,255,255,0.55)');
    }
    if (t > 0) mark(view, at(Math.min(t, dur), Math.cos(omega * Math.min(t, dur))), YELLOW);
    hint(view, 'Нажми «Запустить»: груз оттянут и отпущен');
    finish(view, t > 0 ? 'Чем жёстче пружина, тем чаще колебания' : task ? 'Запусти и измерь период по графику' : `Период колебаний ${ru(T, 2)} с`);
  },

  judge(p, task) {
    const ok = Math.abs(p.k - task.target) < 1;
    return judged(ok, `Верно: k = ${ru(task.target, 0)} Н/м.`, period(p.k, p.m) > period(task.target, p.m) ? 'Колебания получились медленнее нужных: пружина слишком мягкая.' : 'Колебания получились быстрее нужных: пружина слишком жёсткая.');
  },
};

// ——— Наклонная плоскость ———

export const incline: Scene = {
  alive: false,
  section: 'Механика',
  nav: 'Наклонная плоскость',
  title: 'Когда брусок поедет',
  subtitle: 'Вдоль склона тянет mg·sin α, а трение держит силой μ·mg·cos α. Брусок скользит, когда tg α больше μ.',
  params: [
    { key: 'angle', label: 'Угол склона', unit: '°', color: BLUE, min: 0, max: 60, step: 1, value: 25 },
    { key: 'mu', label: 'Трение μ', unit: '', color: YELLOW, min: 0, max: 1, step: 0.05, value: 0.3 },
  ],
  legend: [[RED, 'сила тяжести'], [GREEN, 'реакция опоры'], [YELLOW, 'трение'], [BLUE, 'составляющая вдоль склона']],

  makeTask() {
    const mu = pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]);
    return {
      text: `Коэффициент трения бруска о доску ${ru(mu, 2)}. Найди наименьший угол, при котором брусок поедет вниз.`,
      fixed: { mu },
      target: (Math.atan(mu) * 180) / Math.PI,
      hint: `\\tan\\alpha=\\mu`,
    };
  },

  formulas(p, task) {
    const law = `\\tan\\alpha_{\\text{крит}}=\\mu`;
    if (task) return [law];
    const a = (p.angle * Math.PI) / 180;
    const acc = Math.tan(a) > p.mu ? G * (Math.sin(a) - p.mu * Math.cos(a)) : 0;
    return [law, acc > 0 ? `a=g(\\sin\\alpha-\\mu\\cos\\alpha)=${green(n(acc, 2))}\\,\\text{м/с}^2` : `\\mu\\cos\\alpha\\ge\\sin\\alpha\\;\\Rightarrow\\;a=0`];
  },

  duration: (p) => {
    const a = (p.angle * Math.PI) / 180;
    const acc = G * (Math.sin(a) - p.mu * Math.cos(a));
    return acc > 0.05 ? clamp(Math.sqrt((2 * 4) / acc), 1.5, 5) : 2;
  },

  draw(view, p, t, task) {
    const { w, h } = view;
    stage(view, '#1a1626', '#0a0810', '#c9a7ff');
    const a = (p.angle * Math.PI) / 180;
    const slides = Math.tan(a) > p.mu + 1e-9;
    const acc = slides ? G * (Math.sin(a) - p.mu * Math.cos(a)) : 0;
    const ca = Math.max(0.35, Math.cos(a));
    const sa = Math.max(0.35, Math.sin(a));
    const len = Math.min((w * 0.7) / ca, (h * 0.5) / sa, 420);
    const O: P = [w * 0.14, h * 0.76];
    const top: P = [O[0] + len * Math.cos(a), O[1] - len * Math.sin(a)];
    fill(view, [O, top, [top[0], O[1]]], gradient(view, 0, top[1], 0, O[1], [[0, '#8a6a46'], [1, '#4d3a24']]));
    stroke(view, [O, top], '#e0c49a', 3);
    line(view, O[0] - 20, O[1], top[0] + 20, O[1], 'rgba(255,255,255,0.3)');
    // дуга угла
        view.ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    view.ctx.lineWidth = 1.5;
    view.ctx.beginPath();
    view.ctx.arc(O[0], O[1], 36, -a, 0);
    view.ctx.stroke();
    text(view, `${ru(p.angle, 0)}°`, O[0] + 56, O[1] - 6, '#fff');
    // брусок едет от верха к низу склона
    const run = Math.min(0.78, 0.5 * acc * t * t * (len / 4) / len);
    const d: P = [(O[0] - top[0]) / len, (O[1] - top[1]) / len];
    const nrm: P = [-Math.sin(a), -Math.cos(a)];
    const along = len * (0.12 + run);
    const half = 19;
    const c: P = [top[0] + d[0] * along + nrm[0] * half, top[1] + d[1] * along + nrm[1] * half];
    const corner = (i: number, j: number): P => [c[0] + d[0] * half * i + nrm[0] * half * j, c[1] + d[1] * half * i + nrm[1] * half * j];
    fill(view, [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], gradient(view, c[0] - half, c[1] - half, c[0] + half, c[1] + half, [[0, '#ffd0c8'], [1, '#c4453b']]));
    // силы: тяжесть вниз, реакция по нормали, трение вверх по склону, составляющая вдоль склона
    const scale = 70;
    vector(view, c, [c[0], c[1] + scale], RED, 'mg');
    vector(view, c, [c[0] + nrm[0] * scale * Math.cos(a), c[1] + nrm[1] * scale * Math.cos(a)], GREEN, 'N');
    const hold = Math.min(p.mu * Math.cos(a), Math.sin(a) + 1e-9) * scale;
    if (p.mu > 0 && hold > 6) vector(view, [c[0] - nrm[0] * 0, c[1]], [c[0] - d[0] * hold, c[1] - d[1] * hold], YELLOW, 'Fтр');
    if (Math.sin(a) * scale > 6) {
      const tip: P = [c[0] + 8 + d[0] * Math.sin(a) * scale, c[1] + 8 + d[1] * Math.sin(a) * scale];
      vector(view, [c[0] + 8, c[1] + 8], tip, BLUE, '');
      text(view, 'mg sin α', clamp(tip[0] + 6, 36, w - 36), tip[1] + 14, BLUE);
    }
    hint(view, 'Меняй угол и трение: когда tg α станет больше μ, брусок поедет');
    finish(view, slides ? (task ? 'Брусок скользит: угол больше критического' : `Брусок скользит с ускорением ${ru(acc, 2)} м/с²`) : 'Брусок стоит: трение удерживает его');
  },

  judge(p, task) {
    const ok = Math.abs(p.angle - task.target) <= 1.01;
    return judged(ok, `Верно: tg α = μ, α ≈ ${ru(task.target, 1)}°.`, p.angle < task.target ? 'При таком угле брусок ещё стоит: можно круче.' : 'Брусок уже скользит: это больше наименьшего угла.');
  },
};

// ——— Парниковый эффект ———

const SOLAR = 1361;
const SIGMA = 5.670374e-8;
export const surface = (eps: number, albedo: number) => Math.pow((SOLAR * (1 - albedo)) / (4 * SIGMA * (1 - eps / 2)), 0.25);

export const greenhouse: Scene = {
  alive: true,
  section: 'Земля',
  nav: 'Парниковый эффект',
  title: 'Почему Земля не замёрзла',
  subtitle: 'Атмосфера пропускает солнечный свет, но часть теплового излучения Земли возвращает назад. Без неё было бы около −18 °C.',
  params: [
    { key: 'eps', label: 'Доля тепла, которую задерживает воздух', unit: '', color: RED, min: 0, max: 1, step: 0.02, value: 0.78 },
    { key: 'alb', label: 'Отражает облаками и льдом', unit: '', color: BLUE, min: 0.1, max: 0.6, step: 0.05, value: 0.3 },
  ],
  legend: [[YELLOW, 'солнечный свет'], [RED, 'тепло Земли (инфракрасное)'], [PURPLE, 'тепло, вернувшееся от воздуха']],

  makeTask() {
    const eps = pick([0.5, 0.6, 0.7, 0.8, 0.9]);
    const T = surface(eps, 0.3) - 273.15;
    return {
      text: `Земля отражает 30% света. Подбери долю тепла, которую должен задерживать воздух, чтобы средняя температура была ${ru(T, 0)} °C.`,
      fixed: { alb: 0.3 },
      target: eps,
      hint: `T=\\sqrt[4]{\\dfrac{S(1-A)}{4\\sigma(1-\\varepsilon/2)}}`,
    };
  },

  formulas(p, task) {
    const law = `\\sigma T^4(1-\\tfrac{\\varepsilon}{2})=\\dfrac{S(1-A)}{4}`;
    if (task) return [law];
    const T = surface(p.eps, p.alb);
    return [law, `T=${red(n(T, 0))}\\,\\text{К}=${red(n(T - 273.15, 0))}\\,°\\text{C}`, `\\text{без атмосферы: }${blue(n(surface(0, p.alb) - 273.15, 0))}\\,°\\text{C}`];
  },

  duration: () => 6,

  draw(view, p, _t, task, clock = 0) {
    const [scene, chart] = split(view, 0.62);
    stage(view, '#0e1b33', '#05080f', '#ffd97a');
    const { x, y, w: sw, h: sh } = scene;
    const groundY = y + sh * 0.86;
    const skyBand = [y + sh * 0.3, y + sh * 0.5];
    // небо, воздух-«одеяло», земля
    fill(view, rect(x, y, sw, groundY - y), gradient(view, 0, y, 0, groundY, [[0, '#0b1530'], [1, '#27508a']]));
    fill(view, rect(x, skyBand[0], sw, skyBand[1] - skyBand[0]), `rgba(160,190,255,${0.08 + p.eps * 0.22})`);
    text(view, 'воздух', x + sw * 0.5, skyBand[0] + 14, 'rgba(200,215,255,0.7)');
    fill(view, rect(x, groundY, sw, y + sh - groundY), gradient(view, 0, groundY, 0, y + sh, [[0, '#2f6b3d'], [1, '#17331f']]));
    glow(view, [x + 34, y + 30], 46, '#ffd97a', 0.6);
    dot(view, [x + 34, y + 30], 14, '#ffe9a8');
    const flow = (clock * 0.45) % 1;
    const lanes = Math.max(3, Math.floor(sw / 90));
    for (let i = 0; i < lanes; i++) {
      const px = x + sw * (0.2 + (i + 0.5) * (0.7 / lanes));
      // свет сверху вниз; доля альбедо отражается обратно
      const k = (flow + i / lanes) % 1;
      const down: P = [px - 40 + 80 * k * 0.2, y + 40 + (groundY - y - 40) * k];
      dot(view, down, 4, YELLOW);
      if (k > 0.85) dot(view, [px + (k - 0.85) * 120, groundY - (k - 0.85) * 220 * p.alb], 3, tint(YELLOW, 0.6));
      // тепло Земли вверх: часть уходит в космос, часть застревает в воздухе и возвращается
      const up = (flow * 0.9 + i / lanes) % 1;
      const uy = groundY - (groundY - y - 10) * up;
      const trapped = (i + 0.5) / lanes < p.eps;
      if (!trapped || uy > skyBand[1]) dot(view, [px + 8, uy], 4, RED);
      if (trapped) {
        const back = (flow + i / lanes) % 1;
        dot(view, [px + 8, skyBand[1] + (groundY - skyBand[1]) * back], 3.4, PURPLE);
      }
    }
    // термометр
    const T = surface(p.eps, p.alb) - 273.15;
    const tx = x + sw - 26;
    fill(view, rect(tx - 5, y + 50, 10, sh * 0.5), 'rgba(255,255,255,0.14)');
    const level = clamp((T + 40) / 80, 0.02, 1);
    fill(view, rect(tx - 5, y + 50 + sh * 0.5 * (1 - level), 10, sh * 0.5 * level), gradient(view, 0, y + 50, 0, y + 50 + sh * 0.5, [[0, '#ff6a5a'], [1, '#ff3b30']]));
    ball(view, [tx, y + 54 + sh * 0.5], 9, '#ff3b30');
    text(view, `${ru(T, 0)} °C`, tx, y + 42, '#fff');
    // температура от доли задержанного тепла
    const at = plot(view, chart, [{ color: RED, value: (e) => surface(e, p.alb) - 273.15 + 40 }], { xmax: 1, ymax: 110, x: 'доля задержанного тепла', y: 'температура, °C (шкала +40)' });
    mark(view, at(p.eps, T + 40), RED);
    line(view, ...at(0, 55), ...at(1, 55), 'rgba(124,196,255,0.5)', 1, [4, 4]);
    text(view, '15 °C', chart.x + chart.w - 14, at(0, 55)[1] - 4, '#7cc4ff', 'right');
    hint(view, 'Больше задержка — теплее поверхность');
    finish(view, task ? `Сейчас ${ru(T, 0)} °C` : `Средняя температура ${ru(T, 0)} °C (${ru(T + 273.15, 0)} К)`);
  },

  judge(p, task) {
    const ok = Math.abs(p.eps - task.target) < 0.011;
    return judged(ok, `Верно: воздух должен задерживать долю ${ru(task.target, 2)}.`, p.eps > task.target ? 'Получилось теплее нужного: задержка велика.' : 'Получилось холоднее нужного: воздух задерживает мало.');
  },
};

// ——— Эпидемия ———

const GAMMA = 1 / 7;
/** Модель SIR: доли [восприимчивые, больные, выздоровевшие] по половинкам суток. */
export function epidemic(r0: number, vaccinated: number, days = 160): [number, number, number][] {
  const beta = r0 * GAMMA;
  let s = 1 - vaccinated - 0.001;
  let i = 0.001;
  let r = 0;
  const out: [number, number, number][] = [];
  const dt = 0.05;
  for (let step = 0; step <= days / dt + 1e-9; step++) {
    if (step % 10 === 0) out.push([s, i, r]);
    const infect = beta * s * i * dt;
    const heal = GAMMA * i * dt;
    s -= infect;
    i += infect - heal;
    r += heal;
  }
  return out;
}
const peak = (r0: number, v: number) => Math.max(...epidemic(r0, v).map((q) => q[1]));

export const sir: Scene = {
  alive: false,
  section: 'Биология',
  nav: 'Эпидемия',
  title: 'Как вспышка начинается и гаснет',
  subtitle: 'Больной заражает R₀ человек, пока все вокруг восприимчивы. Привитые не заражаются, и когда их достаточно, цепочка обрывается.',
  params: [
    { key: 'r0', label: 'Сколько человек заражает один больной (R₀)', unit: '', color: RED, min: 0.5, max: 5, step: 0.5, value: 3 },
    { key: 'v', label: 'Привито', unit: '%', color: BLUE, min: 0, max: 90, step: 5, value: 0 },
  ],
  legend: [['#dfe6f4', 'восприимчивые'], [RED, 'больные'], [GREEN, 'переболели'], [BLUE, 'привитые']],

  makeTask() {
    const r0 = pick([2, 2.5, 3, 4, 5]);
    return {
      text: `Заразность болезни R₀ = ${ru(r0)}. Сколько процентов населения надо привить, чтобы вспышка не разрослась? Выбери наименьшее подходящее значение.`,
      fixed: { r0 },
      target: (1 - 1 / r0) * 100,
      hint: `R_0(1-v)\\le 1\\;\\Rightarrow\\;v\\ge 1-\\dfrac{1}{R_0}`,
    };
  },

  formulas(p, task) {
    const law = `v_{\\text{порог}}=1-\\dfrac{1}{R_0}`;
    if (task) return [law];
    const need = Math.max(0, 1 - 1 / p.r0) * 100;
    return [law, `1-\\dfrac{1}{${red(n(p.r0))}}=${blue(n(need, 0))}\\%`, `\\text{пик больных: }${red(n(peak(p.r0, p.v / 100) * 100, 0))}\\%`];
  },

  duration: () => 10,

  draw(view, p, t, task) {
    const [crowd, chart] = split(view, 0.5);
    stage(view, '#1b1224', '#08050c', '#ff9ac2');
    const data = epidemic(p.r0, p.v / 100);
    const maxDay = data.length - 1;
    const day = t > 0 ? (t / 10) * maxDay : maxDay * 0.3;
    const [s, i, r] = data[Math.min(maxDay, Math.round(day))];
    // толпа: каждый человек — точка со своим номером; привитые, переболевшие, больные идут по очереди
    const cols = Math.max(8, Math.floor(crowd.w / 17));
    const rows = Math.max(6, Math.floor(crowd.h / 17));
    const total = cols * rows;
    const order = Array.from({ length: total }, (_, k) => k).sort((a, b) => noise(a + 3) - noise(b + 3));
    const rank = new Map(order.map((id, pos) => [id, pos]));
    const nV = Math.round((p.v / 100) * total);
    const nR = Math.round(r * total);
    const nI = Math.max(i > 0.0005 ? 1 : 0, Math.round(i * total));
    panel(view, crowd.x, crowd.y, crowd.w, crowd.h, '#ff9ac2', 0.06);
    for (let k = 0; k < total; k++) {
      const pos = rank.get(k) ?? 0;
      const color = pos < nV ? BLUE : pos < nV + nR ? GREEN : pos < nV + nR + nI ? RED : '#dfe6f4';
      const px = crowd.x + 14 + (k % cols) * ((crowd.w - 28) / (cols - 1));
      const py = crowd.y + 22 + Math.floor(k / cols) * ((crowd.h - 44) / (rows - 1));
      if (color === RED) glow(view, [px, py], 9, RED, 0.5);
      dot(view, [px, py], 4.4, color, color === '#dfe6f4' ? 0.8 : 1);
    }
    const at = plot(view, chart, [
      { color: '#dfe6f4', value: (d) => data[Math.min(maxDay, Math.round(d))][0] * 100 },
      { color: RED, value: (d) => data[Math.min(maxDay, Math.round(d))][1] * 100, width: 2.5 },
      { color: GREEN, value: (d) => data[Math.min(maxDay, Math.round(d))][2] * 100 },
    ], { xmax: maxDay, ymax: 100, x: 'дни', y: 'доля населения, %' });
    line(view, ...at(day, 0), ...at(day, 100), 'rgba(255,217,122,0.7)', 1, [4, 4]);
    mark(view, at(day, i * 100), RED);
    hint(view, 'Нажми «Запустить»: смотри, как растёт и гаснет вспышка');
    finish(view, task ? `День ${ru(day, 0)}` : `День ${ru(day, 0)}: больных ${ru(i * 100, 1)}%, пик за вспышку ${ru(peak(p.r0, p.v / 100) * 100, 0)}%`);
  },

  judge(p, task) {
    const ok = p.v >= task.target - 1e-9 && p.v <= task.target + 10;
    return judged(ok, `Верно: порог ${ru(task.target, 0)}%. Выше него болезнь уже не распространяется.`, p.v < task.target ? 'Привитых мало: больной всё ещё заражает больше одного.' : 'Привито больше, чем нужно: нужно наименьшее значение.');
  },
};

// ——— Осмос ———

const INSIDE = 0.9;
export const volume = (outside: number) => clamp(INSIDE / outside, 0.5, 1.8);

export const osmosis: Scene = {
  alive: true,
  section: 'Биология',
  nav: 'Осмос',
  title: 'Куда идёт вода',
  subtitle: 'Мембрана пропускает воду, но не соль. Вода идёт туда, где соли больше: в солёном растворе клетка сморщивается, в пресном набухает.',
  params: [{ key: 'out', label: 'Соль в растворе снаружи', unit: '%', color: BLUE, min: 0.3, max: 1.8, step: 0.05, value: 0.9 }],
  legend: [[BLUE, 'молекулы воды'], [YELLOW, 'ионы соли'], ['#ff9aa8', 'клетка']],

  makeTask() {
    const v = pick([0.75, 0.9, 1.2, 1.5]);
    return {
      text: `В клетке 0,9% соли. Подбери концентрацию раствора снаружи, чтобы объём клетки стал ${ru(v, 2)} от прежнего.`,
      fixed: {},
      target: INSIDE / v,
      hint: `V=\\dfrac{c_{\\text{внутри}}}{c_{\\text{снаружи}}}`,
    };
  },

  formulas(p, task) {
    const law = `V=\\dfrac{c_{\\text{внутри}}}{c_{\\text{снаружи}}}`;
    if (task) return [law];
    return [law, `V=\\dfrac{${n(INSIDE, 1)}}{${blue(n(p.out, 2))}}=${yellow(n(volume(p.out), 2))}`];
  },

  duration: () => 5,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    stage(view, '#16294a', '#070b16', '#7cc4ff');
    const goal = volume(p.out);
    const now = t > 0 ? 1 + (goal - 1) * Math.min(1, t / 3.5) : goal;
    const cx = w / 2;
    const cy = h * 0.47;
    const r0 = Math.min(w * 0.23, h * 0.27);
    const r = r0 * Math.sqrt(now);
    const c = view.ctx;
    const water = (q: P, rot: number) => {
      ball(view, q, 4.2, '#4f9dff');
      for (const sd of [-1, 1]) ball(view, [q[0] + Math.cos(rot + sd * 0.9) * 5.2, q[1] + Math.sin(rot + sd * 0.9) * 5.2], 2.3, '#f4f8ff');
    };
    const ion = (q: P, plus: boolean) => {
      ball(view, q, 5.6, plus ? '#ffb347' : '#6fdc8c');
      text(view, plus ? '+' : '−', q[0], q[1] + 3.5, '#1a1a1a');
    };
    // раствор снаружи: ионов соли тем больше, чем выше концентрация
    for (let k = 0; k < 44; k++) {
      const px = 16 + noise(k) * (w - 32) + Math.sin(clock * 0.9 + k) * 3;
      const py = 42 + noise(k + 50) * (h - 110) + Math.cos(clock * 0.7 + k * 2) * 3;
      if (Math.hypot(px - cx, py - cy) < r + 22) continue;
      if (k / 44 < p.out / 1.8) ion([px, py], k % 2 === 0);
      else if (k % 3 === 0) water([px, py], k + clock * 0.4);
    }
    // клетка: цитоплазма, мембрана из «бусин»-липидов
    const wobble = (a: number) => r * (1 + 0.02 * Math.sin(a * 5 + clock * 2) * (now > 1.5 ? 2 : 1)) * (now < 0.85 ? 1 + 0.06 * Math.sin(a * 7) : 1);
    const body: P[] = Array.from({ length: 41 }, (_, k): P => {
      const a = (k / 40) * TAU;
      return [cx + Math.cos(a) * wobble(a), cy + Math.sin(a) * wobble(a)];
    });
    fill(view, smooth(body), gradient(view, cx - r, cy - r, cx + r, cy + r, [[0, '#f8c6d0'], [1, '#d9758c']]));
    // мембрана: внешний и внутренний ряд головок и хвосты между ними
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * TAU;
      const rr = wobble(a);
      const ox = cx + Math.cos(a) * rr;
      const oy = cy + Math.sin(a) * rr;
      const ix = cx + Math.cos(a) * (rr - 7);
      const iy = cy + Math.sin(a) * (rr - 7);
      line(view, ox, oy, ix, iy, 'rgba(255,230,200,0.55)', 1);
      dot(view, [ox + Math.cos(a) * 2, oy + Math.sin(a) * 2], 2.8, '#ffe2a8');
      dot(view, [ix - Math.cos(a) * 2, iy - Math.sin(a) * 2], 2.8, '#ffe2a8');
    }
    // ядро и несколько органоидов
    const nuc: P = [cx + r * 0.16, cy - r * 0.08];
    ball(view, nuc, r * 0.27, '#8a4a78');
    ball(view, [nuc[0] + r * 0.04, nuc[1] - r * 0.03], r * 0.09, '#53244a');
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + 0.4;
      const q: P = [cx + Math.cos(a) * r * 0.56 * (0.8 + noise(k) * 0.3), cy + Math.sin(a) * r * 0.5];
      c.fillStyle = 'rgba(150,60,90,0.75)';
      c.beginPath();
      c.ellipse(q[0], q[1], r * 0.1, r * 0.055, a, 0, TAU);
      c.fill();
    }
    // ионы внутри клетки: концентрация постоянна, а объём меняется, поэтому их плотность видна по числу
    const inside = Math.max(6, Math.round(22 / Math.max(0.55, now)));
    for (let k = 0; k < inside; k++) {
      const a = noise(k + 7) * TAU;
      const rad = Math.sqrt(noise(k + 33)) * (r - 16);
      const q: P = [cx + Math.cos(a) * rad + Math.sin(clock + k) * 2, cy + Math.sin(a) * rad + Math.cos(clock * 0.8 + k) * 2];
      if (Math.hypot(q[0] - nuc[0], q[1] - nuc[1]) < r * 0.3) continue;
      ion(q, k % 2 === 0);
    }
    // молекулы воды проходят сквозь мембрану по каналам; ионы соли не проходят
    const dir = Math.sign(1 - p.out / INSIDE);
    if (dir !== 0) {
      const flux = Math.min(14, 4 + Math.round(Math.abs(1 - p.out / INSIDE) * 14));
      for (let k = 0; k < flux; k++) {
        const a = (k / flux) * TAU + 0.3;
        const f = (clock * 0.5 + k / flux) % 1;
        const radius = dir > 0 ? r + 30 - f * 60 : r - 30 + f * 60;
        water([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius], a + 1.2);
      }
    }
    ring(view, [cx, cy], r + 1, 'rgba(255,240,220,0.35)', 1);
    text(view, `внутри ${ru(INSIDE, 1)}%`, cx, cy + r * 0.74, '#4a1428');
    text(view, `снаружи ${ru(p.out, 2)}%`, cx, 52, '#c9d2e8');
    hint(view, 'Меняй концентрацию раствора и смотри, куда идёт вода');
    const verdict = goal > 1.5 ? 'Клетка набухает и лопнет' : goal > 1.04 ? 'Клетка набухла' : goal < 0.96 ? 'Клетка сморщилась' : 'Объём не меняется';
    finish(view, task ? `Объём клетки ${ru(now, 2)} от прежнего` : `${verdict}; объём ${ru(now, 2)} от прежнего`);
  },

  judge(p, task) {
    const ok = Math.abs(p.out - task.target) < 0.025;
    return judged(ok, `Верно: ${ru(task.target, 2)}%.`, volume(p.out) > INSIDE / task.target ? 'Клетка получилась больше нужной: снаружи слишком пресно.' : 'Клетка получилась меньше нужной: снаружи слишком солёно.');
  },
};

// ——— Пищевая пирамида ———

const SUN_ENERGY = 10000;
const LEVELS = ['растения', 'травоядные', 'хищники', 'суперхищники'];
export const energyAt = (level: number, eff: number) => SUN_ENERGY * (eff / 100) ** level;

export const pyramid: Scene = {
  alive: true,
  section: 'Биология',
  nav: 'Пищевая пирамида',
  title: 'Почему хищников мало',
  subtitle: 'Только около десятой части энергии переходит на следующий уровень: остальное идёт на дыхание, движение и тепло.',
  params: [{ key: 'eff', label: 'Доля энергии, идущая выше', unit: '%', color: GREEN, min: 5, max: 20, step: 5, value: 10 }],
  legend: [[GREEN, 'растения'], [YELLOW, 'травоядные'], [RED, 'хищники'], [PURPLE, 'суперхищники']],

  makeTask() {
    const eff = pick([5, 10, 15, 20]);
    return {
      text: `Растения запасли 10 000 кДж. Подбери долю энергии, которая переходит на следующий уровень, чтобы на четвёртом уровне осталось ${ru(energyAt(3, eff), 2)} кДж.`,
      fixed: {},
      target: eff,
      hint: `E_4=E_1\\cdot q^3`,
    };
  },

  formulas(p, task) {
    const law = `E_n=E_1\\cdot q^{\\,n-1}`;
    if (task) return [law];
    return [law, `E_4=${n(SUN_ENERGY, 0)}\\cdot${green(n(p.eff / 100, 2))}^3=${red(n(energyAt(3, p.eff), 2))}\\,\\text{кДж}`];
  },

  duration: () => 4,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    stage(view, '#12304a', '#06140d', '#8ce99a');
    const colors = [GREEN, YELLOW, RED, PURPLE];
    const top = 44;
    const rowH = (h - top - 52) / 4;
    const shown = t > 0 ? Math.min(4, Math.floor(t / 0.9) + 1) : 4;
    const cx = w * 0.56;
    const maxW = Math.min(w - 120, w * 0.72);
    const iconR = Math.min(rowH * 0.46, 34);
    // небо и солнце
    glow(view, [w - 40, 26], 46, '#ffe08a', 0.5);
    ball(view, [w - 40, 26], 12, '#ffd04a');
    // земля под нижним уровнем
    fill(view, [[0, top + 4 * rowH - 2], [w, top + 4 * rowH - 2], [w, h], [0, h]], 'rgba(30,70,36,0.55)');
    const bands: { x0: number; x1: number; y: number }[] = [];
    for (let k = 0; k < 4; k++) {
      const level = 3 - k;
      const E = energyAt(level, p.eff);
      // ширина по логарифму: иначе верхние уровни не видны
      const width = maxW * clamp((Math.log10(E) + 1.2) / 5.4, 0.1, 1);
      bands.push({ x0: cx - width / 2, x1: cx + width / 2, y: top + k * rowH });
    }
    for (let k = 0; k < 4; k++) {
      const level = 3 - k;
      if (level >= shown) continue;
      const E = energyAt(level, p.eff);
      const { x0, x1, y } = bands[k];
      const next = bands[k + 1];
      const botL = next ? next.x0 + (x0 - next.x0) * 0 : x0 - 14;
      const botR = next ? next.x1 : x1 + 14;
      void botL;
      void botR;
      const slope = 10;
      const body: P[] = [[x0 + slope, y + 3], [x1 - slope, y + 3], [x1 + slope * 0.3, y + rowH - 3], [x0 - slope * 0.3, y + rowH - 3]];
      fill(view, smooth([...body, body[0]], 1), gradient(view, 0, y, 0, y + rowH, [[0, tint(colors[level], 1)], [1, tint(colors[level], 0.5)]]));
      stroke(view, [[x0 + slope, y + 3.5], [x1 - slope, y + 3.5]], 'rgba(255,255,255,0.55)', 1.5);
      text(view, LEVELS[level], cx, y + rowH / 2 - 1, '#07130a');
      text(view, `${ru(E, E < 100 ? 2 : 0)} кДж`, cx, y + rowH / 2 + 14, '#07130a');
      // значок существа слева, тепло уходит вправо волнистыми линиями
      const ix = iconR + 12;
      const iy = y + rowH / 2;
      view.ctx.fillStyle = 'rgba(8,22,16,0.7)';
      view.ctx.beginPath();
      view.ctx.arc(ix, iy, iconR, 0, TAU);
      view.ctx.fill();
      ring(view, [ix, iy], iconR, tint(colors[level], 0.9), 2);
      view.ctx.save();
      view.ctx.beginPath();
      view.ctx.arc(ix, iy, iconR - 1, 0, TAU);
      view.ctx.clip();
      const sz = iconR * 1.5;
      if (level === 0) grass(view, ix - 2, iy + iconR * 0.6, iconR * 1.2, clock * 2);
      if (level === 1) rabbit(view, ix, iy + iconR * 0.65, sz * 0.8, 1, clock * 4);
      if (level === 2) fox(view, ix - iconR * 0.1, iy + iconR * 0.6, sz * 0.62, 1, clock * 8);
      if (level === 3) eagle(view, ix, iy + iconR * 0.1, sz * 0.95, clock * 4);
      view.ctx.restore();
      // потери тепла: чем выше доля потерь, тем больше волн
      const lost = level < 3 ? Math.round((1 - p.eff / 100) * 4) : 0;
      for (let q = 0; q < lost; q++) {
        const f = (clock * 0.4 + q / 4) % 1;
        const hx = x1 + 12 + q * 4;
        const hy = y + rowH * 0.8 - f * rowH * 0.6;
        dot(view, [hx + Math.sin(f * 9 + q) * 4, hy], 2.6, '#ff9a5a', 1 - f);
      }
      if (level < 3) {
        // стрелка вверх: сколько энергии идёт на следующий уровень
        const ax = Math.min(x1 + 26, w - 48);
        const thick = clamp(p.eff / 5, 1.5, 5);
        stroke(view, [[ax, y + rowH * 0.9], [ax, y + 4]], tint('#ffe08a', 0.85), thick);
        fill(view, [[ax - 6, y + 8], [ax + 6, y + 8], [ax, y - 2]], tint('#ffe08a', 0.85));
        text(view, `${ru(p.eff, 0)}%`, ax + 10, y + rowH * 0.45, '#ffe9a8', 'left');
      }
    }
    void shown;
    hint(view, 'Ширина — энергия в логарифмическом масштабе');
    finish(view, task ? 'Сколько энергии доходит до четвёртого уровня?' : `До четвёртого уровня доходит ${ru(energyAt(3, p.eff), 2)} кДж из ${ru(SUN_ENERGY, 0)}`);
  },

  judge(p, task) {
    return judged(p.eff === task.target, `Верно: ${ru(task.target, 0)}%.`, p.eff > task.target ? 'Энергии доходит больше нужного.' : 'Энергии доходит меньше нужного.');
  },
};

// ——— Закон больших чисел ———

const toss = (i: number, p: number) => noise(i * 7.31 + 5.9) < p;
export const margin = (p: number, count: number) => 2 * Math.sqrt((p * (1 - p)) / count);

export const largeNumbers: Scene = {
  alive: false,
  section: 'Вероятность',
  nav: 'Закон больших чисел',
  title: 'Сколько бросков нужно',
  subtitle: 'Первые броски дают разброс, а с ростом числа испытаний доля успехов подбирается к вероятности. Погрешность падает как 1/√n.',
  params: [
    { key: 'p', label: 'Вероятность орла', unit: '', color: BLUE, min: 0.1, max: 0.9, step: 0.1, value: 0.5 },
    { key: 'count', label: 'Число бросков', unit: '', color: YELLOW, min: 10, max: 2500, step: 10, value: 300 },
  ],
  legend: [[YELLOW, 'доля орлов'], [BLUE, 'вероятность'], ['rgba(124,196,255,0.7)', 'коридор ±2σ']],

  makeTask() {
    const p = pick([0.3, 0.5, 0.7]);
    const eps = pick([0.05, 0.1]);
    return {
      text: `Монета выпадает орлом с вероятностью ${ru(p)}. Сколько бросков нужно, чтобы доля орлов почти наверняка (в 95% случаев) отличалась от ${ru(p)} не больше чем на ${ru(eps, 2)}? Подбери наименьшее подходящее число.`,
      fixed: { p },
      target: (4 * p * (1 - p)) / (eps * eps),
      hint: `2\\sqrt{\\dfrac{p(1-p)}{n}}\\le\\varepsilon\\;\\Rightarrow\\;n\\ge\\dfrac{4p(1-p)}{\\varepsilon^2}`,
    };
  },

  formulas(p, task) {
    const law = `\\sigma=\\sqrt{\\dfrac{p(1-p)}{n}},\\qquad \\text{коридор }\\pm2\\sigma`;
    if (task) return [law];
    return [law, `\\pm2\\sigma=\\pm${yellow(n(margin(p.p, p.count), 3))}`];
  },

  duration: () => 8,

  draw(view, p, t, task) {
    const [coins, chart] = split(view, 0.22);
    stage(view, '#0f1c30', '#05080f', '#ffd97a');
    const total = Math.round(p.count);
    const done = t > 0 ? Math.max(1, Math.round(total * Math.min(1, t / 8))) : total;
    const heads: number[] = [0];
    for (let i = 0; i < total; i++) heads.push(heads[i] + (toss(i, p.p) ? 1 : 0));
    const frac = (k: number) => heads[Math.min(total, Math.max(1, Math.round(k)))] / Math.min(total, Math.max(1, Math.round(k)));
    // последние броски рядом: орёл — светлый кружок, решка — тёмный
    const shown = Math.min(done, Math.floor((coins.w - 20) / 15));
    for (let k = 0; k < shown; k++) {
      const i = done - shown + k;
      dot(view, [coins.x + 14 + k * 15, coins.y + coins.h / 2], 5.5, toss(i, p.p) ? '#ffd97a' : 'rgba(255,255,255,0.18)');
    }
    text(view, `бросков ${done}, орлов ${heads[done]}`, coins.x + 10, coins.y + coins.h - 4, '#c9d2e8', 'left');
    const at = plot(view, chart, [
      { color: YELLOW, value: (x) => frac(x), width: 2.4 },
      { color: 'rgba(124,196,255,0.7)', value: (x) => p.p + margin(p.p, Math.max(1, x)) },
      { color: 'rgba(124,196,255,0.7)', value: (x) => p.p - margin(p.p, Math.max(1, x)) },
    ], { xmin: 1, xmax: total, ymin: 0, ymax: 1, x: 'число бросков', y: 'доля орлов', till: done });
    line(view, ...at(1, p.p), ...at(total, p.p), BLUE, 1.2, [5, 4]);
    mark(view, at(done, frac(done)), YELLOW);
    hint(view, 'Нажми «Запустить»: бросаем монету снова и снова');
    finish(view, `После ${done} бросков доля орлов ${ru(frac(done), 3)}; коридор ±${ru(margin(p.p, done), 3)}`);
  },

  judge(p, task) {
    const ok = p.count >= task.target - 1e-9 && p.count <= task.target * 1.25 + 10;
    return judged(ok, `Верно: нужно около ${ru(task.target, 0)} бросков.`, p.count < task.target ? 'Бросков мало: коридор всё ещё шире допустимого.' : 'Бросков больше, чем нужно: выбери наименьшее подходящее.');
  },
};

// ——— Перелёт Гомана ———

const EARTH_SPEED = 29.78;
export const transferYears = (r2: number) => 0.5 * ((1 + r2) / 2) ** 1.5;
export const burns = (r2: number): [number, number] => [EARTH_SPEED * (Math.sqrt((2 * r2) / (1 + r2)) - 1), (EARTH_SPEED / Math.sqrt(r2)) * (1 - Math.sqrt(2 / (1 + r2)))];

export const hohmann: Scene = {
  alive: false,
  section: 'Космос',
  nav: 'Переход Гомана',
  title: 'Как долететь до другой планеты',
  subtitle: 'Выгоднее всего перейти по эллипсу, касающемуся обеих орбит: два коротких включения двигателя, а дальше корабль летит сам.',
  params: [{ key: 'r2', label: 'Радиус орбиты цели', unit: 'а. е.', color: YELLOW, min: 1.2, max: 5.2, step: 0.1, value: 1.5 }],
  legend: [[YELLOW, 'эллипс перелёта'], [BLUE, 'Земля'], [RED, 'цель'], [GREEN, 'включения двигателя']],

  makeTask() {
    const r2 = pick([1.5, 2, 2.5, 3, 4, 5.2]);
    return {
      text: `Корабль должен лететь до цели ровно ${ru(transferYears(r2), 2)} года по эллипсу Гомана. Подбери радиус орбиты цели.`,
      fixed: {},
      target: r2,
      hint: `t=\\dfrac12\\left(\\dfrac{1+r_2}{2}\\right)^{3/2}`,
    };
  },

  formulas(p, task) {
    const law = `t=\\dfrac12\\left(\\dfrac{1+r_2}{2}\\right)^{3/2}\\,\\text{лет}`;
    if (task) return [law];
    const [d1, d2] = burns(p.r2);
    return [law, `t=${yellow(n(transferYears(p.r2), 2))}\\,\\text{лет}`, `\\Delta v_1=${green(n(d1, 2))},\\ \\Delta v_2=${green(n(d2, 2))}\\,\\text{км/с}`];
  },

  duration: () => 10,

  draw(view, p, t, task) {
    const { w, h } = view;
    stage(view, '#0b1030', '#03040c', '#ffd97a');
    const sun: P = [w / 2 - ((p.r2 - 1) / 2) * 0, h * 0.5];
    const scale = Math.min(w, h) * 0.44 / Math.max(1.3, p.r2);
    const at = (r: number, a: number): P => [sun[0] + Math.cos(a) * r * scale, sun[1] - Math.sin(a) * r * scale];
    const T = transferYears(p.r2);
    const f = t > 0 ? Math.min(1, t / 9) : 0;
    // орбиты Земли и цели
    for (const r of [1, p.r2]) ring(view, sun, r * scale, 'rgba(255,255,255,0.22)', 1);
    // эллипс перелёта: перигелий у Земли (угол 0), афелий на орбите цели (угол π)
    const a = (1 + p.r2) / 2;
    const e = (p.r2 - 1) / (p.r2 + 1);
    const ellipse: P[] = Array.from({ length: 80 }, (_, k): P => {
      const nu = (k / 79) * Math.PI;
      const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
      return at(r, nu);
    });
    stroke(view, ellipse, tint(YELLOW, 0.85), 2.2, [7, 5]);
    glow(view, sun, 36, '#ffd97a', 0.55);
    ball(view, sun, 13, '#ffd97a');
    // положение корабля: средняя аномалия растёт линейно, решаем уравнение Кеплера
    const M = Math.PI * f;
    let E = M;
    for (let k = 0; k < 20; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
    const shipR = a * (1 - e * Math.cos(E));
    const earthAngle = TAU * T * f;
    const goalAngle = Math.PI - (TAU / p.r2 ** 1.5) * T + (TAU / p.r2 ** 1.5) * T * f;
    ball(view, at(1, earthAngle), 7, '#7cc4ff');
    ball(view, at(p.r2, goalAngle), 7 + Math.min(4, p.r2), '#ff8a7a');
    dot(view, at(shipR, nu), 4.5, '#ffffff');
    glow(view, at(shipR, nu), 11, '#ffffff', 0.7);
    // места включения двигателя
    const burn1 = at(1, 0);
    const burn2 = at(p.r2, Math.PI);
    for (const q of [burn1, burn2]) {
      ring(view, q, 9, GREEN, 2);
    }
    text(view, 'старт', burn1[0] + 12, burn1[1] - 10, GREEN, 'left');
    if (burn2[0] < 76) text(view, 'встреча', burn2[0] + 12, burn2[1] - 10, GREEN, 'left');
    else text(view, 'встреча', burn2[0] - 12, burn2[1] - 10, GREEN, 'right');
    const [d1, d2] = burns(p.r2);
    if (!task) text(view, `Δv₁ ${ru(d1, 2)} км/с · Δv₂ ${ru(d2, 2)} км/с`, w / 2, h - 52, '#c9d2e8');
    hint(view, 'Нажми «Запустить»: корабль летит по эллипсу, цель успевает навстречу');
    finish(view, t > 0 ? `Прошло ${ru(T * f, 2)} года из ${ru(T, 2)}` : task ? 'Подбери радиус орбиты цели' : `Перелёт займёт ${ru(T, 2)} года`);
  },

  judge(p, task) {
    const ok = Math.abs(transferYears(p.r2) - transferYears(task.target)) <= 0.03;
    return judged(ok, `Верно: цель на орбите ${ru(task.target)} а. е.`, transferYears(p.r2) > transferYears(task.target) ? 'Перелёт получается дольше нужного: цель слишком далеко.' : 'Перелёт получается короче нужного: цель слишком близко.');
  },
};

// ——— Диаграмма Герцшпрунга — Рассела ———

export const luminosity = (m: number) => (m < 0.43 ? 0.23 * m ** 2.3 : m < 2 ? m ** 4 : 1.4 * m ** 3.5);
export const radius = (m: number) => (m < 1 ? m ** 0.8 : m ** 0.57);
export const temperature = (m: number) => 5772 * (luminosity(m) / radius(m) ** 2) ** 0.25;
const starColor = (T: number) => (T < 3700 ? '#ff7a50' : T < 5200 ? '#ffb070' : T < 6000 ? '#ffe9a0' : T < 7500 ? '#fff6e0' : T < 10000 ? '#dfe8ff' : '#aac4ff');

export const hertzsprung: Scene = {
  alive: false,
  section: 'Космос',
  nav: 'Диаграмма звёзд',
  title: 'Масса решает всё',
  subtitle: 'Звезда главной последовательности тем ярче и горячее, чем она массивнее. Но и сгорает она быстрее.',
  params: [{ key: 'mass', label: 'Масса звезды', unit: 'M☉', color: YELLOW, min: 0.4, max: 3, step: 0.1, value: 1 }],
  legend: [[YELLOW, 'главная последовательность'], ['#ffffff', 'выбранная звезда']],

  makeTask() {
    const mass = pick([0.5, 1.5, 2, 2.5, 3]);
    return {
      text: `Найди массу звезды главной последовательности, у которой светимость равна ${ru(luminosity(mass), 2)} светимости Солнца.`,
      fixed: {},
      target: mass,
      hint: `L\\approx M^{4}\\;(M<2),\\qquad L\\approx 1{,}4\\,M^{3{,}5}\\;(M\\ge2)`,
    };
  },

  formulas(p, task) {
    const law = `L\\approx M^{4}\\ (M<2),\\quad L\\approx1{,}4M^{3{,}5}\\ (M\\ge2)`;
    if (task) return [law];
    return [law, `L=${yellow(n(luminosity(p.mass), 2))}L_{\\odot},\\ T=${red(n(temperature(p.mass), 0))}\\,\\text{К}`, `\\text{живёт около }${blue(n(10 * p.mass / luminosity(p.mass), 2))}\\,\\text{млрд лет}`];
  },

  duration: () => 3,

  draw(view, p, _t, task) {
    const [diagram, disc] = split(view, 0.6);
    stage(view, '#0b0f26', '#03040a', '#c9a7ff');
    const Tmin = 2800;
    const Tmax = 14000;
    const at = plot(view, diagram, [], { xmax: 1, ymax: 1, x: 'температура ← горячее', y: 'яркость (лог)' });
    const mapT = (T: number) => at(clamp((Math.log(Tmax) - Math.log(T)) / (Math.log(Tmax) - Math.log(Tmin)), 0, 1), 0);
    const pos = (m: number): P => {
      const [x] = mapT(temperature(m));
      const [, y] = at(0, clamp((Math.log10(luminosity(m)) + 2.2) / 5, 0, 1));
      return [x, y];
    };
    const track: P[] = Array.from({ length: 60 }, (_, k) => pos(0.4 + (k / 59) * 2.6));
    stroke(view, track, tint(YELLOW, 0.4), 6);
    curve(view, track, YELLOW, 2);
    const sunAt = pos(1);
    dot(view, sunAt, 3, '#ffffff');
    text(view, 'Солнце', sunAt[0] + 8, sunAt[1] + 14, 'rgba(255,255,255,0.7)', 'left');
    const star = pos(p.mass);
    glow(view, star, 20, starColor(temperature(p.mass)), 0.7);
    dot(view, star, 6, '#ffffff');
    // сама звезда рядом с Солнцем того же масштаба
    const cx = disc.x + disc.w / 2;
    const cy = disc.y + disc.h / 2;
    const unit = Math.min(disc.w, disc.h) * 0.14;
    const R = radius(p.mass);
    glow(view, [cx, cy], unit * R * 2.6, starColor(temperature(p.mass)), 0.35);
    ball(view, [cx, cy], unit * R, starColor(temperature(p.mass)));
    ring(view, [cx, cy], unit, 'rgba(255,255,255,0.5)', 1.2);
    text(view, 'размер Солнца', cx, cy - unit - 8, 'rgba(255,255,255,0.6)');
    if (!task) text(view, `${ru(temperature(p.mass), 0)} К`, cx, disc.y + disc.h - 10, '#c9d2e8');
    hint(view, 'Меняй массу: звезда ползёт по главной последовательности');
    finish(view, task ? 'Подбери массу по яркости' : `Масса ${ru(p.mass)} M☉: светимость ${ru(luminosity(p.mass), 2)} L☉`);
  },

  judge(p, task) {
    return judged(Math.abs(p.mass - task.target) < 0.05, `Верно: масса ${ru(task.target)} M☉.`, luminosity(p.mass) > luminosity(task.target) ? 'Звезда получилась ярче нужной: масса велика.' : 'Звезда получилась тусклее нужной: масса мала.');
  },
};

// ——— Энергия активации ———

const R_GAS = 8.314;
const rateOf = (Ea: number, T: number) => Math.exp(-(Ea * 1000) / (R_GAS * T));

export const activation: Scene = {
  alive: true,
  section: 'Реакции',
  nav: 'Энергия активации',
  title: 'Почему катализатор ускоряет',
  subtitle: 'Реагировать могут только молекулы, у которых хватает энергии перелезть барьер. Катализатор снижает барьер — таких молекул становится больше.',
  params: [
    { key: 'Ea', label: 'Энергия активации', unit: 'кДж/моль', color: RED, min: 20, max: 100, step: 5, value: 60 },
    { key: 'T', label: 'Температура', unit: 'K', color: YELLOW, min: 280, max: 420, step: 10, value: 300 },
  ],
  legend: [[YELLOW, 'доля молекул по энергии'], [RED, 'барьер реакции'], ['rgba(255,138,122,0.8)', 'молекулы, способные реагировать']],

  makeTask() {
    const drop = pick([5, 10, 15, 20, 25]);
    const ratio = rateOf(80 - drop, 300) / rateOf(80, 300);
    const sig = +ratio.toPrecision(2);
    return {
      text: `Без катализатора энергия активации 80 кДж/моль, температура 300 K. С катализатором при той же температуре реакция идёт примерно в ${ru(sig, 0)} раз быстрее. Какой стала энергия активации?`,
      fixed: { T: 300 },
      target: 80 - drop,
      hint: `\\dfrac{k_2}{k_1}=e^{\\Delta E_a/(RT)}`,
    };
  },

  formulas(p, task) {
    const law = `k\\sim e^{-E_a/(RT)}`;
    if (task) return [law];
    return [law, `e^{-E_a/RT}=${red(sci(rateOf(p.Ea, p.T)))}`, `\\text{к эталону (80 кДж/моль, 300 К): }\\times${yellow(sci(rateOf(p.Ea, p.T) / rateOf(80, 300)))}`];
  },

  duration: () => 5,

  draw(view, p, _t, task, clock = 0) {
    const [profile, spread] = split(view, 0.5);
    stage(view, '#1b0f1f', '#070309', '#ff8a7a');
    // профиль реакции: исходные вещества — барьер — продукты
    const base = profile.y + profile.h * 0.78;
    const peakY = base - (p.Ea / 100) * profile.h * 0.62;
    const x0 = profile.x + 24;
    const x1 = profile.x + profile.w - 24;
    const curveAt = (u: number): P => {
      const bell = Math.exp(-(((u - 0.5) / 0.17) ** 2));
      const y = base - 20 * u + (peakY - base + 10) * bell;
      return [x0 + (x1 - x0) * u, y];
    };
    panel(view, profile.x, profile.y, profile.w, profile.h, '#ff8a7a', 0.05);
    const path: P[] = Array.from({ length: 60 }, (_, k) => curveAt(k / 59));
    stroke(view, path, 'rgba(255,138,122,0.25)', 8);
    curve(view, path, RED, 2.6);
    const lump = (u: number) => ball(view, curveAt(u), 8, u < 0.5 ? '#7cc4ff' : '#8ce99a');
    lump(0.06);
    lump(0.94);
    const roll = (clock * 0.25) % 1;
    glow(view, curveAt(roll), 10, '#ffffff', 0.7);
    dot(view, curveAt(roll), 4, '#ffffff');
    vector(view, [curveAt(0.5)[0] + 26, base - 6], [curveAt(0.5)[0] + 26, peakY + 4], YELLOW);
    text(view, `${ru(p.Ea, 0)} кДж/моль`, curveAt(0.5)[0] + 36, (base + peakY) / 2, YELLOW, 'left');
    text(view, 'исходные', x0 + 4, base + 22, '#7cc4ff', 'left');
    text(view, 'продукты', x1 - 4, base + 22, '#8ce99a', 'right');
    // распределение молекул по энергии при температуре T и доля за барьером
    panel(view, spread.x, spread.y, spread.w, spread.h, '#ffd97a', 0.05);
    const kT = (R_GAS * p.T) / 1000; // кДж/моль
    const left = spread.x + 14;
    const right = spread.x + spread.w - 12;
    const floor = spread.y + spread.h - 28;
    const topY = spread.y + 30;
    const eMax = 100;
    const dist = (E: number) => Math.sqrt(Math.max(E, 1e-9)) * Math.exp(-E / kT);
    const peakE = kT / 2;
    const norm = dist(peakE);
    // доли молекул на много порядков, поэтому вертикальная шкала логарифмическая: 22 порядка вниз
    const decades = 22;
    const pt = (E: number): P => [left + ((right - left) * E) / eMax, floor - ((floor - topY) * clamp(1 + Math.log10(dist(E) / norm) / decades, 0, 1))];
    const tail: P[] = [[pt(p.Ea)[0], floor]];
    for (let E = p.Ea; E <= eMax; E += 1) tail.push(pt(E));
    tail.push([pt(eMax)[0], floor]);
    fill(view, tail, 'rgba(255,138,122,0.55)');
    curve(view, Array.from({ length: 101 }, (_, E) => pt(E)), YELLOW, 2.2);
    line(view, ...pt(p.Ea), pt(p.Ea)[0], floor, RED, 1.5, [4, 4]);
    line(view, left, floor, right, floor, 'rgba(255,255,255,0.3)');
    text(view, 'энергия →', right, spread.y + spread.h - 8, '#c9d2e8', 'right');
    text(view, 'доля (лог.)', left, spread.y + spread.h - 8, '#c9d2e8', 'left');
    text(view, `хватает энергии: ${sci(rateOf(p.Ea, p.T))}`, left, spread.y + 18, '#ffb3a8', 'left');
    hint(view, 'Снизь барьер или нагрей: за барьером окажется больше молекул');
    finish(view, task ? `Сейчас Ea = ${ru(p.Ea, 0)} кДж/моль` : `Скорость относительно эталона: ×${sci(rateOf(p.Ea, p.T) / rateOf(80, 300))}`);
  },

  judge(p, task) {
    return judged(Math.abs(p.Ea - task.target) < 2.5, `Верно: Eₐ = ${ru(task.target, 0)} кДж/моль.`, p.Ea > task.target ? 'Барьер ещё высок: ускорение получилось меньше.' : 'Барьер слишком низкий: ускорение получилось больше.');
  },
};

export const packScenes: Scene[] = [hooke, incline, greenhouse, sir, osmosis, pyramid, largeNumbers, hohmann, hertzsprung, activation, ...pack2Scenes, ...pack3Scenes, ...pack4Scenes, ...pack5Scenes, ...pack6Scenes, ...pack7Scenes, ...pack8Scenes, ...pack9Scenes, ...pack10Scenes, ...pack11Scenes];
