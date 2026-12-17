// Нервный импульс, вулканы и чёрная дыра.
import { line, text } from '../draw.ts';
import { ball, blend, glow } from './chem-art.ts';
import { callout, numbered } from './callout.ts';
import { conifer, fill, frame, gradient, jagged, puff, stroke, trace } from './land-art.ts';
import { noise, starfield } from './sky.ts';
import { backdrop, panel } from './themes.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene, Values } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, dot, green, red, ring, yellow, type P } from './common.ts';
import { caption } from './euclid.ts';

// ——— Нервный импульс ———

const REST = -70; // мВ
const THRESHOLD = -55;
export const MIN_STIMULUS = THRESHOLD - REST;

/** Скорость по волокну толщиной d мкм, м/с: грубые эмпирические правила. */
export const nerveSpeed = (d: number, myelin: number) => (myelin ? 6 * d : Math.sqrt(d));

/** Напряжение на мембране через ms после раздражения, мВ. */
export function membrane(ms: number, stimulus: number) {
  if (ms <= 0) return REST;
  if (stimulus < MIN_STIMULUS) return REST + stimulus * (ms < 0.4 ? ms / 0.4 : Math.exp(-(ms - 0.4) * 2));
  const path: P[] = [[0, REST], [0.5, THRESHOLD], [1, 40], [2, -80], [4, REST]];
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = path[i - 1];
    const [x1, y1] = path[i];
    if (ms <= x1) return y0 + ((y1 - y0) * (ms - x0)) / (x1 - x0);
  }
  return REST;
}

