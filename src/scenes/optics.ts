// Тонкая линза и телескоп из двух линз.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, blue, curve, dot, green, red, vector, yellow, type P } from './common.ts';
import { caption, step } from './euclid.ts';

/** Расстояние до изображения: 1/f = 1/d + 1/d'. f = 0 — плоское стекло. */
export function image(f: number, d: number) {
  if (!f) return -d; // стекло ничего не меняет: «изображение» там же, где предмет
  return d === f ? Infinity : (f * d) / (d - f);
}

/** Луч через тонкие линзы: высота y и наклон u; lenses = [положение, фокус]. */
export function trace(x: number, y: number, u: number, lenses: [number, number][], end: number): P[] {
  const points: P[] = [[x, y]];
  for (const [at, f] of lenses) {
    y += u * (at - x);
    x = at;
    if (f) u -= y / f;
    points.push([x, y]);
  }
  points.push([end, y + u * (end - x)]);
  return points;
}

/** Часть ломаной левее границы: лучи «растут» по ходу анимации. */
function upTo(points: P[], limit: number): P[] {
  const out: P[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    if (x1 <= limit) out.push(points[i]);
    else {
      if (x1 > x0) out.push([limit, y0 + ((y1 - y0) * (limit - x0)) / (x1 - x0)]);
      break;
    }
  }
  return out;
}

/** Линза: собирающая выпуклая, рассеивающая вогнутая. */
function glass(view: View, x: number, y: number, half: number, f: number, color: string) {
  const c = view.ctx;
  const bulge = f > 0 ? 14 : f < 0 ? -9 : 0;
  const edge = f < 0 ? 13 : f > 0 ? 1 : 5;
  c.save();
  c.beginPath();
  c.moveTo(x - edge, y - half);
  c.quadraticCurveTo(x - edge - bulge, y, x - edge, y + half);
  c.lineTo(x + edge, y + half);
  c.quadraticCurveTo(x + edge + bulge, y, x + edge, y - half);
  c.closePath();
  c.globalAlpha = 0.18;
  c.fillStyle = color;
  c.fill();
  c.globalAlpha = 1;
  c.strokeStyle = color;
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
}

