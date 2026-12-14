import { C } from '../colors.ts';
import { arrow, box, follow, graph, line, strobe, text } from '../draw.ts';
import { G, coast, stopTime } from '../physics.ts';
import { MU, M, V, F, n, ru, pick } from '../tex.ts';
import type { Scene } from '../types.ts';

const LENGTH = 16; // метров на экране
const TOLERANCE = 0.4;

export const law1: Scene = {
  section: 'Механика',
  nav: 'I · Инерция',
  title: 'Первый закон: инерция',
  subtitle: 'Если силы на тело не действуют или уравновешены, оно покоится или движется равномерно и прямолинейно.',
  params: [
    { key: 'v0', label: 'Начальная скорость v₀', unit: 'м/с', color: C.velocity, min: 0, max: 8, step: 0.1, value: 3 },
    { key: 'mu', label: 'Трение μ', unit: '', color: C.friction, min: 0, max: 0.5, step: 0.01, value: 0 },
    { key: 'm', label: 'Масса m', unit: 'кг', color: C.mass, min: 1, max: 20, step: 1, value: 3 },
  ],
  legend: [[C.velocity, 'скорость'], [C.friction, 'сила трения'], [C.mass, 'тело и его масса']],

  makeTask() {
    const d = pick([5, 6, 7, 8, 9, 10, 11, 12]);
    return {
      text: `Толкни куб так, чтобы он сам остановился в круге на отметке ${d} м. Трение задано.`,
      fixed: { mu: 0.1, m: 3 },
      target: d,
      hint: `${V('v_0')}=\\sqrt{2\\,${MU('\\mu')}\\, g\\, s}`,
    };
  },

  formulas(p, task) {
    if (task) {
      return [
        `s=\\dfrac{${V('v_0')}^2}{2\\,${MU('\\mu')}\\, g}`,
        `${n(task.target)}=\\dfrac{${V('?')}^2}{2\\cdot ${MU(n(p.mu, 2))}\\cdot 9{,}81}`,
      ];
    }
    if (p.mu === 0) {
      return [`\\sum ${F('\\vec F')}=0 \\;\\Rightarrow\\; ${V('\\vec v')}=\\text{const}`, `s=${V(n(p.v0))}\\cdot t`];
    }
    return [
      `${F('F')}_{\\text{тр}}=${MU('\\mu')}${M('m')}g=${MU(n(p.mu, 2))}\\cdot${M(n(p.m))}\\cdot 9{,}81=${F(n(p.mu * p.m * G))}\\,\\text{Н}`,
      `s=\\dfrac{${V('v_0')}^2}{2${MU('\\mu')}g}=${n((p.v0 * p.v0) / (2 * p.mu * G))}\\,\\text{м}`,
    ];
  },

  duration(p, task) {
    const stop = stopTime(p.v0, p.mu);
    if (task) return Math.min(stop, 20);
    return Number.isFinite(stop) ? stop : Infinity; // без трения летит бесконечно
  },

  draw(view, p, t, task) {
    const { w, h } = view;
    const floor = h * 0.42;
    const pad = Math.min(70, w * 0.12);
    const ppm = (w - pad * 2) / LENGTH;
    const now = coast(p.v0, p.mu, t);
    const cam = follow(now.x, LENGTH);
    const px = (x: number) => pad + (x - cam) * ppm;

    line(view, 0, floor, w, floor, C.dim);
    for (let x = Math.floor(cam / 2) * 2; x <= cam + LENGTH + 4; x += 2) {
      line(view, px(x), floor, px(x), floor + 6, C.dim);
      if ((ppm > 20 || x % 4 === 0) && px(x) > 16 && px(x) < w - 16) text(view, `${x} м`, px(x), floor + 20); // на узком экране подписи реже
    }
    if (task) {
      const c = view.ctx;
      c.strokeStyle = C.white;
      c.setLineDash([4, 4]);
      c.beginPath();
      c.ellipse(px(task.target), floor, Math.max(12, TOLERANCE * ppm), 7, 0, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
    }

    const size = 24 + p.m * 1.6;
    const x = px(now.x);
    strobe(view, Math.min(t, stopTime(p.v0, p.mu)), 0.5, floor - 3, (time) => px(coast(p.v0, p.mu, time).x));
    box(view, x, floor - 6, size, C.mass, `${p.m} кг`);
    arrow(view, x, floor - size - 20, now.v * 14, C.velocity, `v = ${ru(now.v)}`);
    if (p.mu > 0 && now.v > 0) arrow(view, x - size / 2, floor - size / 2 - 6, -Math.min(60, 14 + p.mu * p.m * G * 1.2), C.friction, 'Fтр');

    const stop = stopTime(p.v0, p.mu);
    graph(view, h * 0.6, h * 0.32, Number.isFinite(stop) ? Math.max(4, stop) : Math.max(12, t), t, [
      { color: C.velocity, value: (time) => coast(p.v0, p.mu, time).v },
    ]);
  },

  judge(p, task) {
    const s = coast(p.v0, p.mu, 1e6).x;
    const miss = s - task.target;
    const ok = Math.abs(miss) <= TOLERANCE;
    return {
      ok,
      message: ok
        ? `Точно в цель: ${ru(s)} м. Масса тут ни на что не влияет — проверь в лаборатории.`
        : `Куб остановился на ${ru(s)} м — ${miss > 0 ? 'перелёт' : 'недолёт'} ${ru(Math.abs(miss))} м.`,
    };
  },
};