export const nerve: Scene = {
  drag: true,
  tap(view, p, x, y, first): Values | null {
    const { w, h } = view;
    const axon = h * 0.25;
    const from = w * 0.17;
    const level = Math.max(0, Math.min(30, Math.round(((axon - y) / (h * 0.18)) * 30)));
    if (first) {
      if (y > h * 0.44) return null;
      // стрелка раздражения — тянуть; клетка — ударить; волокно — снять или надеть миелин
      if (Math.abs(x - from - 2) < 26 && y < axon - 8) return { grab: 1 };
      if (x < from + 2) return { grab: 0, run: 1 };
      return { grab: 0, myelin: p.myelin ? 0 : 1 };
    }
    return p.grab === 1 ? { stim: level } : null;
  },
  section: 'Биология',
  nav: 'Нервный импульс',
  title: 'Как сигнал бежит по нерву',
  subtitle: 'Слабое раздражение затухает. Выше порога нерв выдаёт импульс всегда одной и той же высоты, и тот бежит до конца волокна.',
  params: [
    { key: 'stim', label: 'Сила раздражения', unit: 'мВ', color: RED, min: 0, max: 30, step: 1, value: 20 },
    { key: 'd', label: 'Толщина волокна', unit: 'мкм', color: GREEN, min: 1, max: 20, step: 1, value: 10 },
    { key: 'myelin', label: 'Миелиновая оболочка: 0 нет, 1 есть', unit: '', color: BLUE, min: 0, max: 1, step: 1, value: 1 },
  ],
  legend: [[RED, 'раздражение'], [YELLOW, 'импульс'], [BLUE, 'миелин'], [PURPLE, 'порог']],

  makeTask() {
    const d = pick([2, 4, 5, 8, 10, 16, 20]);
    const target = +(1000 / nerveSpeed(d, 1)).toFixed(1);
    return {
      text: `Сигнал должен пройти 1 м по волокну с миелином за ${ru(target)} мс. Подбери толщину и силу раздражения.`,
      fixed: { myelin: 1 },
      target,
      hint: `v\\approx 6\\cdot ${green('d')},\\quad t=\\dfrac{1\\,\\text{м}}{v},\\quad \\text{порог: }${red('15')}\\,\\text{мВ}`,
    };
  },

  formulas(p, task) {
    const law = p.myelin ? `v\\approx 6\\cdot ${green('d')}\\;\\text{м/с}` : `v\\approx\\sqrt{${green('d')}}\\;\\text{м/с}`;
    if (task) return [law];
    const v = nerveSpeed(p.d, p.myelin);
    return [law, `v=${yellow(n(v, 1))}\\,\\text{м/с}`, `\\text{1 м за }${yellow(n(1000 / v, 1))}\\,\\text{мс}`];
  },

  duration: () => 8,

  draw(view, p, t) {
    const { w, h } = view;
    const c = view.ctx;
    const fires = p.stim >= MIN_STIMULUS;
    const axon = h * 0.25;
    const from = w * 0.17;
    const till = w - 46;
    const thick = 7 + p.d * 0.7;
    const travel = 1 + 6 * Math.min(1, Math.sqrt(1 / nerveSpeed(p.d, p.myelin)));
    const k = Math.min(1, t / travel);
    backdrop(view, '#170f1f', '#0a070f', '#ff9ac2');
    frame(view);
    for (let i = 0; i < 60; i++) glow(view, [noise(i) * w, noise(i + 90) * h * 0.45], 4 + noise(i + 7) * 9, '#7a5a9a', 0.18);
    // тело клетки: ветвящиеся отростки и ядро
    const soma: P = [from - 24, axon];
    const branch = (a: number, len: number, width: number, x: number, y: number, deep: number) => {
      const end: P = [x + Math.cos(a) * len, y + Math.sin(a) * len];
      stroke(view, [[x, y], [x + Math.cos(a + 0.25) * len * 0.5, y + Math.sin(a + 0.25) * len * 0.5], end], '#d9a577', width);
      if (deep) for (const turn of [-0.55, 0.5]) branch(a + turn, len * 0.62, width * 0.6, ...end, deep - 1);
    };
    const reach = Math.min(30, w * 0.055);
    for (let i = 0; i < 6; i++) branch(Math.PI * (0.52 + i * 0.19), reach, 4.5, soma[0], soma[1], 1);
    glow(view, soma, 34, '#ffc08a', 0.35);
    ball(view, soma, 19, '#d9a577');
    ball(view, soma, 8, '#8a5a8a');
    // аксон и окончания
    const tube = (x0: number, x1: number, size: number, color: string, dark: string) => {
      c.fillStyle = gradient(view, 0, axon - size / 2, 0, axon + size / 2, [[0, color], [0.45, color], [1, dark]]);
      c.beginPath();
      c.roundRect(x0, axon - size / 2, Math.max(1, x1 - x0), size, size / 2);
      c.fill();
      line(view, x0 + size / 2, axon - size * 0.26, x1 - size / 2, axon - size * 0.26, 'rgba(255,255,255,0.3)', Math.max(1, size * 0.12));
    };
    tube(soma[0] + 14, till, thick, '#e8b88a', '#8a5f45');
    for (const dy of [-22, 0, 22]) {
      stroke(view, [[till - 6, axon], [till + 14, axon + dy * 0.6], [till + 28, axon + dy]], '#d9a577', 3);
      ball(view, [till + 30, axon + dy], 6, '#e8b88a');
    }
    const pieces = 6;
    const piece = (till - from) / pieces;
    if (p.myelin) for (let i = 0; i < pieces; i++) tube(from + i * piece + 4, from + (i + 1) * piece - 4, thick + 12, '#9fd0ff', '#2f5f9a');

    if (t > 0) {
      // с миелином импульс перепрыгивает от перехвата к перехвату
      const spot = p.myelin ? Math.floor(k * pieces) / pieces : k;
      const x = from + (till - from) * (fires ? spot : Math.min(k, 0.12));
      const fade = fires ? 1 : Math.max(0, 1 - t / 1.5);
      glow(view, [x, axon], thick + 26, '#ffd97a', 0.75 * fade);
      glow(view, [x, axon], thick + 6, '#ffffff', 0.9 * fade);
      if (fires && k < 1) {
        // ионы натрия входят внутрь там, где открылись каналы
        for (let i = 0; i < 10; i++) {
          const q = (t * 3 + i / 10) % 1;
          const side = i % 2 ? 1 : -1;
          dot(view, [x + (noise(i + 4) - 0.5) * 26, axon + side * (thick / 2 + 22) * (1 - q)], 2.2, '#7cffb2', q);
        }
        if (p.myelin && spot > 0) {
          const before = from + (till - from) * (spot - 1 / pieces);
          stroke(view, [[before, axon - thick - 6], [(before + x) / 2, axon - thick - 24], [x, axon - thick - 6]], 'rgba(255,217,122,0.7)', 1.5, [4, 4]);
        }
      }
    }
    if (w >= 470) text(view, 'Нажми на клетку — пойдёт импульс; на волокно — миелин', w / 2, 20, 'rgba(255,255,255,0.55)');
    const rise = 20 + p.stim * 1.4;
    line(view, from + 2, axon - rise - thick, from + 2, axon - thick, RED, 2);
    ball(view, [from + 2, axon - rise - thick], 5, '#ff6b5a');
    fill(view, [[from - 3, axon - thick - 8], [from + 7, axon - thick - 8], [from + 2, axon - thick]], RED);
    text(view, `+${p.stim} мВ`, from + 34, axon - rise - thick + 4, RED, 'left');
    line(view, from, axon + thick + 22, till, axon + thick + 22, 'rgba(255,255,255,0.35)');
    for (const x of [from, till]) line(view, x, axon + thick + 17, x, axon + thick + 27, 'rgba(255,255,255,0.35)');
    text(view, '1 м', from + (till - from) * 0.36, axon + thick + 38);

    // подписи частей нейрона
    const lift = axon - thick / 2 - 6;
    const parts = [
      { name: 'дендриты', tip: [soma[0] - 12, soma[1] - 24] as P, at: [6, axon - 46] as P, align: 'left' as const },
      { name: 'тело клетки и ядро', tip: [soma[0], soma[1] + 8] as P, at: [6, axon + 58] as P, align: 'left' as const },
      p.myelin
        ? { name: w < 470 ? 'миелин' : 'миелиновая оболочка', tip: [from + piece * 2.6, axon + thick / 2 + 5] as P, at: [from + piece * 3.5, axon + 58] as P }
        : { name: 'аксон', tip: [from + piece * 1.5, axon + thick / 2] as P, at: [from + piece * 1.7, axon + 58] as P },
      ...(p.myelin ? [{ name: 'перехват Ранвье', tip: [from + piece * 3, axon - thick / 2] as P, at: [from + piece * 3.2, lift - 30] as P }] : []),
      { name: 'окончания аксона', tip: [till + 30, axon - 22] as P, at: [w - 6, axon - 48] as P, align: 'right' as const },
    ];
    if (w < 470) numbered(view, parts, axon + 62);
    else for (const label of parts) callout(view, label);

    // напряжение на мембране в начале волокна
    const left = 44;
    const right = w - 16;
    // на узком экране над графиком стоит список частей нейрона
    const top = w < 470 ? Math.max(h * 0.5, axon + 122) : h * 0.5;
    const base = h - 58;
    const y = (mv: number) => base - ((mv + 90) / 130) * (base - top);
    panel(view, 8, top - 26, w - 16, base - top + 48, '#ff9ac2', 0.06);
    for (const mv of [REST, THRESHOLD, 0, 40]) {
      line(view, left, y(mv), right, y(mv), mv === THRESHOLD ? PURPLE : 'rgba(255,255,255,0.1)', 1, mv === THRESHOLD ? [5, 5] : []);
      text(view, `${mv}`, left - 6, y(mv) + 4, undefined, 'right');
    }
    text(view, 'мВ', left, top - 10, undefined, 'left');
    text(view, 'мс', right, base + 16, undefined, 'right');
    for (let ms = 0; ms <= 5; ms++) text(view, `${ms}`, left + ((right - left - 24) * ms) / 5, base + 16);
    const shown = t > 0 ? Math.min(5, t) : 5;
    const points: P[] = [];
    for (let ms = 0; ms <= shown + 1e-9; ms += 0.05) points.push([left + ((right - left - 24) * ms) / 5, y(membrane(ms, p.stim))]);
    stroke(view, points, 'rgba(255,217,122,0.25)', 7);
    stroke(view, points, YELLOW, 2.2);
    c.restore();
    caption(view, !fires ? 'Ниже порога: импульса нет' : t >= travel ? `Дошёл: 1 м за ${ru(1000 / nerveSpeed(p.d, p.myelin))} мс` : 'Порог пройден: импульс пошёл');
  },

  judge(p, task) {
    if (p.stim < MIN_STIMULUS) return { ok: false, message: 'Импульса нет: раздражение ниже порога.' };
    const got = 1000 / nerveSpeed(p.d, p.myelin);
    if (Math.abs(got - task.target) < 0.06) return { ok: true, message: `Верно: 1 м за ${ru(got)} мс.` };
    return { ok: false, message: `Получилось ${ru(got)} мс. ${got > task.target ? 'Нужно волокно толще.' : 'Нужно волокно тоньше.'}` };
  },
};

