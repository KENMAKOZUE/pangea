// Выносные подписи: линия от названия к части рисунка.
import { line, text, type View } from '../draw.ts';
import { tr } from '../i18n.ts';
import { dot, type P } from './common.ts';

export interface Callout {
  name: string;
  /** Часть рисунка, на которую показывает линия. */
  tip: P;
  /** Где стоит название: x — край подписи по align, y — середина строки. */
  at: P;
  align?: 'left' | 'center' | 'right';
  active?: boolean;
}

/** Рамка подписи на холсте: по ней же проверяется нажатие. */
export function labelBox(view: View, { name, at: [x, y], align = 'center' }: Callout) {
  view.ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
  const width = view.ctx.measureText(tr(name)).width + 12;
  const left = align === 'left' ? x : align === 'right' ? x - width : x - width / 2;
  return { left: Math.max(2, Math.min(view.w - width - 2, left)), top: y - 9, width, height: 18 };
}

export function callout(view: View, label: Callout) {
  const c = view.ctx;
  const { tip, at: [, y], active } = label;
  const box = labelBox(view, label);
  const mid = box.left + box.width / 2;
  // линия выходит из того края подписи, что ближе к части
  const from: P = tip[0] > box.left + box.width + 6 ? [box.left + box.width, y]
    : tip[0] < box.left - 6 ? [box.left, y]
    : [mid, tip[1] > y ? y + 9 : y - 9];
  line(view, ...from, ...tip, active ? '#ffd97a' : 'rgba(255,255,255,0.6)', active ? 1.6 : 1);
  dot(view, tip, active ? 3.5 : 2.5, active ? '#ffd97a' : '#ffffff');
  c.fillStyle = 'rgba(6,10,18,0.78)';
  c.beginPath();
  c.roundRect(box.left, box.top, box.width, box.height, 9);
  c.fill();
  text(view, label.name, mid, y + 4, active ? '#ffd97a' : '#eef2fa');
}

/** Узкий холст: на частях — номера, а названия списком в две колонки начиная с top. */
export function numbered(view: View, list: { name: string; tip: P; active?: boolean }[], top: number) {
  list.forEach(({ name, tip, active }, i) => {
    dot(view, tip, 8, active ? '#ffd97a' : '#0a101c', 0.85);
    text(view, String(i + 1), tip[0], tip[1] + 4, active ? '#000000' : '#ffffff');
    const x = 8 + (i % 2) * (view.w / 2);
    text(view, String(i + 1), x + 4, top + Math.floor(i / 2) * 14, '#ffd97a');
    text(view, name, x + 16, top + Math.floor(i / 2) * 14, active ? '#ffd97a' : '#dfe6f4', 'left');
  });
}
