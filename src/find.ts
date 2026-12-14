// Поиск темы по названию, разделу и описанию.
/** Достаточно этих полей: искать можно и по переводу. */
type Searchable = { nav: string; title: string; subtitle: string; section: string };

const plain = (s: string) => s.toLowerCase().replaceAll('ё', 'е');

/** Все слова запроса должны встретиться; совпадения в названии идут первыми. */
export function find<T extends Searchable>(list: T[], query: string): T[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  const has = (text: string) => words.every((w) => plain(text).includes(w));
  const rank = (s: T) => (has(`${s.nav} ${s.title}`) ? 0 : has(`${s.nav} ${s.title} ${s.section} ${s.subtitle}`) ? 1 : 2);
  return list.filter((s) => rank(s) < 2).sort((a, b) => rank(a) - rank(b));
}
