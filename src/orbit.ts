// Движение по эллипсу. Солнце в начале координат, перигелий справа.

export interface Orbit { x: number; y: number; r: number }

/** Решает уравнение Кеплера E − e·sin E = M методом Ньютона. */
export function eccentricAnomaly(M: number, e: number): number {
  let E = e < 0.8 ? M : Math.PI;
  for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

/** Положение планеты; phase — доля периода, прошедшая после перигелия. */
export function position(a: number, e: number, phase: number): Orbit {
  const E = eccentricAnomaly(2 * Math.PI * (phase - Math.floor(phase)), e);
  const x = a * (Math.cos(E) - e);
  const y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  return { x, y, r: Math.hypot(x, y) };
}

/** Период в земных годах по большой полуоси в астрономических единицах. */
export const period = (a: number) => a ** 1.5;
