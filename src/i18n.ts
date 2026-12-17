// Второй язык: тексты пишутся по-русски, а на выходе подменяются переводом из словаря.

export type Lang = 'ru' | 'en';
const KEY = 'pangea-lang';

function stored(): Lang {
  try {
    return typeof window !== 'undefined' && localStorage.getItem(KEY) === 'en' ? 'en' : 'ru';
  } catch {
    return 'ru';
  }
}

export let lang: Lang = stored();

export function setLang(next: Lang) {
  lang = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* выбор не запомнится */
  }
}

/** Словарь перевода тяжёлый, поэтому он грузится отдельным файлом и только для английского. */
let EN: [string, string][] = [];
export async function loadEnglish() {
  if (EN.length) return;
  EN = (await import('./en.ts')).EN as [string, string][];
  patterns = undefined;
}

const RUSSIAN = /[А-Яа-яЁё]/;
const exact = new Map<string, string>();
/** То же без учёта регистра: названия внутри фраз пишутся со строчной. */
const anyCase = new Map<string, string>();
let patterns: { test: RegExp; en: string }[] | undefined;

/** Строки с «{}» — шаблоны: на месте скобок числа и слова, которые переводятся отдельно. */
function prepare() {
  const found: { test: RegExp; en: string; weight: number }[] = [];
  for (const [source, target] of EN) {
    const ru = source.trim();
    const en = target.trim();
    if (!ru.includes('{}')) {
      exact.set(ru, en);
      anyCase.set(ru.toLowerCase(), en);
      continue;
    }
    const parts = ru.split('{}').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    found.push({ test: new RegExp(`^${parts.join('([\\s\\S]*?)')}$`), en, weight: ru.replace(/\{\}/g, '').length });
  }
  // сначала самые подробные шаблоны
  patterns = found.sort((a, b) => b.weight - a.weight);
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Буквы оснований ДНК. */
const BASES: Record<string, string> = { А: 'A', Т: 'T', Г: 'G', Ц: 'C', У: 'U' };

function lookup(s: string): string | undefined {
  const known = exact.get(s);
  if (known !== undefined) return known;
  const similar = anyCase.get(s.toLowerCase());
  if (similar === undefined) return undefined;
  if (s.charAt(0) === s.charAt(0).toUpperCase()) return capital(similar);
  // сокращения вроде DNA не трогаем
  return /^[A-Z][a-z ’]/.test(similar) ? similar.charAt(0).toLowerCase() + similar.slice(1) : similar;
}

function translate(s: string): string {
  if (!RUSSIAN.test(s)) return s;
  const trimmed = s.trim();
  if (trimmed !== s) return s.replace(trimmed, () => translate(trimmed));
  const known = lookup(s);
  if (known !== undefined) return known;
  if (/^[АТГЦУ]+$/.test(s)) return [...s].map((c) => BASES[c]).join('');
  for (const { test, en } of patterns!) {
    const match = test.exec(s);
    if (!match) continue;
    let next = 1;
    // {} — по порядку, {2} — вторая подстановка
    return en.replace(/\{(\d*)\}/g, (_, i: string) => translate(match[i ? Number(i) : next++] ?? ''));
  }
  // составные подписи: «3. Метафаза», «12 об/мин», «Этан · алканы», «квинта 3:2», «эталон 24 м →»
  const parts = s.split(' · ');
  if (parts.length > 1) return parts.map(translate).join(' · ');
  let match = /^(←\s*)([\s\S]+)$/.exec(s);
  if (match) return match[1] + translate(match[2]);
  match = /^([-−+]?\d[\d.,]*)(\s+)([\s\S]+)$/.exec(s);
  if (match) return match[1] + match[2] + translate(match[3]);
  match = /^([\s\S]+?)(\s*→|:| \d+:\d+)$/.exec(s);
  if (match) return translate(match[1]) + match[2];
  return s;
}

/** Перевод в заданном направлении (для тестов). */
export function english(s: string) {
  if (!patterns) prepare();
  // в английском дробную часть отделяют точкой
  return translate(s).replace(/(\d),(\d)/g, '$1.$2');
}

export const tr = (s: string) => (lang === 'en' ? english(s) : s);

/** Индексы в формулах, записанные без \text. */
const INDEX: Record<string, string> = { отр: 'r', ж: 'f', т: 'b', к: 'a', щ: 'b' };

/** В формулах переводятся куски \text{…} и русские индексы. */
export function englishTex(source: string): string {
  let out = '';
  let from = 0;
  for (;;) {
    const at = source.indexOf('\\text{', from);
    if (at < 0) break;
    let depth = 1;
    let end = at + 6;
    for (; end < source.length && depth; end++) {
      if (source[end] === '{') depth++;
      else if (source[end] === '}') depth--;
    }
    out += `${source.slice(from, at)}\\text{${english(source.slice(at + 6, end - 1))}}`;
    from = end;
  }
  return (out + source.slice(from))
    .replace(/_(\{?)(отр|ж|т|к|щ)(\}?)/g, (_, open: string, name: string, close: string) => `_${open}${INDEX[name]}${close}`)
    .replaceAll('{,}', '.');
}

export const trTex = (source: string) => (lang === 'en' ? englishTex(source) : source);
