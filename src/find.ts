// Поиск темы по названию, разделу и описанию.
import type { Scene } from './types.ts';

const plain = (s: string) => s.toLowerCase().replaceAll('ё', 'е');

/** Все слова запроса должны встретиться; совпадения в названии идут первыми. */
export function find(list: Scene[], query: string): Scene[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  const has = (text: string) => words.every((w) => plain(text).includes(w));
  const rank = (s: Scene) => (has(`${s.nav} ${s.title}`) ? 0 : has(`${s.nav} ${s.title} ${s.section} ${s.subtitle}`) ? 1 : 2);
  return list.filter((s) => rank(s) < 2).sort((a, b) => rank(a) - rank(b));
}
