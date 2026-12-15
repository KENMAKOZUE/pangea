// Теория относительности: замедление времени и сокращение длины.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { RED, YELLOW, curve, dot, red, yellow, type P } from './common.ts';
import { ball, glow, tint } from './chem-art.ts';
import { caption } from './euclid.ts';
import { noise, starfield } from './sky.ts';
import { panel } from './themes.ts';

export const gamma = (v: number) => 1 / Math.sqrt(1 - v * v);

/** Звёзды-штрихи: чем быстрее летим, тем длиннее. */
function streaks(view: View, v: number, clock: number) {
  for (let i = 0; i < 40; i++) {
    const x = view.w - ((noise(i + 60) * view.w + clock * (40 + noise(i) * 60) * (0.2 + v * 4)) % view.w);
    const y = noise(i + 70) * view.h;
    line(view, x, y, x + 2 + v * v * 50 * noise(i + 5), y, `rgba(190,215,255,${0.15 + 0.4 * noise(i + 8)})`, 1.2);
  }
}

function rocket(view: View, [x, y]: P, length: number, height: number, clock: number) {
  const c = view.ctx;
  const left = x - length / 2;
  const fire = 18 + 8 * Math.sin(clock * 23);
  glow(view, [left - 6, y], height * 0.8, '#ff9a3d', 0.7);
  c.fillStyle = 'rgba(255,190,90,0.9)';
  c.beginPath();
  c.moveTo(left, y - height * 0.22);
  c.lineTo(left - fire, y);
  c.lineTo(left, y + height * 0.22);
  c.fill();
  c.fillStyle = '#e0605a';
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(left + length * 0.22, y + side * height * 0.36);
    c.lineTo(left - length * 0.02, y + side * height * 0.85);
    c.lineTo(left + length * 0.03, y + side * height * 0.3);
    c.fill();
  }
  const g = c.createLinearGradient(0, y - height / 2, 0, y + height / 2);
  g.addColorStop(0, '#f4f7ff');
  g.addColorStop(0.55, '#b7c2da');
  g.addColorStop(1, '#65708c');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(left, y - height * 0.4);
  c.lineTo(left + length * 0.72, y - height * 0.4);
  c.quadraticCurveTo(left + length * 0.96, y - height * 0.25, left + length, y);
  c.quadraticCurveTo(left + length * 0.96, y + height * 0.25, left + length * 0.72, y + height * 0.4);
  c.lineTo(left, y + height * 0.4);
  c.closePath();
  c.fill();
  for (const at of [0.3, 0.5, 0.68]) {
    c.fillStyle = '#1a3560';
    c.beginPath();
    c.ellipse(left + length * at, y, Math.max(1, length * 0.055), height * 0.15, 0, 0, Math.PI * 2);
    c.fill();
  }
}

export const dilation: Scene = {
  alive: true,
  section: 'Относительность',
  nav: 'Замедление времени',
  title: 'Почему на быстрой ракете время идёт медленнее',
  subtitle: 'В световых часах луч бегает между зеркалами. На летящей ракете его путь длиннее, а скорость света та же.',
  params: [{ key: 'v', label: 'Скорость ракеты (доля скорости света)', unit: 'c', color: YELLOW, min: 0, max: 0.99, step: 0.01, value: 0.8 }],
  legend: [['#7cc4ff', 'часы на Земле'], [YELLOW, 'часы на ракете'], [RED, 'путь луча']],

  makeTask() {
    const [v, g] = pick([[0.6, 1.25], [0.8, 1.67], [0.87, 2], [0.95, 3.2], [0.98, 5]]);
    return { text: `При какой скорости время на ракете идёт в ${ru(g, 2)} раза медленнее?`, fixed: {}, target: v, hint: `${yellow('\\gamma')}=\\dfrac{1}{\\sqrt{1-${red('v')}^2/c^2}}` };
  },

  formulas(p, task) {
    const law = `\\Delta t=\\dfrac{\\Delta t_0}{\\sqrt{1-${yellow('v')}^2/c^2}}`;
    if (task) return [law];
    return [law, `\\gamma=${yellow(n(gamma(p.v), 2))}:\\;\\text{пока на Земле 10 лет, на ракете }${red(n(10 / gamma(p.v), 1))}`];
  },

  duration: () => 12,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    view.ctx.fillStyle = '#03040c';
    view.ctx.fillRect(0, 0, w, h);
    starfield(view, clock);
    const time = t > 0 ? t : clock;
    const g = gamma(p.v);
    const H = Math.min(h * 0.24, 120);
    const beat = 1.1; // секунд на один тик неподвижных часов
    const tri = (phase: number) => 1 - Math.abs(((phase % 1) + 1) % 1 * 2 - 1);
    const clockBox = (x: number, y: number, color: string, phase: number) => {
      panel(view, x - 26, y - 12, 52, 9, color, 0.6);
      panel(view, x - 26, y + H + 3, 52, 9, color, 0.6);
      const beam: P = [x, y + H * (1 - tri(phase))];
      glow(view, beam, 18, '#fff2b0', 0.95);
      ball(view, beam, 5, '#fff2b0');
    };
    // Земля под неподвижными часами
    ball(view, [50, 36 + H + 52], 22, '#2a6f9e');
    dot(view, [44, 36 + H + 48], 7, '#4fa86f');
    dot(view, [58, 36 + H + 58], 5, '#4fa86f');
    // неподвижные часы
    const topY = 36;
    line(view, 50, topY, 50, topY + H, tint('#ff8a7a', 0.6), 2);
    clockBox(50, topY, '#7cc4ff', time / beat);
    text(view, `на Земле тиков: ${Math.floor(time / beat)}`, 86, topY + H / 2 + 4, '#7cc4ff', 'left');
    // летящие часы: зеркала движутся, луч идёт наклонно
    const lowY = h - H - 100;
    const slow = time / beat / g;
    const span = w - 60;
    const pace = 26 + p.v * 120; // пикселей в секунду
    const at = (when: number) => 30 + ((when * pace) % span);
    const x = at(time);
    const trail: P[] = [];
    for (let i = 60; i >= 0; i--) {
      const back = time - (i / 60) * beat * g * 1.5;
      const bx = x - (time - back) * pace;
      if (bx > 8 && back > 0) trail.push([bx, lowY + H * (1 - tri(back / beat / g))]);
    }
    curve(view, trail, tint('#ff8a7a', 0.3), 7);
    curve(view, trail, RED, 2);
    rocket(view, [x, lowY + H + 34], Math.min(96, w * 0.24) / g ** 0.5, 30, clock);
    clockBox(x, lowY, '#ffd97a', slow);
    // подпись едет вместе с часами и не вылезает за края картинки
    text(view, `на ракете тиков: ${Math.floor(slow)}`, Math.max(120, Math.min(w - 80, x)), lowY - 24, YELLOW);
    caption(view, task && t < 12 ? 'Подбери скорость и запусти' : `${ru(p.v * 100, 0)}% скорости света: время на ракете медленнее в ${ru(g, 2)} раза`);
  },

  judge(p, task) {
    return Math.abs(p.v - task.target) <= 0.005
      ? { ok: true, message: `Верно: при ${ru(p.v, 2)} c время замедляется в ${ru(gamma(p.v), 2)} раза.` }
      : { ok: false, message: `Сейчас замедление в ${ru(gamma(p.v), 2)} раза.` };
  },
};

