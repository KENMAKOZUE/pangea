// Чистая физика без графики. Все движения посчитаны точными формулами,
// поэтому результат не зависит от частоты кадров.
export const G = 9.81;

export interface Motion { x: number; v: number }

/** I закон: тело толкнули со скоростью v0, дальше действует только трение. */
export function coast(v0: number, mu: number, t: number): Motion {
  const a = mu * G;
  const tStop = a > 0 ? v0 / a : Infinity;
  const s = Math.min(t, tStop);
  return { x: v0 * s - (a * s * s) / 2, v: Math.max(0, v0 - a * s) };
}

export const stopTime = (v0: number, mu: number) => (mu > 0 ? v0 / (mu * G) : Infinity);

/** II закон: ускорение под действием силы с учётом трения. */
export function acceleration(F: number, m: number, mu: number): number {
  return Math.max(0, F - mu * m * G) / m;
}

export function pushed(F: number, m: number, mu: number, t: number): Motion {
  const a = acceleration(F, m, mu);
  return { x: (a * t * t) / 2, v: a * t };
}

/** III закон: одно из двух тел, которые толкались силой F в течение tau секунд. */
export function recoil(F: number, m: number, tau: number, t: number): Motion {
  const a = F / m;
  if (t <= tau) return { x: (a * t * t) / 2, v: a * t };
  const v = a * tau;
  return { x: (v * tau) / 2 + v * (t - tau), v };
}
