// Пушка Ньютона: как из броска получается орбита.
import { C } from '../colors.ts';
import { pick, n, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, curve, dot, red, ring, vector, yellow, green, type P } from './common.ts';
import { caption } from './euclid.ts';
import { earth, moon, starfield } from './sky.ts';

const R0 = 1.3; // высота пушки в радиусах планеты
const DT = 0.004;
const MAX_STEPS = 16000;

interface Path { points: P[]; crashed: boolean }
const cache = new Map<number, Path>();

/** Траектория при скорости k (в долях круговой). GM = 1, центр планеты в нуле. */
export function launch(k: number): Path {
  let path = cache.get(k);
  if (path) return path;
  let x = 0;
  let y = R0;
  let vx = k / Math.sqrt(R0);
  let vy = 0;
  const points: P[] = [[x, y]];
  // считаем ровно один оборот (или до падения на планету)
  const turnTime = 2 * Math.PI * (R0 / (2 - k * k)) ** 1.5;
  const steps = Math.min(MAX_STEPS, Math.ceil(turnTime / DT));
  let crashed = false;
  for (let i = 0; i < steps && !crashed; i++) {
    const r3 = Math.hypot(x, y) ** 3;
    vx -= (x / r3) * DT;
    vy -= (y / r3) * DT;
    x += vx * DT;
    y += vy * DT;
    points.push([x, y]);
    crashed = Math.hypot(x, y) <= 1;
  }
  path = { points, crashed };
  cache.set(k, path);
  return path;
}

/** Самая дальняя точка орбиты в долях высоты пушки. */
const far = (k: number) => (k <= 1 ? 1 : (k * k) / (2 - k * k));

export const cannon: Scene = {
  section: 'Космос',
  nav: 'Пушка Ньютона',
  title: 'Всемирное тяготение: пушка Ньютона',
  subtitle: 'Выстрели с горы вбок. Слабо — ядро упадёт, сильнее — будет «падать мимо» планеты и выйдет на орбиту.',
  params: [{ key: 'k', label: 'Скорость, в долях круговой', unit: '×', color: YELLOW, min: 0.5, max: 1.3, step: 0.01, value: 0.8 }],
  legend: [[BLUE, 'планета'], [YELLOW, 'скорость'], [RED, 'притяжение'], [GREEN, 'цель']],

  makeTask() {
    const top = pick([1.5, 2, 2.5, 3]);
    return {
      text: `Выведи спутник на орбиту, дальняя точка которой в ${ru(top)} раза дальше от центра планеты, чем пушка.`,
      fixed: {},
      target: top,
      hint: `${yellow('k')}=\\sqrt{\\dfrac{2X}{1+X}}`,
    };
  },

  formulas(p, task) {
    const law = `${red('F')}=G\\dfrac{Mm}{r^2}`;
    if (task) return [law, `X=\\dfrac{${yellow('k')}^2}{2-${yellow('k')}^2}=${green(n(task.target))}`];
    const kind = p.k < 1 ? 'эллипс ниже пушки' : p.k === 1 ? 'окружность' : 'эллипс выше пушки';
    return [law, `v_1=\\sqrt{\\dfrac{GM}{r}},\\quad v=${yellow(n(p.k, 2))}\\,v_1`, `\\text{${kind}}`];
  },

  duration: (p) => Math.min(9, (launch(p.k).points.length * DT) / 2.2),

  draw(view, p, t, task) {
    const { w, h } = view;
    const reach = Math.max(2, far(p.k) * R0, task ? task.target * R0 : 0);
    // половина ширины орбиты — её малая полуось
    const halfWidth = p.k > 1 ? (R0 / (2 - p.k * p.k)) * Math.sqrt(1 - (p.k * p.k - 1) ** 2) : R0;
    const unit = Math.min((w - 30) / (2 * Math.max(2, halfWidth + 0.3)), (h - 60) / (R0 + reach + 0.3));
    const cy = 30 + R0 * unit;
    const to = ([x, y]: P): P => [w / 2 + x * unit, cy - y * unit];
    const centre = to([0, 0]);
    const { points, crashed } = launch(p.k);
    const shown = Math.floor((points.length - 1) * Math.min(1, t / this.duration(p, task)));

    starfield(view, t);
    earth(view, centre, unit, [centre[0] - unit * 3, centre[1] - unit * 2], t / 40);
    curve(view, [to([-0.12, 0.99]), to([0, R0]), to([0.12, 0.99])], C.dim);
    if (task) {
      view.ctx.setLineDash([5, 5]);
      ring(view, centre, task.target * R0 * unit, GREEN);
      view.ctx.setLineDash([]);
    }
    curve(view, points.slice(0, shown + 1).map(to), C.white);
    const here = points[shown];
    const r = Math.hypot(...here);
    const at = to(here);
    moon(view, at, 7, [at[0] - 40, at[1] - 30]);
    const prev = points[Math.max(0, shown - 1)];
    const next = shown === 0 ? [prev[0] + 0.001, prev[1]] : here;
    const len = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
    vector(view, at, [at[0] + ((next[0] - prev[0]) / len) * 45, at[1] - ((next[1] - prev[1]) / len) * 45], YELLOW);
    const pull = 40 / (r * r);
    vector(view, at, [at[0] - (here[0] / r) * pull, at[1] + (here[1] / r) * pull], RED);
    caption(view, crashed && shown === points.length - 1 ? 'Ядро упало на планету' : 'Притяжение всегда тянет к центру');
  },

  judge(p, task) {
    const X = far(p.k);
    return Math.abs(X - task.target) / task.target <= 0.05
      ? { ok: true, message: `Орбита получилась: дальняя точка в ${ru(X, 2)} раза выше.` }
      : { ok: false, message: launch(p.k).crashed ? 'Спутник упал.' : `Дальняя точка: ×${ru(X, 2)}, а нужно ×${ru(task.target)}.` };
  },
};