export const contraction: Scene = {
  alive: true,
  section: 'Относительность',
  nav: 'Сокращение длины',
  title: 'Летящая ракета становится короче',
  subtitle: 'Для наблюдателя на Земле всё, что быстро летит, сжимается вдоль движения. Поперёк размеры не меняются.',
  params: [{ key: 'v', label: 'Скорость ракеты (доля скорости света)', unit: 'c', color: YELLOW, min: 0, max: 0.99, step: 0.01, value: 0.6 }],
  legend: [[YELLOW, 'летящая ракета'], ['#7cc4ff', 'она же на стоянке (100 м)']],

  makeTask() {
    const [v, length] = pick([[0.6, 80], [0.8, 60], [0.28, 96], [0.96, 28]]);
    return { text: `Ракета длиной 100 м кажется длиной ${length} м. С какой скоростью она летит?`, fixed: {}, target: v, hint: `L=L_0\\sqrt{1-${yellow('v')}^2/c^2}` };
  },

  formulas(p, task) {
    const law = `L=L_0\\sqrt{1-${yellow('v')}^2/c^2}`;
    if (task) return [law];
    return [law, `L=100\\cdot\\sqrt{1-${yellow(n(p.v, 2))}^2}=${red(n(100 / gamma(p.v), 1))}\\,\\text{м}`];
  },

  duration: () => 8,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    view.ctx.fillStyle = '#04030d';
    view.ctx.fillRect(0, 0, w, h);
    streaks(view, p.v, clock);
    const full = Math.min(w - 80, 420);
    const length = full / gamma(p.v);
    const left = (w - full) / 2;
    // стоянка: призрак ракеты в полную длину
    view.ctx.globalAlpha = 0.28;
    rocket(view, [w / 2, h * 0.24], full, 56, 0);
    view.ctx.globalAlpha = 1;
    text(view, 'на стоянке: 100 м', w / 2, h * 0.24 - 56, '#7cc4ff');
    // ракета влетает слева и останавливается напротив линейки, чтобы длину можно было сравнить
    const arrive = t > 0 ? Math.min(1, t / 4) : 1;
    const eased = 1 - (1 - arrive) ** 3;
    const x = w / 2 - (1 - eased) * (w / 2 + length) + (arrive >= 1 ? Math.sin(clock) * 3 : 0);
    rocket(view, [x, h * 0.55], length, 56, clock);
    // линейка
    const ruler = h * 0.72;
    line(view, left, ruler, left + full, ruler, '#777', 2);
    for (let m = 0; m <= 100; m += 10) line(view, left + (full * m) / 100, ruler - (m % 50 ? 5 : 9), left + (full * m) / 100, ruler, '#777', 1.5);
    text(view, '0', left, ruler + 16, '#999');
    text(view, '100 м', left + full, ruler + 16, '#999');
    const from = x - length / 2;
    // пунктиры от носа и хвоста ракеты к линейке
    for (const edge of [from, from + length]) line(view, edge, h * 0.55 + 34, edge, ruler - 24, 'rgba(255,217,122,0.35)', 1, [3, 5]);
    line(view, from, ruler - 18, from + length, ruler - 18, YELLOW, 3);
    for (const edge of [from, from + length]) line(view, edge, ruler - 24, edge, ruler - 12, YELLOW, 2);
    caption(view, task && t < 8 ? 'Сравни с линейкой и подбери скорость' : `${ru(p.v * 100, 0)}% скорости света: длина ${ru(100 / gamma(p.v), 1)} м`);
  },

  judge(p, task) {
    return Math.abs(p.v - task.target) <= 0.005
      ? { ok: true, message: `Верно: ${ru(p.v, 2)} скорости света.` }
      : { ok: false, message: `Сейчас длина ${ru(100 / gamma(p.v), 1)} м.` };
  },
};
