// «Метод» Архимеда: площадь параболического сегмента взвешиванием полосок на рычаге.
import { C } from '../colors.ts';
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { camera, caption, shape, step } from './euclid.ts';

type P = [number, number];

const RED = C.force;
const BLUE = C.mass;
const GREEN = C.accel;
const YELLOW = C.velocity;
const paint = (color: string) => (s: string | number) => `\\textcolor{${color}}{${s}}`;
const red = paint(RED);
const blue = paint(BLUE);
const green = paint(GREEN);

const W = 6; // основание AC
const BUILD = 5; // секунд на перенос полосок

export const parabola: Scene = {
  section: 'Архимед',
  nav: 'Метод: парабола',
  title: '«Метод»: взвешиваем параболу',
  subtitle: 'Каждая полоска параболы, перевешенная в точку H, уравновешивает полоску треугольника на её месте. Значит, уравновешиваются и целые фигуры.',
  params: [
    { key: 'h', label: 'Высота параболы', unit: '', color: BLUE, min: 2, max: 5, step: 0.5, value: 3 },
    { key: 'N', label: 'Число полосок', unit: '', color: GREEN, min: 4, max: 40, step: 1, value: 16 },
    { key: 'd', label: 'Плечо точки H', unit: '× AC', color: C.velocity, min: 0.25, max: 1.5, step: 0.25, value: 1 },
    { key: 'S', label: 'Твой ответ: площадь сегмента', unit: '', color: BLUE, min: 4, max: 40, step: 1, value: 4, taskOnly: true },
  ],
  legend: [[BLUE, 'сегмент параболы'], [RED, 'треугольник AFC'], [YELLOW, 'рычаг и плечо']],

  makeTask() {
    const h = pick([2, 3, 4, 5]);
    return {
      text: `Площадь большого треугольника AFC равна ${12 * h}. Чему равна площадь параболического сегмента?`,
      fixed: { h, N: 24, d: 1 },
      hidden: ['N', 'd'],
      target: 4 * h,
      hint: `${blue('S')}\\cdot AC=${red('S_{AFC}')}\\cdot\\tfrac13 AC`,
    };
  },

  formulas(p, task) {
    const law = `${blue('S')}\\cdot AC=${red('S_{AFC}')}\\cdot\\tfrac{1}{3}AC`;
    if (task) return [law, `${blue('?')}=\\tfrac13\\cdot${red(12 * p.h)}`];
    // сумма прямоугольных полосок приближается к точной площади
    let sum = 0;
    for (let i = 0; i < p.N; i++) {
      const u = (i + 0.5) / p.N;
      sum += 4 * p.h * u * (1 - u) * (W / p.N);
    }
    return [
      law,
      `${blue('S')}=\\tfrac13 ${red('S_{AFC}')}=\\tfrac43 S_{ABC}=${blue(n(4 * p.h, 2))}`,
      `\\text{сумма ${n(p.N)} полосок: }${green(n(sum, 3))}`,
    ];
  },

  duration: () => BUILD + 2,

  draw(view, p, t, task) {
    const { h, N, d } = p;
    // по вертикали чертёж сжат: отношения площадей от этого не меняются
    const squash = 0.6;
    const cam = camera(view, -1.5 * W - 1.2, W + 0.6, -6.2 * squash, 20.5 * squash);
    const k = cam.k;
    const to = ([x, y]: P) => cam.to([x, y * squash]);
    const c = view.ctx;
    const balance = Math.sign(1 - d); // момент треугольника против момента сегмента
    const angle = balance * 0.1 * step(t, BUILD + 0.3, 1.2);
    const pivot = to([0, 0]);

    // всё, что лежит на рычаге, наклоняется вместе с ним
    c.save();
    c.translate(...pivot);
    c.rotate(angle);
    c.translate(-pivot[0], -pivot[1]);

    const A: P = [0, 0];
    const Cc: P = [W, 0];
    const F: P = [0, 4 * h];
    shape(view, [A, F, Cc].map(to), RED, 0.05);
    line(view, ...to([-1.5 * W - 0.5, 0]), ...to([W + 0.5, 0]), YELLOW, 3);

    const hang: P = [-d * W, 0];
    const bottom = -h - 0.8;
    line(view, ...to(hang), ...to([hang[0], bottom + h]), C.dim, 1);
    const width = W / N;
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N;
      const x = u * W;
      const tall = 4 * h * u * (1 - u);
      const move = step(t, (i / N) * (BUILD - 1.2), 1.2);
      // полоска треугольника остаётся на месте
      line(view, ...to([x, 0]), ...to([x, 4 * h * (1 - u)]), RED, 1);
      // полоска параболы едет под точку H
      const nx = x + (hang[0] + (x - W / 2) * 0.35 - x) * move;
      const ny = (bottom + (h - tall) / 2) * move;
      c.fillStyle = BLUE;
      c.globalAlpha = 0.65;
      const [sx, sy] = to([nx - width * 0.4 * (1 - 0.65 * move), ny + tall]);
      c.fillRect(sx, sy, width * 0.8 * (1 - 0.65 * move) * k, tall * squash * k);
      c.globalAlpha = 1;
    }
    c.strokeStyle = BLUE;
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i <= 60; i++) c.lineTo(...to([(W * i) / 60, 4 * h * (i / 60) * (1 - i / 60)]));
    c.stroke();

    text(view, 'A', to(A)[0] - 14, to(A)[1] - 6, C.white);
    text(view, 'C', to(Cc)[0] + 8, to(Cc)[1] + 16, C.white);
    text(view, 'F', to(F)[0] - 10, to(F)[1], C.white);
    text(view, 'H', to(hang)[0], to(hang)[1] - 8, YELLOW);
    text(view, 'центр тяжести', to([W / 3, 0])[0], to([0, 0])[1] + 34, C.dim);
    c.restore();

    shape(view, [pivot, [pivot[0] - 10, pivot[1] + 18], [pivot[0] + 10, pivot[1] + 18]], C.white, 0.2);
    const answer = task ? '' : ` = ${ru(4 * h, 1)}`;
    caption(view, t < BUILD ? 'Переносим полоски в точку H'
      : balance === 0 ? `Равновесие: сегмент = ⅓ треугольника${answer}` : balance > 0 ? 'Плечо мало: треугольник перевешивает' : 'Плечо велико: сегмент перевешивает');
  },

  judge(p, task) {
    return p.S === task.target
      ? { ok: true, message: `Верно: ${p.S}. Это ⅓ треугольника AFC.` }
      : { ok: false, message: p.S > task.target ? 'Многовато.' : 'Маловато.' };
  },
};
