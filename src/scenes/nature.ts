// Нервный импульс, вулканы и чёрная дыра.
import { line, text } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { BLUE, GREEN, PURPLE, RED, YELLOW, blue, curve, dot, green, red, ring, yellow, type P } from './common.ts';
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
    const fires = p.stim >= MIN_STIMULUS;
    const axon = h * 0.26;
    const from = w * 0.14;
    const till = w - 20;
    const thick = 6 + p.d * 0.8;
    // тело клетки с отростками
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.55 + i * 0.18);
      line(view, from - 16, axon, from - 16 + Math.cos(a) * 34, axon + Math.sin(a) * 34, '#c9a77a', 3);
    }
    dot(view, [from - 16, axon], 16, '#c9a77a');
    dot(view, [from - 16, axon], 6, '#6b4f35');
    line(view, from, axon, till, axon, '#8c7355', thick);
    if (p.myelin) {
      const piece = (till - from) / 7;
      for (let i = 0; i < 7; i++) line(view, from + i * piece + 4, axon, from + (i + 1) * piece - 4, axon, BLUE, thick + 8);
    }
    // где импульс сейчас: путь занимает тем меньше экранного времени, чем быстрее волокно
    const travel = 1 + 6 * Math.min(1, Math.sqrt(1 / nerveSpeed(p.d, p.myelin)));
    const k = Math.min(1, t / travel);
    if (t > 0) {
      if (fires) {
        const x = from + (till - from) * k;
        dot(view, [x, axon], thick + 6, YELLOW, 0.3);
        dot(view, [x, axon], thick / 2 + 2, YELLOW);
      } else {
        dot(view, [from + Math.min(k, 0.15) * (till - from), axon], thick / 2 + 2, YELLOW, Math.max(0, 1 - t / 1.5));
      }
    }
    line(view, from + 6, axon - 46, from + 6, axon - thick, RED, 2);
    text(view, `+${p.stim} мВ`, from + 6, axon - 52, RED);
    text(view, '1 м', (from + till) / 2, axon + thick + 22);

    // напряжение на мембране в начале волокна
    const left = 44;
    const right = w - 16;
    const top = h * 0.46;
    const base = h - 56;
    const y = (mv: number) => base - ((mv + 90) / 130) * (base - top);
    for (const mv of [REST, THRESHOLD, 0, 40]) {
      line(view, left, y(mv), right, y(mv), mv === THRESHOLD ? PURPLE : '#333', 1, mv === THRESHOLD ? [5, 5] : []);
      text(view, `${mv}`, left - 6, y(mv) + 4, undefined, 'right');
    }
    text(view, 'мВ', left, top - 8, undefined, 'left');
    text(view, 'мс', right, base + 16, undefined, 'right');
    for (let ms = 0; ms <= 5; ms++) text(view, `${ms}`, left + ((right - left - 24) * ms) / 5, base + 16);
    const shown = t > 0 ? Math.min(5, t) : 5;
    const points: P[] = [];
    for (let ms = 0; ms <= shown + 1e-9; ms += 0.05) points.push([left + ((right - left - 24) * ms) / 5, y(membrane(ms, p.stim))]);
    curve(view, points, YELLOW);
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
    const hidden = task !== null && t < 7;
    const kind = hidden ? 2 : eruption(p.si, p.gas);
    const c = view.ctx;
    const ground = h - 90;
    const mid = w / 2;
    // щит низкий и широкий, конус из густой лавы — крутой
    const half = Math.min(w * 0.46, h * (p.si < 55 ? 0.75 : p.si < 65 ? 0.52 : 0.42));
    const tall = h * (p.si < 55 ? 0.2 : p.si < 65 ? 0.34 : 0.4);
    const top = ground - tall;
    const mouth = 12;
    c.fillStyle = '#4a382c';
    c.beginPath();
    c.moveTo(mid - half, ground);
    c.lineTo(mid - mouth, top);
    c.lineTo(mid, top + 12);
    c.lineTo(mid + mouth, top);
    c.lineTo(mid + half, ground);
    c.fill();
    c.fillStyle = '#2a211a';
    c.fillRect(0, ground, w, h - ground);
    // очаг и жерло
    c.fillStyle = '#c2451e';
    c.beginPath();
    c.ellipse(mid, ground + 36, Math.min(70, w * 0.18), 22, 0, 0, Math.PI * 2);
    c.fill();
    line(view, mid, ground + 20, mid, top + 10, '#c2451e', 10);
    const bubbles = Math.round(p.gas * 4);
    for (let i = 0; i < bubbles; i++) {
      const k = (clock * (p.si < 55 ? 0.35 : 0.12) + i / bubbles) % 1;
      dot(view, [mid + Math.sin(i * 7) * 3, ground + 30 - k * (ground + 30 - top - 10)], 1.5 + k * 2.5, BLUE);
    }
    if (t > 0 && !hidden) {
      const grow = Math.min(1, t / 4);
      if (kind < 3) {
        // потоки лавы по склонам: жидкая уходит дальше
        const reach = grow * (p.si < 55 ? 0.95 : p.si < 65 ? 0.6 : 0.3);
        for (const side of [-1, 1]) {
          line(view, mid + side * mouth, top, mid + side * (mouth + (half - mouth) * reach), top + tall * reach, '#ff6a1f', p.si < 55 ? 7 : 11);
        }
      }
      const count = [14, 60, 220][kind - 1];
      const height = [h * 0.12, h * 0.26, top - 20][kind - 1];
      for (let i = 0; i < count; i++) {
        const k = (clock * 0.4 + i * 0.618) % 1;
        const spread = Math.sin(i * 12.9) * (6 + k * k * (kind === 3 ? w * 0.28 : w * 0.08));
        const y = top - k * height * grow;
        if (kind === 3) dot(view, [mid + spread, y], 3 + k * 9, '#9a938c', 0.35);
        else dot(view, [mid + spread, y], 2.5, i % 3 || kind === 1 ? '#ffb03a' : '#9a938c');
      }
    }
    caption(view, hidden ? 'Что случится, когда магма дойдёт до верха?' : `${rock(p.si)}: ${KIND[kind - 1]}`);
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
    const unit = Math.min(w / 20, (h - 40) / 17);
    const mid: P = [w / 2, (h - 30) / 2];
    const to = ([x, y]: P): P => [mid[0] + x * unit, mid[1] - y * unit];
    for (let i = 0; i < 90; i++) dot(view, [(Math.abs(Math.sin(i * 127.1)) * 997) % w, (Math.abs(Math.sin(i * 311.7)) * 683) % h], 0.8, '#fff', 0.45);
    view.ctx.globalAlpha = 0.35;
    for (const b of BUNDLE) curve(view, ray(b).points.map(to), BLUE, 1);
    view.ctx.globalAlpha = 1;
    ring(view, mid, 1.5 * unit, RED, 1);
    dot(view, mid, unit, '#000');
    ring(view, mid, unit, '#ffb35c', 2);
    const mine = ray(p.b);
    const count = Math.max(2, Math.round(mine.points.length * (t > 0 ? Math.min(1, t / 6) : 1)));
    const shown = mine.points.slice(0, count).map(to);
    curve(view, shown, YELLOW, 2.5);
    dot(view, shown[shown.length - 1], 4, YELLOW);
    text(view, `${ru(horizon(p.M), 1)} км`, mid[0], mid[1] + unit + 16, '#ffb35c');
    caption(view, task ? `Масса: ${p.M} солнечных` : mine.captured ? 'Луч ушёл под горизонт' : `Луч повернул на ${ru(mine.bend, 0)}°`);
  },

  judge(p, task) {
    if (p.M === task.target) return { ok: true, message: `Верно: ${ru(horizon(p.M), 2)} км.` };
    return { ok: false, message: `Сейчас горизонт ${ru(horizon(p.M), 2)} км. ${p.M > task.target ? 'Масса велика.' : 'Масса мала.'}` };
  },
};
