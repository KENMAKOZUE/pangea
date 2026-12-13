// Вероятность: задача Монти Холла и игла Бюффона.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, RED, YELLOW, blue, curve, dot, green, red, yellow, type P } from './common.ts';
import { caption } from './euclid.ts';
import { noise } from './sky.ts';

/** Одна игра с k дверями: ведущий открывает все пустые, кроме одной. */
export function game(i: number, k: number) {
  const car = Math.floor(noise(i * 3) * k);
  const choice = Math.floor(noise(i * 3 + 1) * k);
  const other = car !== choice ? car : (choice + 1 + Math.floor(noise(i * 3 + 2) * (k - 1))) % k;
  return { car, choice, other };
}

export const montyHall: Scene = {
  section: 'Вероятность',
  nav: 'Монти Холл',
  title: 'Задача Монти Холла',
  subtitle: 'За одной дверью приз. Ты выбрал дверь, ведущий открыл пустые и предлагает перейти на оставшуюся. Менять?',
  params: [
    { key: 'k', label: 'Дверей', unit: '', color: YELLOW, min: 3, max: 10, step: 1, value: 3 },
    { key: 'games', label: 'Игр', unit: '', color: GREEN, min: 10, max: 2000, step: 10, value: 500 },
  ],
  legend: [[BLUE, 'если менять дверь'], [RED, 'если остаться'], [YELLOW, 'приз'], [GREEN, 'открыто ведущим']],

  makeTask() {
    const k = pick([4, 5, 10]);
    return {
      text: `Сколько должно быть дверей, чтобы смена выбора выигрывала в ${ru(((k - 1) / k) * 100, 0)}% игр?`,
      fixed: { games: 500 },
      target: k,
      hint: `P_{\\text{сменить}}=\\dfrac{${yellow('k')}-1}{${yellow('k')}}`,
    };
  },

  formulas(p, task) {
    const law = `P_{\\text{остаться}}=\\dfrac{1}{${yellow('k')}},\\quad P_{\\text{сменить}}=\\dfrac{${yellow('k')}-1}{${yellow('k')}}`;
    if (task) return [law];
    return [law, `${red(n(100 / p.k, 1))}\\%\\;\\text{против}\\;${blue(n(100 - 100 / p.k, 1))}\\%`];
  },

  duration: () => 9,

  draw(view, p, t) {
    const { w, h } = view;
    const k = p.k;
    // сверху идут показательные партии, по три секунды на каждую
    const round = Math.min(2, Math.floor(t / 3));
    const part = t - round * 3;
    const { car, choice, other } = game(round, k);
    const gap = Math.min(70, (w - 20) / k);
    const doorW = gap * 0.78;
    const doorH = Math.min(h * 0.26, doorW * 1.9);
    const left = w / 2 - (gap * k) / 2;
    for (let i = 0; i < k; i++) {
      const x = left + gap * i + (gap - doorW) / 2;
      const opened = part > 1 && i !== choice && i !== other;
      const shown = part > 2.2 || (t >= 9);
      const c = view.ctx;
      c.fillStyle = opened ? '#0d1410' : shown && i === car ? '#3a2f10' : '#3b2a1d';
      c.fillRect(x, 30, doorW, doorH);
      c.strokeStyle = opened ? GREEN : i === choice ? RED : i === other && part > 1 ? BLUE : '#777';
      c.lineWidth = i === choice || (i === other && part > 1) ? 3 : 1;
      c.strokeRect(x, 30, doorW, doorH);
      if (shown && i === car) dot(view, [x + doorW / 2, 30 + doorH / 2], doorW * 0.28, YELLOW);
      else if (!opened) dot(view, [x + doorW * 0.8, 30 + doorH / 2], 2.5, '#caa');
    }
    text(view, part < 1 ? 'твой выбор' : part < 2.2 ? 'ведущий открыл пустые' : car === other ? 'приз за другой дверью' : 'приз был у тебя', w / 2, 20);

    // внизу — доля побед по мере роста числа игр
    const top = 30 + doorH + 30;
    const bottom = h - 48;
    const px = (i: number) => 44 + ((w - 58) * i) / p.games;
    const py = (share: number) => bottom - (bottom - top) * share;
    for (const share of [0, 0.5, 1]) {
      line(view, 44, py(share), w - 14, py(share));
      text(view, `${share * 100}%`, 38, py(share) + 4, undefined, 'right');
    }
    line(view, 44, py(1 / k), w - 14, py(1 / k), RED, 1, [4, 4]);
    line(view, 44, py(1 - 1 / k), w - 14, py(1 - 1 / k), BLUE, 1, [4, 4]);
    const played = t === 0 ? 0 : Math.round(p.games * Math.min(1, t / 9));
    const stay: P[] = [];
    const swap: P[] = [];
    let stays = 0;
    for (let i = 0; i < played; i++) {
      const g = game(i, k);
      if (g.car === g.choice) stays++;
      if (i % Math.max(1, Math.floor(p.games / 300)) === 0 || i === played - 1) {
        stay.push([px(i), py(stays / (i + 1))]);
        swap.push([px(i), py(1 - stays / (i + 1))]);
      }
    }
    curve(view, stay, RED, 2);
    curve(view, swap, BLUE, 2);
    caption(view, played ? `Игр: ${played}. Остаться: ${ru((stays / played) * 100, 0)}%, сменить: ${ru((1 - stays / played) * 100, 0)}%` : 'Нажми «Запустить»');
  },

  judge(p, task) {
    return p.k === task.target
      ? { ok: true, message: `Верно: при ${p.k} дверях смена выигрывает в ${ru(100 - 100 / p.k, 0)}% игр.` }
      : { ok: false, message: `При ${p.k} дверях смена даёт ${ru(100 - 100 / p.k, 0)}%.` };
  },
};

