import { tr } from './i18n.ts';
import { C } from './colors.ts';

export interface View { ctx: CanvasRenderingContext2D; w: number; h: number }

const FONT = '12px ui-sans-serif, system-ui, sans-serif';

export function line(v: View, x1: number, y1: number, x2: number, y2: number, color: string = C.line, width = 1, dash: number[] = []) {
  const c = v.ctx;
  c.save();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.setLineDash(dash);
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  c.restore();
}

/** Шрифт, которым пишет text(): им же нужно мерить строки при переносе. */
export const textFont = () => FONT;

export function text(v: View, s: string, x: number, y: number, color: string = C.dim, align: CanvasTextAlign = 'center') {
  v.ctx.fillStyle = color;
  v.ctx.font = FONT;
  v.ctx.textAlign = align;
  v.ctx.fillText(s, x, y);
}

/** Горизонтальный вектор; длина со знаком в пикселях. */
export function arrow(v: View, x: number, y: number, len: number, color: string, label: string) {
  if (Math.abs(len) < 3) return;
  if (Math.max(x, x + len) < 0 || Math.min(x, x + len) > v.w) return; // тело за кадром
  const dir = Math.sign(len);
  const head = Math.min(9, Math.abs(len));
  line(v, x, y, x + len - dir * head, y, color, 3);
  const c = v.ctx;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x + len, y);
  c.lineTo(x + len - dir * head, y - head * 0.6);
  c.lineTo(x + len - dir * head, y + head * 0.6);
  c.fill();
  // подпись не должна обрезаться краем экрана
  c.font = FONT;
  const half = c.measureText(tr(label)).width / 2 + 2;
  text(v, label, Math.min(v.w - half, Math.max(half, x + len / 2)), y - 9, color);
}

/** Камера едет за телом, когда оно проходит 60% видимого участка. Возвращает сдвиг в метрах. */
export const follow = (x: number, visible: number) => Math.max(0, x - visible * 0.6);

/** Метка у края экрана для тела, которое осталось за кадром. */
export function offscreen(v: View, x: number, y: number, label: string, color: string) {
  if (x > v.w) text(v, `${label} →`, v.w - 8, y, color, 'right');
  else if (x < 0) text(v, `← ${label}`, 8, y, color, 'left');
}

export function box(v: View, cx: number, bottom: number, size: number, color: string, label: string, ghost = false) {
  const c = v.ctx;
  c.save();
  c.globalAlpha = ghost ? 0.45 : 1;
  c.fillStyle = '#000';
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(cx - size / 2, bottom - size, size, size, 6);
  c.fill();
  c.stroke();
  text(v, label, cx, bottom - size / 2 + 4, color);
  c.restore();
}

/** Стробоскоп: где тело было каждые dt секунд. Равные промежутки = постоянная скорость. */
export function strobe(v: View, t: number, dt: number, y: number, px: (time: number) => number) {
  v.ctx.fillStyle = C.white;
  for (let k = 0; k * dt <= t; k++) {
    const x = px(k * dt);
    if (x < -5 || x > v.w + 5) continue;
    v.ctx.beginPath();
    v.ctx.arc(x, y, 2, 0, Math.PI * 2);
    v.ctx.fill();
  }
}

export interface Series { color: string; value: (t: number) => number }

/** График v(t): пунктир — весь прогноз скрыт, рисуется только прожитое время. */
export function graph(v: View, top: number, height: number, tMax: number, t: number, series: Series[]) {
  const left = 34;
  const right = v.w - 12;
  const bottom = top + height;
  let vMax = 1;
  for (const s of series) for (let i = 0; i <= 40; i++) vMax = Math.max(vMax, Math.abs(s.value((tMax * i) / 40)));
  vMax *= 1.15;

  for (let i = 0; i <= 4; i++) {
    const x = left + ((right - left) * i) / 4;
    line(v, x, top, x, bottom);
    text(v, `${+((tMax * i) / 4).toFixed(1)}`, x, bottom + 14);
  }
  line(v, left, bottom, right, bottom, C.dim);
  line(v, left, top, left, bottom, C.dim);
  text(v, 'v, м/с', left + 6, top - 6, C.velocity, 'left');
  text(v, 't, с', right, top - 6, C.dim, 'right');
  text(v, vMax.toFixed(1), left - 5, top + 10, C.dim, 'right');
  text(v, '0', left - 5, bottom, C.dim, 'right');

  const c = v.ctx;
  const shown = Math.min(t, tMax);
  for (const s of series) {
    c.strokeStyle = s.color;
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i <= 80; i++) {
      const time = (shown * i) / 80;
      const x = left + ((right - left) * time) / tMax;
      const y = bottom - (Math.abs(s.value(time)) / vMax) * height;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
}