// ——— Вулканы ———

/** 1 — лава изливается, 2 — взрывы вперемежку с лавой, 3 — мощный взрыв. */
export const eruption = (silica: number, gas: number) => (silica < 55 && gas < 4 ? 1 : silica >= 65 && gas >= 3 ? 3 : 2);

export const rock = (silica: number) => (silica < 55 ? 'базальт' : silica < 65 ? 'андезит' : 'риолит');
const KIND = ['лава спокойно изливается', 'взрывы вперемежку с лавой', 'мощный взрыв и столб пепла'];

export const volcano: Scene = {
  drag: true,
  tap(view, p, x, y, first): Values | null {
    const { w, h } = view;
    if (first) {
      // гора — извержение; недра — менять состав магмы
      if (y < h * 0.74) return { grab: 0, run: 1 };
      return { grab: 1, gx: x, gy: y, gs: p.si, gg: p.gas };
    }
    if (p.grab !== 1) return null;
    return {
      si: Math.max(45, Math.min(75, Math.round(p.gs + ((x - p.gx) / w) * 45))),
      gas: Math.max(0.5, Math.min(6, Math.round((p.gg + ((p.gy - y) / h) * 14) * 2) / 2)),
    };
  },
  alive: true,
  section: 'Земля',
  nav: 'Вулкан',
  title: 'Почему вулканы извергаются по-разному',
  subtitle: 'Жидкая магма отпускает газ легко и течёт рекой. В густой газ застревает, копит давление и взрывает гору.',
  params: [
    { key: 'si', label: 'Кремнезём в магме', unit: '%', color: PURPLE, min: 45, max: 75, step: 1, value: 50 },
    { key: 'gas', label: 'Газ в магме', unit: '%', color: BLUE, min: 0.5, max: 6, step: 0.5, value: 1 },
    { key: 'ans', label: 'Твой ответ: 1 излияние, 2 смешанное, 3 взрыв', unit: '', color: RED, min: 1, max: 3, step: 1, value: 1, taskOnly: true },
  ],
  legend: [[RED, 'лава и магма'], [BLUE, 'пузыри газа'], ['#9a938c', 'пепел']],

  makeTask() {
    const [si, gas] = pick([[48, 1], [50, 2], [58, 2], [60, 4], [52, 5], [68, 1], [70, 5], [73, 4]]);
    return {
      text: `В магме ${si}% кремнезёма и ${ru(gas)}% газа. Каким будет извержение?`,
      fixed: { si, gas },
      target: eruption(si, gas),
      hint: `\\begin{gathered}\\text{кремнезёма меньше 55\\%, газа меньше 4\\%: }1\\\\\\text{кремнезёма от 65\\%, газа от 3\\%: }3\\\\\\text{иначе: }2\\end{gathered}`,
    };
  },

  formulas(p, task) {
    const law = `\\text{больше кремнезёма — гуще магма}`;
    if (task) return [law];
    return [law, `\\text{${rock(p.si)}, }${green(p.si)}\\%\\,\\text{кремнезёма}`];
  },

  duration: () => 7,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    const c = view.ctx;
    const hidden = task !== null && t < 7;
    const kind = hidden ? 0 : eruption(p.si, p.gas);
    const live = t > 0 && !hidden;
    const grow = live ? Math.min(1, t / 4) : 0;
    const ash = live && kind > 1 ? grow * (kind === 3 ? 1 : 0.45) : 0;
    const ground = h * 0.74;
    const mid = w / 2;
    // щит низкий и широкий, конус из густой лавы — крутой
    const half = Math.min(w * 0.5, h * (p.si < 55 ? 0.95 : p.si < 65 ? 0.62 : 0.5));
    const tall = h * (p.si < 55 ? 0.22 : p.si < 65 ? 0.35 : 0.4);
    const top = ground - tall;
    const mouth = Math.max(10, half * (p.si < 55 ? 0.09 : 0.11));
    frame(view);
    c.fillStyle = gradient(view, 0, 0, 0, ground, [[0, blend('#0d1430', '#14101a', ash)], [0.55, blend('#35406e', '#3a2a30', ash)], [1, blend('#e28a5e', '#a8462a', ash)]]);
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) dot(view, [noise(i) * w, noise(i + 77) * h * 0.3], 0.8, '#ffffff', (0.3 + 0.3 * Math.sin(clock * 2 + i)) * (1 - ash));
    fill(view, jagged([[0, ground], [0, ground - h * 0.1], [w * 0.16, ground - h * 0.17], [w * 0.3, ground - h * 0.06], [w * 0.62, ground - h * 0.08], [w * 0.82, ground - h * 0.2], [w, ground - h * 0.12], [w, ground]], h * 0.035, 5), blend('#2a2a4a', '#241a20', ash));

    // склоны вулкана
    const side = (dir: number): P[] => jagged([[mid + dir * mouth, top], [mid + dir * (mouth + (half - mouth) * 0.3), top + tall * 0.44], [mid + dir * (mouth + (half - mouth) * 0.62), top + tall * 0.77], [mid + dir * half, ground]], tall * 0.06, dir > 0 ? 40 : 80, 7);
    const left = side(-1);
    const right = side(1);
    const body: P[] = [...[...left].reverse(), [mid - mouth * 0.4, top + 9], [mid + mouth * 0.4, top + 11], ...right];
    fill(view, body, gradient(view, 0, top, 0, ground, [[0, '#3d2a26'], [0.5, '#5a3d2e'], [1, '#3f3a2c']]));
    c.save();
    trace(view, body);
    c.clip();
    // слои старых извержений: лава и пепел
    for (let i = 1; i < 9; i++) {
      const y = top + i * tall * 0.17;
      stroke(view, jagged([[mid - half, y + tall * 0.55], [mid, y - tall * 0.06], [mid + half, y + tall * 0.55]], 5, i * 13, 9), i % 2 ? 'rgba(180,110,80,0.28)' : 'rgba(20,12,10,0.35)', i % 2 ? 4 : 7);
    }
    fill(view, [[mid, top], [mid + half, ground], [mid + half * 0.28, ground]], 'rgba(10,6,14,0.32)');
    c.restore();
    stroke(view, left, 'rgba(255,190,140,0.55)', 1.5);
    stroke(view, right, 'rgba(255,190,140,0.2)', 1.5);

    // земля в разрезе
    c.fillStyle = gradient(view, 0, ground, 0, h, [[0, '#4a382a'], [0.35, '#33241c'], [1, '#1c1310']]);
    c.fillRect(0, ground, w, h - ground);
    for (let i = 0; i < 4; i++) stroke(view, jagged([[0, ground + 10 + i * h * 0.055], [w * 0.5, ground + 16 + i * h * 0.062], [w, ground + 8 + i * h * 0.055]], 9, i * 31, 14), i % 2 ? 'rgba(140,100,70,0.35)' : 'rgba(0,0,0,0.35)', 3);
    stroke(view, [[0, ground], [w, ground]], '#5f7a3e', 3);
    for (let i = 0; i < 26; i++) {
      const x = noise(i + 210) * w;
      if (Math.abs(x - mid) > half * 0.86) conifer(view, x, ground + 2, 12 + noise(i + 220) * 14, '#1f3d2c');
    }
    for (const x of [w * 0.07, w * 0.11, w * 0.91]) {
      if (Math.abs(x - mid) < half * 0.9) continue;
      c.fillStyle = '#c9b393';
      c.fillRect(x - 6, ground - 8, 12, 9);
      fill(view, [[x - 8, ground - 8], [x, ground - 16], [x + 8, ground - 8]], '#8a3b2c');
      c.fillStyle = '#ffd97a';
      c.fillRect(x - 2, ground - 5, 3, 3);
    }

    // очаг магмы и жерло
    const chamber: P = [mid, h * 0.89];
    const wideR = Math.min(w * 0.24, 130);
    glow(view, chamber, wideR * 1.5, '#ff6a1f', 0.45);
    c.fillStyle = gradient(view, 0, chamber[1] - h * 0.07, 0, chamber[1] + h * 0.07, [[0, '#ff8a2a'], [0.5, '#d8431a'], [1, '#7a1c0c']]);
    c.beginPath();
    c.ellipse(chamber[0], chamber[1], wideR, h * 0.065, 0, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 14; i++) {
      const a = clock * (0.25 + noise(i) * 0.3) * (i % 2 ? 1 : -1) + noise(i + 3) * 6.28;
      glow(view, [chamber[0] + Math.cos(a) * wideR * 0.7 * noise(i + 9), chamber[1] + Math.sin(a) * h * 0.04], 6 + noise(i + 5) * 8, '#ffd27a', 0.6);
    }
    const pipe = (y: number) => mid + Math.sin(y * 0.055) * 4;
    const channel: P[] = [];
    for (let y = chamber[1] - h * 0.055; y > top + 8; y -= 8) channel.push([pipe(y), y]);
    channel.push([mid, top + 8]);
    stroke(view, channel, 'rgba(255,100,30,0.35)', mouth * 1.5);
    stroke(view, channel, '#e8561c', mouth * 0.8);
    stroke(view, channel, '#ffb13d', mouth * 0.3);
    const bubbles = Math.round(p.gas * 4);
    for (let i = 0; i < bubbles; i++) {
      const k = (clock * (p.si < 55 ? 0.3 : 0.11) + i / bubbles) % 1;
      const y = chamber[1] - k * (chamber[1] - top - 14);
      ball(view, [pipe(y) + Math.sin(i * 7) * mouth * 0.2, y], 1.5 + k * 2.8, '#bfe4ff');
    }
    glow(view, [mid, top + 4], mouth * 3 + Math.sin(clock * 5) * 3, '#ff7a2f', 0.75);

    // пока тихо — лёгкий дымок
    if (!live) {
      for (let i = 0; i < 8; i++) {
        const k = (clock * 0.09 + i / 8) % 1;
        puff(view, [mid + k * k * w * 0.12 + Math.sin(i * 3 + clock) * 4, top - 4 - k * h * 0.22], 6 + k * 18, '#d8d4de', '#8a8494', 0.55 * (1 - k));
      }
    } else {
      const flow = (points: P[], reach: number, width: number) => {
        const part = points.slice(0, Math.max(2, Math.round(points.length * reach))).map(([x, y]): P => [x, y + 2]);
        stroke(view, part, 'rgba(255,110,20,0.35)', width * 2.6);
        stroke(view, part, '#ff5a14', width);
        stroke(view, part, '#ffd24a', width * 0.4, [10, 9], -clock * (p.si < 55 ? 26 : 8));
        glow(view, part[part.length - 1], width * 2.4, '#ff7a2f', 0.8);
      };
      if (kind < 3) {
        const reach = grow * (p.si < 55 ? 1 : p.si < 65 ? 0.62 : 0.35);
        flow(left, reach, p.si < 55 ? 6 : 9);
        flow(right, reach * 0.82, p.si < 55 ? 5 : 8);
        // фонтан лавы
        for (let i = 0; i < (kind === 1 ? 46 : 30); i++) {
          const k = (clock * (0.7 + noise(i) * 0.5) + noise(i + 11)) % 1;
          const x = mid + (noise(i + 22) - 0.5) * k * half * (kind === 1 ? 0.5 : 0.9);
          const y = top - (noise(i + 33) * 0.6 + 0.4) * tall * (kind === 1 ? 0.55 : 0.7) * 4 * k * (1 - k) * grow;
          glow(view, [x, y], 5, '#ff7a2f', 0.8);
          dot(view, [x, y], 2.4 * (1 - k * 0.5), '#ffe08a');
        }
      }
      if (kind > 1) {
        const big = kind === 3;
        const height = (big ? top - h * 0.1 : top * 0.42) * grow;
        // столб пепла: клубы растут с высотой и расходятся зонтиком
        const count = big ? 150 : 46;
        const scale = Math.min(1.4, Math.max(0.7, h / 360));
        for (let i = 0; i < count; i++) {
          const k = (clock * (big ? 0.16 : 0.12) + i / count) % 1;
          const umbrella = big ? Math.max(0, k - 0.66) * 2.4 : 0;
          const x = mid + Math.sin(i * 12.9) * (mouth * 0.6 + k * half * (big ? 0.3 : 0.18) + umbrella * w * 0.3);
          const y = top - Math.min(k, 0.82) * height * 1.2 + Math.cos(i * 4.1) * 8;
          puff(view, [x, y], ((big ? 11 : 8) + k * (big ? 30 : 20) * grow) * scale, blend('#c8bcb4', '#8f8890', k), blend('#4a3f42', '#2e2a34', k), 0.92 * (1 - Math.max(0, k - 0.8) * 4));
        }
        glow(view, [mid, top - height * 0.12], mouth * 4, '#ff7a2f', 0.6);
        // раскалённые бомбы по дугам
        for (let i = 0; i < (big ? 18 : 8); i++) {
          const k = (clock * (0.45 + noise(i) * 0.3) + noise(i + 90)) % 1;
          const dir = noise(i + 91) - 0.5;
          const path = (q: number): P => [mid + dir * q * half * 1.7, top - (0.45 + noise(i + 92) * 0.55) * tall * 4 * q * (1 - q * 0.82) * grow];
          stroke(view, [path(Math.max(0, k - 0.08)), path(k)], 'rgba(255,140,50,0.7)', 2);
          dot(view, path(k), 2.6, '#ffd24a');
        }
        if (big) {
          // раскалённая туча катится по склону
          for (const slope of [left, right]) {
            for (let i = 0; i < 44; i++) {
              const k = ((clock * 0.14 + i / 44) % 1) * grow;
              const q = slope[Math.floor(k * (slope.length - 1))];
              puff(view, [q[0] + Math.sin(i * 5.3) * 6, q[1] + 1 - noise(i + 130) * k * 12], 4 + k * 13 + noise(i + 140) * 4, '#998c86', '#4a3e40', 0.42 * (1 - k * 0.5));
            }
          }
          if (Math.sin(clock * 9) > 0.93) {
            const x = mid + Math.sin(Math.floor(clock * 3) * 8) * half * 0.35;
            const y = top - height * 0.75;
            stroke(view, jagged([[x, y], [x + 14, y + 26], [x - 4, y + 44], [x + 10, y + 72]], 10, Math.floor(clock * 3), 3), '#f4f0ff', 2);
            glow(view, [x, y + 30], 60, '#d8ccff', 0.45);
          }
        }
      }
    }
    if (w >= 470) text(view, 'Нажми на гору. Под землёй тяни: вбок — кремнезём, вверх — газ', w / 2, 20, 'rgba(255,255,255,0.6)');
    c.restore();
    caption(view, hidden ? 'Что случится, когда магма дойдёт до верха?' : `${rock(p.si)}: ${KIND[eruption(p.si, p.gas) - 1]}`);
  },

  judge(p, task) {
    if (p.ans === task.target) return { ok: true, message: `Верно: ${KIND[task.target - 1]}.` };
    return { ok: false, message: `Нет: здесь ${KIND[task.target - 1]}.` };
  },
};

