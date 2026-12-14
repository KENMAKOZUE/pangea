// Звёзды, уровень и результаты экзаменов хранятся в браузере и переживают перезагрузку.
const KEY = 'pangea-progress';

export interface Progress {
  /** адрес темы → на каком уровне решена (1–3 звезды) */
  stars: Record<string, number>;
  /** раздел → лучший результат экзамена из 5 */
  exams: Record<string, number>;
  level: number;
}

export function parse(raw: string | null): Progress {
  const empty: Progress = { stars: {}, exams: {}, level: 2 };
  try {
    const saved = JSON.parse(raw ?? 'null');
    return saved && typeof saved === 'object' ? { ...empty, ...saved } : empty;
  } catch {
    return empty;
  }
}

/** Браузер может запрещать хранение (частный режим) — тогда прогресс живёт до перезагрузки. */
export function load(): Progress {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return parse(null);
  }
}

export function save(progress: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    /* хранить негде */
  }
}