export const lens: Scene = {
  section: 'Волны и ток',
  nav: 'Линза',
  title: 'Линза строит изображение',
  subtitle: 'Двигай предмет и экран. Минус у фокусного расстояния — рассеивающая линза.',
  params: [
    { key: 'f', label: 'Фокусное расстояние F', unit: 'см', color: BLUE, min: -30, max: 30, step: 5, value: 15 },
    { key: 'd', label: 'До предмета d', unit: 'см', color: RED, min: 5, max: 80, step: 1, value: 40 },
    { key: 'size', label: 'Высота предмета', unit: 'см', color: RED, min: 2, max: 14, step: 1, value: 8 },
    { key: 'screen', label: 'До экрана', unit: 'см', color: GREEN, min: 5, max: 120, step: 1, value: 60 },
  ],
  legend: [[RED, 'предмет'], [BLUE, 'линза'], [YELLOW, 'лучи и изображение'], [GREEN, 'экран']],

  makeTask() {
    const [f, d] = pick([[10, 15], [10, 30], [20, 30], [15, 60], [20, 60], [30, 45]]);
    return {
      text: `Линза F = ${f} см, предмет в ${d} см. Поставь экран так, чтобы изображение стало чётким.`,
      fixed: { f, d, size: 8 },
      target: Math.round(image(f, d)),
      hint: `\\dfrac{1}{${green("d'")}}=\\dfrac{1}{${blue('F')}}-\\dfrac{1}{${red('d')}}`,
    };
  },

  formulas(p, task) {
    const law = `\\dfrac{1}{${blue('F')}}=\\dfrac{1}{${red('d')}}+\\dfrac{1}{${yellow("d'")}}`;
    if (task || !p.f) return [law];
    const di = image(p.f, p.d);
    if (di === Infinity) return [law, `d=F:\\;\\text{лучи выходят параллельно, изображения нет}`];
    return [law, `${yellow("d'")}=${yellow(n(di, 1))}\\,\\text{см}`, `\\text{увеличение}=\\dfrac{${yellow("d'")}}{${red('d')}}=${n(Math.abs(di / p.d), 2)}`];
  },

  duration: () => 3,

  draw(view, p, t) {
    const { w, h } = view;
    const cx = w * 0.42;
    const axis = (h - 30) / 2;
    const half = Math.min(h * 0.33, 130);
    const ux = Math.min((cx - 24) / 80, (w - cx - 24) / 120); // пикселей на см вдоль оси
    const uy = half / 24; // по вертикали крупнее, чтобы было видно
    const to = ([x, y]: P): P => [cx + x * ux, axis - y * uy];
    line(view, 0, axis, w, axis, '#444');
    glass(view, cx, axis, half, p.f, BLUE);
    if (p.f) {
      for (const k of [-2, -1, 1, 2]) {
        const x = cx + k * Math.abs(p.f) * ux;
        dot(view, [x, axis], 3, BLUE);
        text(view, Math.abs(k) === 1 ? 'F' : '2F', x, axis + 16, BLUE);
      }
    }
    vector(view, to([-p.d, 0]), to([-p.d, p.size]), RED, 'предмет');

    const limit = -p.d + (p.d + 120) * step(t, 0, 2.6);
    const reach = t === 0 ? 120 : limit;
    const di = image(p.f, p.d);
    // три луча из верхушки предмета: параллельно оси, через центр и через край
    for (const hit of [p.size, 0, -p.size * 0.6]) {
      const u = (hit - p.size) / p.d;
      const path = trace(-p.d, p.size, u, [[0, p.f]], 120);
      curve(view, upTo(path, reach).map(to), YELLOW, 1.6);
      // мнимое изображение: продолжения лучей назад
      if (p.f && di < 0 && reach >= 120) {
        const out = path[2];
        const slope = (out[1] - path[1][1]) / 120;
        view.ctx.setLineDash([4, 4]);
        curve(view, [to([0, path[1][1]]), to([Math.max(di, -90), path[1][1] + slope * Math.max(di, -90)])], YELLOW, 1);
        view.ctx.setLineDash([]);
      }
    }
    if (p.f && Number.isFinite(di) && reach >= Math.min(di, 100)) {
      const hi = (-p.size * di) / p.d;
      if (Math.abs(di) <= 130) {
        view.ctx.globalAlpha = di < 0 ? 0.6 : 1;
        vector(view, to([di, 0]), to([di, hi]), YELLOW);
        view.ctx.globalAlpha = 1;
      }
    }
    // экран и пятно на нём
    const sx = cx + p.screen * ux;
    line(view, sx, axis - half, sx, axis + half, GREEN, 3);
    const real = p.f > 0 && di > 0 && Number.isFinite(di);
    const blur = real ? Math.abs(p.screen - di) / di : 1;
    const sharp = real && Math.abs(p.screen - di) < 0.75;
    if (real && reach >= p.screen) {
      const centre = (-p.size * p.screen) / p.d;
      view.ctx.globalAlpha = Math.max(0.2, 1 - blur);
      line(view, sx + 5, axis - (centre + 0.5 * blur * 12) * uy, sx + 5, axis - (-0.5 * blur * 12) * uy, YELLOW, 4 + blur * 8);
      view.ctx.globalAlpha = 1;
    }
    caption(view, !p.f ? 'Плоское стекло: лучи идут прямо' : p.f < 0 || di < 0 ? 'Изображение мнимое: на экран его не поймать' : di === Infinity ? 'Лучи параллельны: изображения нет'
      : sharp ? `Чётко: перевёрнутое, в ${ru(di / p.d, 2)} раза ${di > p.d ? 'крупнее' : 'меньше'} предмета` : 'На экране размыто');
  },

  judge(p, task) {
    return Math.abs(p.screen - task.target) < 0.5
      ? { ok: true, message: `Резко! d' = ${task.target} см.` }
      : { ok: false, message: p.screen > task.target ? 'Экран слишком далеко.' : 'Экран слишком близко.' };
  },
};