// ——— Чёрная дыра ———

/** Радиус горизонта невращающейся чёрной дыры, км: mass в массах Солнца. */
export const horizon = (mass: number) => 2.95 * mass;

/** Свет ближе этого прицельного расстояния (в радиусах горизонта) не вырывается. */
export const CRITICAL = (3 * Math.sqrt(3)) / 2;

/** Путь луча в метрике Шварцшильда, единица длины — радиус горизонта. */
export function ray(b: number) {
  // u = 1/r; (du/dψ)² = 1/b² − u² + u³, поэтому u'' = −u + 1,5u²
  // луч приходит издалека: так угол поворота не теряет начало пути
  let psi = Math.asin(Math.min(1, b / 1000));
  let u = Math.sin(psi) / b;
  let du = Math.sqrt(Math.max(0, 1 / (b * b) - u * u + u * u * u));
  const points: P[] = [];
  const step = 0.01;
  const acc = (x: number) => -x + 1.5 * x * x;
  let captured = false;
  while (psi < 12 * Math.PI) {
    if (u > 1 / 22) points.push([-Math.cos(psi) / u, Math.sin(psi) / u]);
    const before = u;
    const k1 = du;
    const l1 = acc(u);
    const k2 = du + (step / 2) * l1;
    const l2 = acc(u + (step / 2) * k1);
    const k3 = du + (step / 2) * l2;
    const l3 = acc(u + (step / 2) * k2);
    const k4 = du + step * l3;
    const l4 = acc(u + step * k3);
    u += (step / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    du += (step / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
    psi += step;
    if (u >= 1) {
      captured = true;
      points.push([-Math.cos(psi), Math.sin(psi)]);
      break;
    }
    if (u <= 0) {
      psi -= (step * u) / (u - before); // где именно луч ушёл на бесконечность
      break;
    }
  }
  return { points, captured, bend: ((psi - Math.PI) * 180) / Math.PI };
}

const BUNDLE = [1.6, 2.2, 2.9, 3.6, 4.6, 6, 7.5];

export const blackHole: Scene = {
  drag: true,
  tap(view, _p, _x, y) {
    const unit = Math.min(view.w / 20, (view.h - 40) / 16);
    return { b: Math.max(1, Math.min(8, Math.round((((view.h - 30) / 2 - y) / unit) * 10) / 10)) };
  },
  section: 'Космос',
  nav: 'Чёрная дыра',
  title: 'Как чёрная дыра гнёт свет',
  subtitle: 'Дальний луч только поворачивает. Ближний накручивается вокруг дыры, а ещё ближе — падает под горизонт и не возвращается.',
  params: [
    { key: 'M', label: 'Масса (в массах Солнца)', unit: '', color: PURPLE, min: 3, max: 30, step: 1, value: 10 },
    { key: 'b', label: 'Прицел луча, в радиусах горизонта', unit: '', color: YELLOW, min: 1, max: 8, step: 0.1, value: 3 },
  ],
  legend: [[YELLOW, 'твой луч'], [BLUE, 'другие лучи'], [RED, 'сфера фотонов']],

  makeTask() {
    const M = pick([3, 5, 8, 12, 15, 20, 25]);
    return {
      text: `Подбери массу чёрной дыры, чтобы радиус горизонта был ${ru(horizon(M), 2)} км.`,
      fixed: { b: 3 },
      target: M,
      hint: `r_s=\\dfrac{2GM}{c^2}\\approx 2{,}95\\,\\text{км}\\cdot M`,
    };
  },

  formulas(p, task) {
    const law = `r_s=\\dfrac{2GM}{c^2}`;
    if (task) return [law];
    const { captured, bend } = ray(p.b);
    return [
      `${law}\\approx ${green(n(horizon(p.M), 1))}\\,\\text{км}`,
      captured ? `b=${yellow(n(p.b))}<2{,}6:\\ \\text{луч захвачен}` : `\\text{поворот луча: }${yellow(n(bend, 0))}^\\circ`,
    ];
  },

  duration: () => 6,

  draw(view, p, t, task) {
    const { w, h } = view;
    const c = view.ctx;
    const unit = Math.min(w / 20, (h - 40) / 16);
    const mid: P = [w / 2, (h - 30) / 2];
    const to = ([x, y]: P): P => [mid[0] + x * unit, mid[1] - y * unit];
    c.save();
    frame(view);
    c.fillStyle = '#02030a';
    c.fillRect(0, 0, w, h);
    starfield(view, t);
    // свечение у самой тени
    glow(view, mid, unit * 4.5, '#ff8a3a', 0.28);
    glow(view, mid, unit * 2, '#ffd9a0', 0.55);
    for (const b of BUNDLE) stroke(view, ray(b).points.map(to), 'rgba(124,196,255,0.4)', 1.2);
    dot(view, mid, unit, '#000000');
    ring(view, mid, unit + 3, 'rgba(255,170,80,0.35)', 6);
    ring(view, mid, unit + 1, '#ffd9a0', 2);
    c.setLineDash([5, 5]);
    ring(view, mid, 1.5 * unit, RED, 1.2);
    c.setLineDash([]);
    const mine = ray(p.b);
    const count = Math.max(2, Math.round(mine.points.length * (t > 0 ? Math.min(1, t / 6) : 1)));
    const shown = mine.points.slice(0, count).map(to);
    stroke(view, shown, 'rgba(255,217,122,0.3)', 8);
    stroke(view, shown, YELLOW, 2.5);
    glow(view, shown[shown.length - 1], 14, '#fff2c4', 0.95);
    dot(view, shown[shown.length - 1], 3.5, '#fff8e0');
    ball(view, [14, to([0, p.b])[1]], 7, '#fff0c0');
    text(view, `${ru(horizon(p.M), 1)} км`, mid[0], mid[1] + 1.5 * unit + 18, '#ffd9a0');
    text(view, 'Веди мышью вверх и вниз: меняется прицел луча', w / 2, 20, 'rgba(255,255,255,0.55)');
    c.restore();
    c.restore();
    caption(view, task ? `Масса: ${p.M} солнечных` : mine.captured ? 'Луч ушёл под горизонт' : `Луч повернул на ${ru(mine.bend, 0)}°`);
  },

  judge(p, task) {
    if (p.M === task.target) return { ok: true, message: `Верно: ${ru(horizon(p.M), 2)} км.` };
    return { ok: false, message: `Сейчас горизонт ${ru(horizon(p.M), 2)} км. ${p.M > task.target ? 'Масса велика.' : 'Масса мала.'}` };
  },
};
