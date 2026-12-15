// Звёзды, уровень и результаты экзаменов хранятся в браузере и переживают перезагрузку.
const KEY = 'pangea-progress';

export interface Progress {
  /** адрес темы → на каком уровне решена (1–3 звезды) */
  stars: Record<string, number>;
  /** раздел → лучший результат экзамена из 5 */
  exams: Record<string, number>;
  level: number;
}

/** Оставляет только записи вида «адрес → целое число от 0 до max»: испорченные поля не ломают остальные. */
function counts(value: unknown, max: number): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([, n]) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max)) as Record<string, number>;
}

export function parse(raw: string | null): Progress {
  let saved: unknown;
  try {
    saved = JSON.parse(raw ?? 'null');
  } catch {
    return { stars: {}, exams: {}, level: 2 };
  }
  const record = saved && typeof saved === 'object' && !Array.isArray(saved) ? (saved as Record<string, unknown>) : {};
  return { stars: counts(record.stars, 3), exams: counts(record.exams, 5), level: record.level === 1 || record.level === 2 || record.level === 3 ? record.level : 2 };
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
