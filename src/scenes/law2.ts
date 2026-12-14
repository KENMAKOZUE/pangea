import { C } from '../colors.ts';
import { arrow, box, follow, graph, line, offscreen, strobe, text } from '../draw.ts';
import { G, acceleration, pushed } from '../physics.ts';
import { A, F, M, MU, n, ru, pick } from '../tex.ts';
import type { Scene } from '../types.ts';

const LENGTH = 16;
const TOLERANCE = 0.4;
const T_TASK = 4;
const REF_MASS = 1;

export const law2: Scene = {
  section: 'Механика',
  nav: 'II · F = ma',
  title: 'Второй закон: сила, масса, ускорение',
  subtitle: 'Ускорение прямо пропорционально силе и обратно пропорционально массе. Чем больше масса, тем больше инерция.',
  params: [
    { key: 'F', label: 'Сила F', unit: 'Н', color: C.force, min: 0, max: 40, step: 0.5, value: 12 },
    { key: 'm', label: 'Масса m', unit: 'кг', color: C.mass, min: 1, max: 20, step: 0.5, value: 4 },
    { key: 'mu', label: 'Трение μ', unit: '', color: C.friction, min: 0, max: 0.5, step: 0.01, value: 0 },
  ],
  legend: [[C.force, 'сила'], [C.mass, 'масса'], [C.accel, 'ускорение'], [C.friction, 'трение']],

  makeTask() {
    const answer = pick([4, 5, 6, 7, 8]);
    const m = 5;
    const d = (answer * T_TASK * T_TASK) / (2 * m);
    return {
      text: `Доставь груз ${m} кг: ровно за ${T_TASK} с он должен оказаться в круге на отметке ${ru(d)} м. Трения нет. Подбери силу.`,
      fixed: { m, mu: 0 },
      target: d,
      hint: `${F('F')}=${M('m')}${A('a')},\\quad ${A('a')}=\\dfrac{2s}{t^2}`,
    };
  },

  formulas(p, task) {
    if (task) {
      return [
        `s=\\dfrac{${A('a')}\\,t^2}{2},\\quad ${A('a')}=\\dfrac{${F('F')}}{${M('m')}}`,
        `${n(task.target)}=\\dfrac{${F('?')}}{${M(n(p.m))}}\\cdot\\dfrac{${T_TASK}^2}{2}`,
      ];
    }
    const a = acceleration(p.F, p.m, p.mu);
    if (p.mu === 0) {
      return [`${F('F')}=${M('m')}\\,${A('a')}`, `${A('a')}=\\dfrac{${F(n(p.F))}}{${M(n(p.m))}}=${A(n(a, 2))}\\,\\text{м/с}^2`];
    }
    return [
      `${F('F')}-${MU('\\mu')}${M('m')}g=${M('m')}\\,${A('a')}`,
      a > 0
        ? `${A('a')}=\\dfrac{${F(n(p.F))}-${MU(n(p.mu, 2))}\\cdot${M(n(p.m))}\\cdot 9{,}81}{${M(n(p.m))}}=${A(n(a, 2))}`
        : `${F(n(p.F))}\\le${MU(n(p.mu * p.m * G))}\\;\\Rightarrow\\;${A('a')}=0`,
    ];
  },

  duration(p, task) {
    if (task) return T_TASK;
    const a = acceleration(p.F, p.m, p.mu);
    return a > 0 ? 8 : 2;
  },

  draw(view, p, t, task) {
    const { w, h } = view;
    const pad = Math.min(70, w * 0.12);
    const ppm = (w - pad * 2) / LENGTH;
    // камера следит за твоим кубом, эталон может уехать вперёд
    const cam = follow(pushed(p.F, p.m, p.mu, t).x, LENGTH);
    const px = (x: number) => pad + (x - cam) * ppm;
    const lanes = task
      ? [{ m: p.m, y: h * 0.42, ghost: false }]
      : [{ m: p.m, y: h * 0.25, ghost: false }, { m: REF_MASS, y: h * 0.46, ghost: true }];

    for (const lane of lanes) {
      const now = pushed(p.F, lane.m, p.mu, t);
      const size = 22 + lane.m * 1.5;
      const x = px(now.x);
      line(view, 0, lane.y, w, lane.y, C.dim);
      strobe(view, t, 0.5, lane.y - 3, (time) => px(pushed(p.F, lane.m, p.mu, time).x));
      box(view, x, lane.y - 6, size, C.mass, `${ru(lane.m)} кг`, lane.ghost);
      if (p.F > 0) arrow(view, x + size / 2, lane.y - 6 - size / 2, 28 + p.F * 1.8, C.force, `F = ${ru(p.F)}`);
      const a = acceleration(p.F, lane.m, p.mu);
      if (!task && a > 0) arrow(view, x, lane.y - size - 16, Math.min(150, 8 + a * 6), C.accel, `a = ${ru(a)}`);
      if (p.mu > 0) arrow(view, x - size / 2, lane.y - 14, -(8 + Math.min(p.F, p.mu * lane.m * G) * 1.8), C.friction, 'Fтр');
      if (lane.ghost) offscreen(view, x, lane.y - 16, `эталон ${ru(now.x, 0)} м`, C.white);
      if (lane.ghost) text(view, 'эталон: та же сила, масса 1 кг', w - 12, lane.y + 18, C.dim, 'right');
    }

    const floor = lanes[lanes.length - 1].y;
    for (let x = Math.floor(cam / 4) * 4; x <= cam + LENGTH + 4; x += ppm > 20 ? 2 : 4) {
      if (px(x) > 16 && px(x) < w - 16) text(view, `${x} м`, px(x), floor + 32);
    }
    if (task) {
      const c = view.ctx;
      c.strokeStyle = C.white;
      c.setLineDash([4, 4]);
      c.beginPath();
      c.ellipse(px(task.target), floor, Math.max(12, TOLERANCE * ppm), 7, 0, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      text(view, `${ru(Math.min(t, T_TASK))} / ${T_TASK} с`, w / 2, 20, C.white);
    }

    graph(view, h * 0.64, h * 0.28, this.duration(p, task), t,
      lanes.map((lane) => ({ color: lane.ghost ? C.dim : C.velocity, value: (time: number) => pushed(p.F, lane.m, p.mu, time).v })));
  },

  judge(p, task) {
    const s = pushed(p.F, p.m, p.mu, T_TASK).x;
    const miss = s - task.target;
    const ok = Math.abs(miss) <= TOLERANCE;
    return {
      ok,
      message: ok
        ? `Доставлено: ${ru(s)} м. Ускорение было ${ru(p.F / p.m, 2)} м/с².`
        : `За ${T_TASK} с груз прошёл ${ru(s)} м — ${miss > 0 ? 'сила великовата' : 'силы не хватило'}.`,
    };
  },
};