export const telescope: Scene = {
  section: 'Волны и ток',
  nav: 'Телескоп',
  title: 'Телескоп из двух линз',
  subtitle: 'Свет от звезды приходит параллельным пучком. Настрой расстояние так, чтобы из окуляра он тоже вышел параллельным.',
  params: [
    { key: 'F', label: 'Фокус объектива', unit: 'см', color: BLUE, min: 30, max: 60, step: 5, value: 50 },
    { key: 'f', label: 'Фокус окуляра', unit: 'см', color: RED, min: -20, max: 20, step: 5, value: -10 },
    { key: 'gap', label: 'Расстояние между линзами', unit: 'см', color: GREEN, min: 10, max: 80, step: 1, value: 30 },
  ],
  legend: [[BLUE, 'объектив'], [RED, 'окуляр'], [YELLOW, 'свет звезды'], [GREEN, 'расстояние']],

  makeTask() {
    const [F, f] = pick([[50, -10], [60, -15], [40, -5], [50, 10], [45, 15], [55, -20]]);
    return {
      text: `Объектив ${F} см, окуляр ${f} см. Настрой расстояние, чтобы звезда была резкой.`,
      fixed: { F, f },
      target: F + f,
      hint: `${green('L')}=${blue('F_1')}+${red('F_2')}`,
    };
  },

  formulas(p, task) {
    const law = `${green('L')}=${blue('F_1')}+${red('F_2')},\\quad \\Gamma=\\dfrac{${blue('F_1')}}{|${red('F_2')}|}`;
    if (task) return [law];
    if (!p.f) return [law, `\\text{вместо окуляра плоское стекло}`];
    return [law, `${blue(p.F)}+(${red(p.f)})=${p.F + p.f}\\,\\text{см},\\;\\text{сейчас }${green(p.gap)}`,
      `\\Gamma=${yellow(n(p.F / Math.abs(p.f), 1))}\\times\\;(${p.f < 0 ? '\\text{Галилей: прямое}' : '\\text{Кеплер: перевёрнутое}'})`];
  },

  duration: () => 3,

  draw(view, p, t) {
    const { w, h } = view;
    const axis = (h - 30) / 2;
    const ux = (w - 40) / 120;
    const uy = Math.min(h * 0.3, 120) / 12;
    const x0 = 20 + 20 * ux; // объектив
    const to = ([x, y]: P): P => [x0 + x * ux, axis - y * uy];
    line(view, 0, axis, w, axis, '#444');
    glass(view, x0, axis, 9 * uy, p.F, BLUE);
    glass(view, x0 + p.gap * ux, axis, 6 * uy, p.f, RED);
    text(view, 'объектив', x0, axis + 9 * uy + 16, BLUE);
    text(view, 'окуляр', x0 + p.gap * ux, axis - 6 * uy - 8, RED);

    const tilt = 0.03; // звезда чуть выше оси
    const end = 100;
    const limit = t === 0 ? end : -20 + (end + 20) * step(t, 0, 2.6);
    let slope = 0;
    const exits: number[] = [];
    for (const y of [-5, 0, 5]) {
      const path = trace(-20, y + 20 * tilt, -tilt, [[0, p.F], [p.gap, p.f]], end);
      curve(view, upTo(path, limit).map(to), YELLOW, 1.6);
      slope = (path[3][1] - path[2][1]) / (end - p.gap);
      exits.push(slope);
    }
    const spread = Math.abs(exits[2] - exits[0]);
    const sharp = !!p.f && spread < 1e-9;
    line(view, x0, h - 56, x0 + p.gap * ux, h - 56, GREEN, 2);
    text(view, `${p.gap} см`, x0 + (p.gap * ux) / 2, h - 62, GREEN);

    // вид в окуляр: резкая точка или расплывшееся пятно
    const eye: P = [w - 52, 52];
    dot(view, eye, 36, '#0a0d14');
    const zoom = p.f ? Math.min(3, Math.abs(p.F / p.f) / 3) : 1;
    const size = Math.min(30, 2.5 + spread * 160);
    dot(view, [eye[0], eye[1] - (p.f < 0 ? 1 : p.f > 0 ? -1 : 1) * 6 * zoom], size, '#fff4c4', sharp ? 1 : Math.max(0.15, 3 / size));
    text(view, 'в окуляр', eye[0], eye[1] + 52);
    caption(view, sharp ? `Резко: увеличение в ${ru(Math.abs(p.F / p.f))} раза, ${p.f < 0 ? 'изображение прямое' : 'изображение перевёрнутое'}` : 'Звезда расплывается: подвинь окуляр');
  },

  judge(p, task) {
    return p.gap === task.target
      ? { ok: true, message: 'Звезда резкая. Примерно так настраивал трубу Галилей.' }
      : { ok: false, message: p.gap > task.target ? 'Линзы слишком далеко друг от друга.' : 'Линзы слишком близко.' };
  },
};
