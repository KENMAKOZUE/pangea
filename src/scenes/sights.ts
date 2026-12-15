// Радуга и эффект Доплера.
import { line, text, type View } from '../draw.ts';
import { n, pick, ru } from '../tex.ts';
import type { Scene } from '../types.ts';
import { GREEN, YELLOW, curve, green, ring, yellow, type P } from './common.ts';
import { ball, glow, tint } from './chem-art.ts';
import { caption } from './euclid.ts';
import { noise, starfield, sun } from './sky.ts';
import { backdrop, panel } from './themes.ts';

/** [цвет, показатель преломления воды]. */
const COLORS: [string, number][] = [['#ff3b30', 1.331], ['#ff9500', 1.3325], ['#ffe23a', 1.334], ['#3fd85a', 1.336], ['#38c8f0', 1.338], ['#3a6cff', 1.34], ['#a050e8', 1.344]];

/** Под каким углом к солнечным лучам выходит свет; b — где луч входит в каплю (0 — по центру, 1 — по краю). */
export const bow = (b: number, index: number) => (4 * Math.asin(b / index) - 2 * Math.asin(b)) * (180 / Math.PI);

/** Путь луча внутри капли единичного радиуса: вход, отражение, выход, направление после выхода. */
export function ray(b: number, index: number) {
  const i = Math.asin(b);
  const r = Math.asin(b / index);
  const turn = (a: number): P => [Math.cos(a), Math.sin(a)];
  // солнце слева, ось y вниз; луч входит в верхнюю половину
  const entry = Math.PI + i;
  const back = entry + Math.PI - 2 * r;
  const exit = back + Math.PI - 2 * r;
  const out = exit + i;
  return { entry: turn(entry), back: turn(back), exit: turn(exit), out: turn(out) };
}

export const rainbow: Scene = {
  alive: true,
  section: 'Волны и ток',
  nav: 'Радуга',
  title: 'Откуда берётся радуга',
  subtitle: 'Луч преломляется в капле, отражается от задней стенки и выходит назад. Разные цвета — под чуть разными углами.',
  params: [{ key: 'b', label: 'Где луч входит в каплю (0 — центр, 1 — край)', unit: '', color: YELLOW, min: 0, max: 0.99, step: 0.01, value: 0.6 }],
  legend: [['#ff3b30', 'красный выходит под 42°'], ['#a050e8', 'фиолетовый — под 40°']],

  makeTask() {
    return { text: 'Красный луч: найди место входа, при котором угол выхода самый большой. Именно там рождается радуга.', fixed: {}, target: 0.86, hint: `\\text{у края угол снова начинает уменьшаться}` };
  },

  formulas(p, task) {
    const law = `\\sin i=n\\sin r,\\qquad \\theta=4r-2i`;
    if (task) return [law];
    return [law, `\\text{красный: }\\theta=${yellow(n(bow(p.b, 1.331), 1))}^\\circ`];
  },

  duration: () => 6,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    backdrop(view, '#14284a', '#2c4a6e', '#9fd0ff');
    // радуга на небе после дождя
    const centre: P = [w * 0.8, h - 30];
    COLORS.forEach(([color], k) => {
      view.ctx.strokeStyle = tint(color, 0.45);
      view.ctx.lineWidth = 5;
      view.ctx.beginPath();
      view.ctx.arc(centre[0], centre[1], Math.min(w * 0.22, h * 0.3) - k * 5, Math.PI, Math.PI * 2);
      view.ctx.stroke();
    });
    for (let i = 0; i < 50; i++) {
      const y = ((noise(i + 20) + clock * 0.5) % 1) * h;
      const x = noise(i + 80) * w;
      line(view, x, y, x - 3, y + 10, 'rgba(190,220,255,0.25)', 1);
    }
    const R = Math.min(w, h) * 0.24;
    const at: P = [w * 0.5, h * 0.42];
    const drop = view.ctx.createRadialGradient(at[0] - R * 0.3, at[1] - R * 0.3, R * 0.1, at[0], at[1], R);
    drop.addColorStop(0, 'rgba(235,248,255,0.35)');
    drop.addColorStop(1, 'rgba(120,180,240,0.22)');
    view.ctx.fillStyle = drop;
    view.ctx.beginPath();
    view.ctx.arc(at[0], at[1], R, 0, Math.PI * 2);
    view.ctx.fill();
    ring(view, at, R, 'rgba(220,240,255,0.7)', 2);
    const b = t > 0 && t < 6 ? (t / 6) * 0.99 : p.b;
    const map = ([x, y]: P): P => [at[0] + x * R, at[1] + y * R];
    const first = ray(b, 1.331);
    const start: P = [0, map(first.entry)[1]];
    line(view, ...start, ...map(first.entry), '#fff6d8', 3);
    glow(view, [((clock * 160) % Math.max(1, map(first.entry)[0])), start[1]], 9, '#fff6d8', 0.95);
    for (const [color, index] of COLORS) {
      const path = ray(b, index);
      const exit = map(path.exit);
      const points: P[] = [map(path.entry), map(path.back), exit, [exit[0] + path.out[0] * w, exit[1] + path.out[1] * w]];
      curve(view, points, tint(color, 0.85), 2);
    }
    sun(view, [26, start[1]], 13);
    panel(view, 10, 10, 200, 26, '#000000', 0.45);
    text(view, `угол выхода: ${ru(bow(b, 1.331), 1)}°`, 110, 27, '#ffb0a8');
    caption(view, task && t === 0 ? 'Двигай ползунок и следи за углом' : bow(b, 1.331) > 42 ? 'Здесь лучи скапливаются — это радуга' : `Свет выходит назад под углом ${ru(bow(b, 1.331), 1)}°`);
  },

  judge(p, task) {
    return Math.abs(p.b - task.target) <= 0.025
      ? { ok: true, message: `Верно: максимум ${ru(bow(p.b, 1.331), 1)}°.` }
      : { ok: false, message: `Здесь ${ru(bow(p.b, 1.331), 1)}°, а бывает больше.` };
  },
};

