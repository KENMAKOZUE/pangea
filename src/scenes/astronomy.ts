// Фазы Луны и затмения.
import { text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, curve, dot, red, ring, yellow, type P } from './common.ts';
import { caption } from './euclid.ts';
import { earth, moon, starfield, sun } from './sky.ts';

export const MONTH = 29.53; // синодический месяц, суток

/** Освещённая доля видимого диска в день месяца. */
export const lit = (day: number) => (1 - Math.cos((2 * Math.PI * day) / MONTH)) / 2;

export function phaseName(day: number) {
  const k = (((day / MONTH) % 1) + 1) % 1;
  if (k < 0.03 || k > 0.97) return 'Новолуние';
  if (k < 0.22) return 'Растущий серп';
  if (k < 0.28) return 'Первая четверть';
  if (k < 0.47) return 'Растущая Луна';
  if (k < 0.53) return 'Полнолуние';
  if (k < 0.72) return 'Убывающая Луна';
  if (k < 0.78) return 'Последняя четверть';
  return 'Старый серп';
}

/** Как диск выглядит с Земли (в северном полушарии растущая освещена справа). */
function face(view: View, [x, y]: P, r: number, day: number) {
  const k = (((day / MONTH) % 1) + 1) % 1;
  moon(view, [x, y], r, [x, y - 1]);
  const c = view.ctx;
  const side = k < 0.5 ? 1 : -1; // где светлая сторона
  const squeeze = Math.cos(2 * Math.PI * k); // граница света и тени — половина эллипса
  c.fillStyle = 'rgba(3,4,10,0.9)';
  c.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 40;
    c.lineTo(x - side * Math.cos(a) * r, y + Math.sin(a) * r);
  }
  for (let i = 40; i >= 0; i--) {
    const a = -Math.PI / 2 + (Math.PI * i) / 40;
    c.lineTo(x + side * squeeze * Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.fill();
}

export const phases: Scene = {
  section: 'Астрономия',
  nav: 'Фазы Луны',
  title: 'Почему Луна меняет форму',
  subtitle: 'Солнце всегда освещает половину Луны. С Земли мы видим разную часть этой половины.',
  params: [{ key: 'day', label: 'День лунного месяца', unit: '', color: YELLOW, min: 0, max: 29, step: 0.5, value: 4 }],
  legend: [[YELLOW, 'Солнце и свет'], [BLUE, 'Земля'], [GREEN, 'орбита Луны']],

  makeTask() {
    const [name, target] = pick<[string, number]>([['первую четверть', MONTH / 4], ['полнолуние', MONTH / 2], ['последнюю четверть', (MONTH * 3) / 4]]);
    return {
      text: `Найди день, когда будет ${name === 'полнолуние' ? 'полнолуние' : name.replace('первую четверть', 'первая четверть').replace('последнюю четверть', 'последняя четверть')}.`,
      fixed: {},
      target,
      hint: `\\text{весь круг Луна проходит за }29{,}5\\text{ суток}`,
    };
  },

  formulas(p, task) {
    const law = `\\text{освещено}=\\dfrac{1-\\cos\\left(2\\pi\\,${yellow('d')}/29{,}5\\right)}{2}`;
    if (task) return [law];
    return [law, `${yellow('d')}=${yellow(n(p.day))}:\\;\\text{видно }${n(lit(p.day) * 100, 0)}\\%`, `\\text{${phaseName(p.day)}}`];
  },

  duration: () => 12,

  draw(view, p, t, task) {
    const { w, h } = view;
    starfield(view, t);
    const day = (p.day + (t / 12) * MONTH) % MONTH;
    const wide = w > 560;
    const orbit = Math.min(wide ? w * 0.22 : w * 0.3, (wide ? h - 80 : h * 0.52) / 2.3);
    const home: P = wide ? [w * 0.34, (h - 30) / 2] : [w * 0.56, orbit + 26];
    // Солнце далеко слева: лучи параллельны
    sun(view, [-18, home[1]], 34);
    view.ctx.globalAlpha = 0.35;
    for (let i = -2; i <= 2; i++) curve(view, [[28, home[1] + i * orbit * 0.42], [home[0] - orbit - 22, home[1] + i * orbit * 0.42]], YELLOW, 1);
    view.ctx.globalAlpha = 1;
    ring(view, home, orbit, 'rgba(140,233,154,0.45)', 1);
    const a = Math.PI + (2 * Math.PI * day) / MONTH; // новолуние — между Землёй и Солнцем
    const at: P = [home[0] + orbit * Math.cos(a), home[1] - orbit * Math.sin(a)];
    const sunward: P = [-1e4, home[1]];
    earth(view, home, orbit * 0.22, sunward, t / 24);
    curve(view, [home, at], 'rgba(255,255,255,0.18)', 1);
    moon(view, at, Math.max(9, orbit * 0.12), sunward);

    const r = wide ? Math.min(w * 0.14, h * 0.28) : Math.min(w * 0.18, h * 0.16);
    const view2: P = wide ? [w * 0.77, (h - 30) / 2] : [w / 2, h - r - 58];
    face(view, view2, r, day);
    view.ctx.fillStyle = 'rgba(0,0,0,0.65)';
    view.ctx.fillRect(view2[0] - 66, view2[1] - r - 23, 132, 18);
    text(view, 'так видно с Земли', view2[0], view2[1] - r - 10);
    const known = !task || t >= 12;
    caption(view, known ? `День ${ru(day)} · ${phaseName(day)} · освещено ${ru(lit(day) * 100, 0)}%` : `День ${ru(day)}`);
  },

  judge(p, task) {
    return Math.abs(p.day - task.target) <= 1
      ? { ok: true, message: `Верно: ${phaseName(task.target).toLowerCase()} наступает около ${ru(task.target)} дня.` }
      : { ok: false, message: `Сейчас это «${phaseName(p.day).toLowerCase()}». Нужен другой день.` };
  },
};

/** Какое затмение получится: широта Луны beta в градусах. */
export function eclipse(full: number, beta: number): 'total' | 'partial' | null {
  const b = Math.abs(beta);
  if (full) return b <= 0.44 ? 'total' : b <= 0.96 ? 'partial' : null;
  return b <= 0.95 ? 'total' : b <= 1.47 ? 'partial' : null;
}

const NAMES = {
  solar: { total: 'Полное солнечное затмение (где-то на Земле)', partial: 'Частное солнечное затмение', none: 'Затмения нет: Луна прошла мимо Солнца' },
  lunar: { total: 'Полное лунное затмение: Луна краснеет', partial: 'Частное лунное затмение', none: 'Затмения нет: Луна прошла мимо тени' },
};

export const eclipses: Scene = {
  section: 'Астрономия',
  nav: 'Затмения',
  title: 'Солнечное и лунное затмение',
  subtitle: 'Орбита Луны наклонена на 5°, поэтому обычно тень проходит мимо. Затмение бывает, только когда Луна близко к плоскости орбиты Земли.',
  params: [
    { key: 'full', label: 'Фаза: 0 — новолуние, 1 — полнолуние', unit: '', color: BLUE, min: 0, max: 1, step: 1, value: 0 },
    { key: 'beta', label: 'Луна выше или ниже плоскости', unit: '°', color: GREEN, min: -5, max: 5, step: 0.1, value: 0.2 },
  ],
  legend: [[YELLOW, 'Солнце'], [BLUE, 'Земля'], [GREEN, 'высота Луны'], [RED, 'тень']],

  makeTask() {
    const [name, full, beta] = pick<[string, number, number]>([['полное лунное', 1, 0.4], ['частное лунное', 1, 0.7], ['частное солнечное', 0, 1.2], ['полное солнечное', 0, 0.3]]);
    return {
      text: `Устрой ${name} затмение.`,
      fixed: {},
      target: (full * 10) + (name.startsWith('полное') ? 2 : 1) + beta / 100,
      hint: `\\text{солнечное — в новолуние, лунное — в полнолуние; }|\\beta|\\text{ должно быть мало}`,
    };
  },

  formulas(p, task) {
    const law = p.full ? `\\text{лунное: }|${red('\\beta')}|<0{,}96^\\circ` : `\\text{солнечное: }|${red('\\beta')}|<1{,}47^\\circ`;
    if (task) return [`\\text{орбита Луны наклонена на }5{,}1^\\circ`];
    return [law, `${red('\\beta')}=${red(n(p.beta, 1))}^\\circ`];
  },

  duration: () => 8,

  draw(view, p, t) {
    const { w, h } = view;
    starfield(view, t);
    const full = p.full === 1;
    const kind = eclipse(p.full, p.beta);
    // сверху — схема сбоку, снизу — то, что видно
    const mid = h * 0.24;
    const earthAt: P = [w * (full ? 0.52 : 0.68), mid];
    const sunAt: P = [Math.min(50, w * 0.1), mid];
    const reach = Math.min(w * 0.22, 190);
    const moonAt: P = [earthAt[0] + (full ? reach : -reach), mid - (p.beta / 5) * h * 0.16];
    curve(view, [[0, mid], [w, mid]], 'rgba(255,255,255,0.14)', 1);
    sun(view, sunAt, Math.min(30, h * 0.07));
    const er = Math.min(24, h * 0.055);
    const mr = er * 0.42;
    const c = view.ctx;
    const [from, size, length] = full ? [earthAt, er, reach * 1.6] : [moonAt, mr, reach * 1.05];
    const drop = ((from[1] - sunAt[1]) / (from[0] - sunAt[0])) * length;
    c.fillStyle = 'rgba(255,90,80,0.22)';
    c.beginPath();
    c.moveTo(from[0], from[1] - size);
    c.lineTo(from[0] + length, from[1] + drop - size * 0.15);
    c.lineTo(from[0] + length, from[1] + drop + size * 0.15);
    c.lineTo(from[0], from[1] + size);
    c.fill();
    earth(view, earthAt, er, sunAt, t / 16);
    moon(view, moonAt, mr, sunAt);
    curve(view, [[moonAt[0], mid], moonAt], GREEN, 1.5);
    text(view, 'размеры и расстояния не в масштабе', w / 2, 14);

    // вид на небе: Луна проходит мимо Солнца или сквозь тень Земли; 1° = unit пикселей
    const unit = Math.min(h * 0.14, w / 8);
    // далеко от плоскости Луна уходит за край «окошка»: прижимаем её к краю
    const off = (deg: number) => Math.max(-1.7, Math.min(1.7, deg)) * unit;
    const sky: P = [w / 2, h * 0.68];
    const x = (t === 0 ? 0 : -2.4 + (4.8 * t) / 8) * unit;
    if (full) {
      dot(view, sky, 0.7 * unit, '#ff5a46', 0.2);
      ring(view, sky, 0.7 * unit, 'rgba(255,90,70,0.6)', 1);
      text(view, 'тень Земли', sky[0], sky[1] + 0.7 * unit + 16, RED);
      const at: P = [sky[0] + x, sky[1] - off(p.beta)];
      moon(view, at, 0.26 * unit, [at[0] - 1, at[1] - 1]);
      // часть диска внутри тени окрашивается
      c.save();
      c.beginPath();
      c.arc(sky[0], sky[1], 0.7 * unit, 0, Math.PI * 2);
      c.clip();
      dot(view, at, 0.26 * unit, '#8f2414', 0.82);
      c.restore();
    } else {
      // наблюдатель там, где Луна прикрывает Солнце лучше всего
      const seen = Math.sign(p.beta) * Math.max(0, Math.abs(p.beta) - 0.95);
      sun(view, sky, 0.26 * unit);
      dot(view, [sky[0] + x, sky[1] - off(seen)], 0.27 * unit, '#05060c');
      ring(view, [sky[0] + x, sky[1] - off(seen)], 0.27 * unit, 'rgba(255,255,255,0.25)', 1);
      if (Math.abs(p.beta) > 1.47) text(view, 'Луна проходит в стороне', sky[0], sky[1] + 0.26 * unit + 40, YELLOW);
    }
    caption(view, NAMES[full ? 'lunar' : 'solar'][kind ?? 'none']);
  },

  judge(p, task) {
    const full = task.target >= 10 ? 1 : 0;
    const want = task.target % 10 >= 2 ? 'total' : 'partial';
    const got = eclipse(p.full, p.beta);
    const name = NAMES[p.full ? 'lunar' : 'solar'][got ?? 'none'];
    return p.full === full && got === want
      ? { ok: true, message: `Получилось: ${name.toLowerCase()}.` }
      : { ok: false, message: `${name}. Нужно другое.` };
  },
};