/** Бросок иглы номер i: центр в полосах единичной ширины и угол. */
export function needle(i: number, length: number) {
  const y = noise(i * 3 + 5000) * 6;
  const a = noise(i * 3 + 5001) * Math.PI;
  const x = noise(i * 3 + 5002);
  const half = (length / 2) * Math.sin(a);
  return { x, y, a, hit: Math.floor(y - half) !== Math.floor(y + half) };
}

export const buffon: Scene = {
  section: 'Вероятность',
  nav: 'Игла Бюффона',
  title: 'Число π из случайных бросков',
  subtitle: 'Бросай иглы на пол из досок. Доля игл, пересёкших щели, выдаёт число π.',
  params: [
    { key: 'len', label: 'Длина иглы (доска = 1)', unit: '', color: RED, min: 0.2, max: 1, step: 0.1, value: 0.8 },
    { key: 'count', label: 'Бросков', unit: '', color: GREEN, min: 20, max: 3000, step: 20, value: 600 },
    { key: 'ans', label: 'Твой ответ: процент пересечений', unit: '%', color: YELLOW, min: 0, max: 100, step: 1, value: 0, taskOnly: true },
  ],
  legend: [[RED, 'пересекла щель'], [BLUE, 'не пересекла'], [YELLOW, 'оценка π']],

  makeTask() {
    const len = pick([0.4, 0.5, 0.8, 1]);
    return {
      text: `Игла длиной ${ru(len)} ширины доски. Какой процент игл пересечёт щель? Ошибка до 2 засчитывается.`,
      fixed: { len },
      target: Math.round((200 * len) / Math.PI),
      hint: `P=\\dfrac{2\\,${red('L')}}{\\pi d},\\quad d=1`,
    };
  },

  formulas(p, task) {
    const law = `P=\\dfrac{2\\,${red('L')}}{\\pi d}\\;\\Rightarrow\\;\\pi\\approx\\dfrac{2\\,${red('L')}\\cdot N}{d\\cdot N_{\\text{пересеч.}}}`;
    if (task) return [law];
    let hits = 0;
    for (let i = 0; i < p.count; i++) if (needle(i, p.len).hit) hits++;
    return [law, hits ? `\\text{после всех бросков: }\\pi\\approx ${yellow(n((2 * p.len * p.count) / hits, 3))}` : `\\text{пересечений пока нет}`];
  },

  duration: () => 8,

  draw(view, p, t, task) {
    const { w, h } = view;
    const plank = (h - 80) / 6;
    const top = 36;
    for (let k = 0; k <= 6; k++) line(view, 12, top + k * plank, w - 12, top + k * plank, '#7a5a36', 2);
    const thrown = t === 0 ? 0 : Math.round(p.count * Math.min(1, t / 8) ** 2);
    let hits = 0;
    for (let i = 0; i < thrown; i++) {
      const q = needle(i, p.len);
      if (q.hit) hits++;
      if (i < thrown - 500) continue; // на полу видны последние 500
      const x = 12 + plank / 2 + q.x * (w - 24 - plank);
      const dx = (Math.cos(q.a) * p.len * plank) / 2;
      const dy = (Math.sin(q.a) * p.len * plank) / 2;
      const y = top + q.y * plank;
      line(view, x - dx, y - dy, x + dx, y + dy, q.hit ? RED : BLUE, 1.4);
    }
    const known = !task || t >= 8;
    text(view, hits && known ? `π ≈ ${ru((2 * p.len * thrown) / hits, 3)}` : 'π ≈ ?', w - 16, 22, YELLOW, 'right');
    caption(view, thrown ? `Брошено ${thrown}, пересекли щель ${hits} (${ru((hits / thrown) * 100, 1)}%)` : 'Нажми «Запустить»');
  },

  judge(p, task) {
    return Math.abs(p.ans - task.target) <= 2
      ? { ok: true, message: `Верно: около ${task.target}%.` }
      : { ok: false, message: `Правильный ответ около ${task.target}%.` };
  },
};