export const SOUND = 340;
export const heard = (f: number, v: number) => (f * SOUND) / (SOUND - v);

let audio: AudioContext | undefined;
/** Сирена проезжает мимо: высокий тон сменяется низким. */
function siren(f: number, v: number) {
  audio ??= new AudioContext();
  void audio.resume();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(heard(f, v), now);
  osc.frequency.setValueAtTime(heard(f, v), now + 2.6);
  osc.frequency.linearRampToValueAtTime((f * SOUND) / (SOUND + v), now + 3.4);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 1.5);
  gain.gain.linearRampToValueAtTime(0.2, now + 3);
  gain.gain.linearRampToValueAtTime(0.001, now + 6);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + 6);
}

function van(view: View, [x, y]: P, clock: number) {
  const c = view.ctx;
  c.fillStyle = '#eef2f8';
  c.beginPath();
  c.roundRect(x - 40, y - 34, 66, 30, 5);
  c.roundRect(x + 24, y - 25, 22, 21, 7);
  c.fill();
  c.fillStyle = '#24406a';
  c.fillRect(x + 30, y - 21, 11, 9);
  c.fillStyle = '#e0483c';
  c.fillRect(x - 40, y - 17, 86, 4);
  c.fillRect(x - 14, y - 31, 5, 13);
  c.fillRect(x - 18, y - 27, 13, 5);
  for (const dx of [-24, 30]) {
    ball(view, [x + dx, y - 3], 8, '#22252c');
    ball(view, [x + dx, y - 3], 3, '#aab2c0');
  }
  const blink = Math.floor(clock * 5) % 2;
  glow(view, [x - 4, y - 38], 24, blink ? '#3a7bff' : '#ff3b30', 0.9);
  ball(view, [x - 4, y - 37], 4, blink ? '#5f9dff' : '#ff6b5e');
}

