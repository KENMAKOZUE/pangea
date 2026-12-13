import { C } from '../colors.ts';
import { arrow, box, graph, line, offscreen, strobe, text } from '../draw.ts';
import { recoil } from '../physics.ts';
import { A, F, M, V, n, ru, pick } from '../tex.ts';
import type { Scene, Task, Values } from '../types.ts';

const TAU = 0.5; // сколько длится толчок
const T_TASK = 10;
const TOLERANCE = 0.25;
const HALF = 9; // метров от центра до края

/** Лаборатория: две тележки. Задача: космонавт (слева) бросает инструмент (вправо). */
function bodies(p: Values, task: Task | null) {
  const force = task ? (p.m2 * p.u) / TAU : p.F;
  return { force, m1: p.m1, m2: p.m2 };
}

export const law3: Scene = {
  section: 'Механика',
  nav: 'III · Пара сил',
  title: 'Третий закон: действие и противодействие',
  subtitle: 'Тела действуют друг на друга с силами, равными по величине и противоположными по направлению.',
  params: [
    { key: 'F', label: 'Сила толчка F', unit: 'Н', color: C.force, min: 20, max: 400, step: 10, value: 120 },
    { key: 'm1', label: 'Масса левого тела m₁', unit: 'кг', color: C.mass, min: 10, max: 100, step: 5, value: 30 },
    { key: 'm2', label: 'Масса правого тела m₂', unit: 'кг', color: C.mass, min: 2, max: 100, step: 1, value: 60 },
    { key: 'u', label: 'Скорость броска u', unit: 'м/с', color: C.velocity, min: 1, max: 20, step: 0.1, value: 5, taskOnly: true },
  ],
  legend: [[C.force, 'силы: всегда равны'], [C.mass, 'массы'], [C.velocity, 'скорости: зависят от массы']],

  makeTask() {
    const d = pick([3, 4, 5, 6]);
    return {
      text: `Космонавт (80 кг) завис в ${d} м от шлюза. Бросив от шлюза инструмент 4 кг, он полетит назад. С какой скоростью бросить, чтобы оказаться в шлюзе ровно через ${T_TASK} с? Толчок длится ${ru(TAU)} с.`,
      fixed: { m1: 80, m2: 4 },
      hidden: ['F'],
      target: d,
      hint: `${M('m_1')}${V('v_1')}=${M('m_2')}${V('u')},\\quad ${V('v_1')}=\\dfrac{s}{t-\\tau/2}`,
    };
  },

  formulas(p, task) {
    if (task) {
      return [
        `${M('m_1')}\\,${V('v_1')}=${M('m_2')}\\,${V('u')}`,
        `${M(n(p.m1))}\\cdot${V('v_1')}=${M(n(p.m2))}\\cdot${V('?')}`,
      ];
    }
    return [
      `${F('\\vec F_{12}')}=-${F('\\vec F_{21}')}`,
      `${A('a_1')}=\\dfrac{${F(n(p.F))}}{${M(n(p.m1))}}=${A(n(p.F / p.m1, 2))},\\quad ${A('a_2')}=\\dfrac{${F(n(p.F))}}{${M(n(p.m2))}}=${A(n(p.F / p.m2, 2))}`,
      `${M(n(p.m1))}\\cdot${V(n((p.F * TAU) / p.m1, 2))}=${M(n(p.m2))}\\cdot${V(n((p.F * TAU) / p.m2, 2))}`,
    ];
  },

  duration(_p, task) {
    if (task) return T_TASK;
    return 8;
  },

  draw(view, p, t, task) {
    const { w, h } = view;
    const { force, m1, m2 } = bodies(p, task);
    const floor = h * 0.42;
    // лаборатория отдаляется, чтобы видеть оба тела; в задаче камера держит космонавта
    const far1 = recoil(force, m1, TAU, t).x;
    const far2 = recoil(force, m2, TAU, t).x;
    const half = Math.max(HALF, (task ? far1 : Math.max(far1, far2)) * 1.4);
    const ppm = w / (half * 2);
    const size = (m: number) => 24 + Math.sqrt(m) * 4.5;
    const s1 = size(m1);
    const s2 = size(m2);
    const x1 = (time: number) => w / 2 - s1 / 2 - recoil(force, m1, TAU, time).x * ppm;
    const x2 = (time: number) => w / 2 + s2 / 2 + recoil(force, m2, TAU, time).x * ppm;

    line(view, 0, floor, w, floor, C.dim);
    line(view, w / 2, floor - 120, w / 2, floor, C.line, 1, [3, 5]);
    if (task) {
      const lock = w / 2 - s1 / 2 - task.target * ppm;
      line(view, lock, floor - 110, lock, floor, C.white, 2, [6, 5]);
      text(view, 'шлюз', lock, floor - 118, C.white);
      text(view, `${ru(Math.min(t, T_TASK))} / ${T_TASK} с`, w / 2, 20, C.white);
    }

    strobe(view, t, 0.5, floor - 3, x1);
    strobe(view, t, 0.5, floor - 3, x2);
    box(view, x1(t), floor - 6, s1, C.mass, `${m1} кг`);
    box(view, x2(t), floor - 6, s2, C.mass, `${m2} кг`);

    offscreen(view, x2(t), floor - 30, `инструмент ${ru(far2, 0)} м`, C.white);
    if (!task) text(view, `обзор: ${ru(half * 2, 0)} м`, w / 2, 20);

    const pushing = t < TAU;
    if (pushing) {
      // в задаче величину силы не подписываем, чтобы не выдавать ответ
      const len = task ? 50 : 20 + force * 0.18;
      arrow(view, x1(t), floor - 6 - Math.max(s1, s2) - 14, -len, C.force, 'F');
      arrow(view, x2(t), floor - 6 - Math.max(s1, s2) - 14, len, C.force, 'F');
    }
    if (t > 0) {
      const v1 = recoil(force, m1, TAU, t).v;
      const v2 = recoil(force, m2, TAU, t).v;
      arrow(view, x1(t), floor + 24, -Math.min(140, v1 * 16), C.velocity, `v₁ = ${ru(v1, 2)}`);
      arrow(view, x2(t), floor + 24, Math.min(140, v2 * 16), C.velocity, `v₂ = ${ru(v2, 2)}`);
    }

    graph(view, h * 0.64, h * 0.28, this.duration(p, task), t, [
      { color: C.velocity, value: (time) => recoil(force, m1, TAU, time).v },
      { color: C.white, value: (time) => recoil(force, m2, TAU, time).v },
    ]);
  },

  judge(p, task) {
    const { force, m1 } = bodies(p, task);
    const s = recoil(force, m1, TAU, T_TASK).x;
    const miss = s - task.target;
    const ok = Math.abs(miss) <= TOLERANCE;
    return {
      ok,
      message: ok
        ? `Космонавт в шлюзе! Пролетел ${ru(s, 2)} м.`
        : `За ${T_TASK} с пролетел ${ru(s, 2)} м — ${miss > 0 ? 'бросок слишком сильный' : 'не долетел'}.`,
    };
  },
};
