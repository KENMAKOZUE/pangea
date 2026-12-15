// Общие заготовки новых тем: фон, подсказка, график, ответы.
import { line, text, type View } from '../draw.ts';
import { curve, dot, type P } from './common.ts';
import { caption } from './euclid.ts';
import { frame } from './land-art.ts';
import { backdrop, panel } from './themes.ts';

export const TAU = Math.PI * 2;
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const snap = (v: number, min: number, max: number, step: number) => clamp(+(min + Math.round((v - min) / step) * step).toFixed(4), min, max);

/** Фон со скруглёнными краями; всё дальше рисуется внутри, до finish(). */
export function stage(view: View, top: string, bottom: string, accent: string) {
  backdrop(view, top, bottom, accent);
  frame(view);
}

/** Снимает обрезку и пишет итог под картинкой. */
export function finish(view: View, s: string) {
  view.ctx.restore();
  caption(view, s);
}

/** Подсказка сверху; на узком экране она не помещается и не нужна. */
export function hint(view: View, s: string) {
  if (view.w >= 520) text(view, s, view.w / 2, 20, 'rgba(255,255,255,0.55)');
}

export const judged = (ok: boolean, yes: string, no: string) => ({ ok, message: ok ? yes : no });

export interface Rect { x: number; y: number; w: number; h: number }

/** Широкий экран — две части рядом, узкий — одна над другой. share — доля первой. */
export function split(view: View, share = 0.6): [Rect, Rect] {
  const { w, h } = view;
  const top = 28;
  const tall = h - top - 40;
  if (w < 600) {
    const first = tall * share;
    return [{ x: 8, y: top, w: w - 16, h: first - 4 }, { x: 8, y: top + first + 4, w: w - 16, h: tall - first - 4 }];
  }
  return [{ x: 12, y: top, w: (w - 36) * share, h: tall }, { x: 24 + (w - 36) * share, y: top, w: (w - 36) * (1 - share), h: tall }];
}

export interface Line { color: string; value: (x: number) => number; width?: number }

/** График в рамке. Возвращает перевод точки графика в точку холста. */
export function plot(view: View, box: Rect, lines: Line[], opt: { xmin?: number; xmax: number; ymin?: number; ymax: number; x: string; y: string; till?: number }) {
  const { xmin = 0, xmax, ymin = 0, ymax, till = xmax } = opt;
  panel(view, box.x, box.y, box.w, box.h, '#7c8cff', 0.07);
  const left = box.x + 14;
  const right = box.x + box.w - 12;
  const top = box.y + 24;
  const bottom = box.y + box.h - 22;
  const at = (x: number, y: number): P => [left + ((x - xmin) / (xmax - xmin)) * (right - left), bottom - ((y - ymin) / (ymax - ymin)) * (bottom - top)];
  line(view, left, bottom, right, bottom, 'rgba(255,255,255,0.3)');
  line(view, left, bottom, left, top, 'rgba(255,255,255,0.3)');
  text(view, opt.y, box.x + 12, box.y + 16, '#c9d2e8', 'left');
  text(view, opt.x, right, box.y + box.h - 7, '#c9d2e8', 'right');
  for (const l of lines) {
    const points: P[] = [];
    for (let i = 0; i <= 160; i++) {
      const x = xmin + ((Math.max(xmin, till) - xmin) * i) / 160;
      points.push(at(x, clamp(l.value(x), ymin, ymax)));
    }
    curve(view, points, l.color, l.width ?? 2);
  }
  return at;
}

/** Светящаяся точка на графике. */
export function mark(view: View, at: P, color: string) {
  dot(view, at, 8, color, 0.28);
  dot(view, at, 4, color);
}