export const doppler: Scene = {
  alive: true,
  section: 'Волны и ток',
  nav: 'Эффект Доплера',
  title: 'Почему сирена меняет голос',
  subtitle: 'Впереди едущей машины волны сжимаются и звук выше, позади растягиваются и звук ниже. Запусти со звуком.',
  params: [
    { key: 'f', label: 'Частота сирены', unit: 'Гц', color: GREEN, min: 400, max: 800, step: 50, value: 500 },
    { key: 'v', label: 'Скорость машины', unit: 'м/с', color: YELLOW, min: 0, max: 100, step: 1, value: 30 },
  ],
  legend: [['#7cc4ff', 'гребни звуковой волны'], [YELLOW, 'что слышно впереди'], ['#ff8a7a', 'позади']],
  sound: (p) => siren(p.f, p.v),

  makeTask() {
    const v = pick([20, 40, 68]);
    return { text: `Сирена 500 Гц. Стоящий впереди слышит ${ru(heard(500, v), 1)} Гц. С какой скоростью едет машина? Звук — 340 м/с.`, fixed: { f: 500 }, target: v, hint: `f'=f\\dfrac{340}{340-${yellow('v')}}` };
  },

  formulas(p, task) {
    const law = `f'=f\\,\\dfrac{c}{c\\mp ${yellow('v')}}`;
    if (task) return [law];
    return [law, `\\text{впереди }${yellow(n(heard(p.f, p.v), 0))}\\,\\text{Гц, позади }${green(n((p.f * SOUND) / (SOUND + p.v), 0))}\\,\\text{Гц}`];
  },

  duration: () => 6,

  draw(view, p, t, task, clock = 0) {
    const { w, h } = view;
    view.ctx.fillStyle = '#05081a';
    view.ctx.fillRect(0, 0, w, h);
    starfield(view, clock);
    const road = h * 0.6;
    const x0 = t > 0 ? w * 0.1 + (t / 6) * w * 0.8 : w * 0.55;
    for (let i = 0; i < 16; i++) {
      const bx = (i / 16) * w;
      const tall = 40 + noise(i + 2) * 80;
      const wall = view.ctx.createLinearGradient(0, road - tall, 0, road);
      wall.addColorStop(0, '#1d2850');
      wall.addColorStop(1, '#0d1226');
      view.ctx.fillStyle = wall;
      view.ctx.fillRect(bx, road - tall, w / 18, tall);
      view.ctx.fillStyle = 'rgba(124,196,255,0.25)';
      view.ctx.fillRect(bx, road - tall, w / 18, 2);
      for (let k = 0; k < 5; k++) {
        view.ctx.fillStyle = tint('#ffd97a', noise(i * 7 + k) > 0.5 ? 0.6 : 0.08);
        view.ctx.fillRect(bx + 6 + (k % 2) * 10, road - tall + 8 + k * 13, 4, 6);
      }
    }
    const asphalt = view.ctx.createLinearGradient(0, road, 0, road + 34);
    asphalt.addColorStop(0, '#2d313c');
    asphalt.addColorStop(1, '#1a1c24');
    view.ctx.fillStyle = asphalt;
    view.ctx.fillRect(0, road, w, 34);
    // отблеск машины на мокром асфальте
    glow(view, [x0, road + 26], 60, '#ff8a7a', 0.12);
    line(view, 0, road + 17, w, road + 17, '#ffe27a', 2, [16, 14]);
    // волны: каждая вышла из того места, где машина была раньше
    const speed = 120; // пикселей в секунду — скорость звука на экране
    const car = speed * (p.v / SOUND);
    const x = t > 0 ? w * 0.1 + (t / 6) * w * 0.8 : w * 0.55;
    const gap = 0.28;
    const phase = clock % gap;
    for (let k = 0; k < 9; k++) {
      const age = phase + k * gap;
      const born = x - car * age;
      // спереди волны сжаты и синеют, сзади растянуты и краснеют
      const rr = speed * age;
      const fade = 1 - k / 9;
      const g = view.ctx.createLinearGradient(born - rr, 0, born + rr, 0);
      g.addColorStop(0, `rgba(255,120,100,${0.75 * fade})`);
      g.addColorStop(0.5, `rgba(190,200,255,${0.5 * fade})`);
      g.addColorStop(1, `rgba(90,190,255,${0.85 * fade})`);
      view.ctx.strokeStyle = g;
      view.ctx.lineWidth = 2.2;
      view.ctx.beginPath();
      view.ctx.arc(born, road - 20, rr, 0, Math.PI * 2);
      view.ctx.stroke();
    }
    van(view, [x, road + 10], clock);
    const ears: [number, string, number][] = [[w - 24, YELLOW, heard(p.f, p.v)], [24, '#ff8a7a', (p.f * SOUND) / (SOUND + p.v)]];
    for (const [ex, color, f] of ears) {
      ball(view, [ex, road - 16], 7, color);
      line(view, ex, road - 9, ex, road + 8, color, 3);
      panel(view, Math.max(6, Math.min(w - 86, ex - 40)), road + 46, 80, 24, color, 0.14);
      text(view, task && t < 6 && color === '#ff8a7a' ? '? Гц' : `${ru(f, 0)} Гц`, Math.max(46, Math.min(w - 46, ex)), road + 62, color);
    }
    caption(view, task && t < 6 ? 'Подбери скорость машины' : `Машина ${p.v} м/с (${ru(p.v * 3.6, 0)} км/ч)`);
  },

  judge(p, task) {
    return p.v === task.target
      ? { ok: true, message: `Верно: ${task.target} м/с.` }
      : { ok: false, message: `При такой скорости впереди слышно ${ru(heard(p.f, p.v), 1)} Гц.` };
  },
};
