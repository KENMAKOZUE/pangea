// Английский режим: ни на экране, ни на холсте не должно остаться русского текста.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { View } from '../src/draw.ts';
import type { Param, Scene, Task, Values } from '../src/types.ts';

// язык выбирается при загрузке модулей, поэтому сначала «браузер», потом импорт
Object.assign(globalThis, { window: globalThis, localStorage: { getItem: (key: string) => (key === 'pangea-lang' ? 'en' : null), setItem() {} } });
const { loadEnglish, english, englishTex } = await import('../src/i18n.ts');
await loadEnglish();
const { scenes, notes, pages } = await import('../src/scenes/index.ts');
const { giants } = await import('../src/home.ts');

const RUSSIAN = /[А-Яа-яЁё]/;
const left = new Set<string>();
const check = (s: string) => {
  if (RUSSIAN.test(english(s))) left.add(s);
};
const checkTex = (s: string) => {
  if (RUSSIAN.test(englishTex(s))) left.add(s);
};

function fakeView(w: number, h: number): View {
  const store: Record<string, unknown> = {};
  const ctx = new Proxy(store, {
    get: (s, key: string) => {
      if (key === 'measureText') return (text: string) => ({ width: text.length * 6 });
      if (key === 'createRadialGradient' || key === 'createLinearGradient') return () => ({ addColorStop() {} });
      if (key === 'fillText') return (text: unknown) => check(String(text));
      return key in s ? s[key] : () => {};
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, w, h };
}

const options = (p: Param) => Array.from({ length: Math.round((p.max - p.min) / p.step) + 1 }, (_, i) => +(p.min + i * p.step).toFixed(6));

function visit(scene: Scene, values: Values, task: Task | null) {
  scene.formulas(values, task).forEach(checkTex);
  const end = Math.min(scene.duration(values, task), 100);
  for (const t of [0, 0.3, end * 0.25, end * 0.5, end * 0.75, end]) {
    for (const clock of [0, 1.7]) scene.draw(fakeView(940, 660), values, t, task, clock);
    scene.draw(fakeView(200, 360), values, t, task, 0);
  }
  if (task) check(scene.judge(values, task).message);
}

test('все тексты тем переводятся', () => {
  for (const scene of scenes) {
    for (const s of [scene.nav, scene.title, scene.subtitle, scene.section]) check(s);
    const note = notes.get(scene)!;
    for (const s of [note.source, note.simplified, note.record ?? '', note.sheet ? `Лист Леонардо да Винчи: ${note.sheet[1]}` : '']) check(s);
    if (note.sheet) check(`Настоящий лист Леонардо. ${note.sheet[1]} Викисклад, общественное достояние. Нажми, чтобы увеличить.`);
    for (const p of scene.params) {
      check(p.label);
      check(`${p.value} ${p.unit}`);
    }
    for (const [, label] of scene.legend) check(label);

    for (let round = 0; round < 30; round++) {
      const task = round ? scene.makeTask() : null;
      if (task) {
        check(task.text);
        checkTex(task.hint);
      }
      const base: Values = { ...Object.fromEntries(scene.params.map((p) => [p.key, p.value])), ...task?.fixed };
      visit(scene, base, task);
      if (task && scene.solve) visit(scene, { ...base, ...scene.solve(task) }, task);
      for (const p of scene.params.filter((p) => !(task && p.key in task.fixed))) {
        const all = options(p);
        // в нескольких раундах перебираем ползунок целиком, дальше — только края
        for (const v of round < 4 ? all.filter((_, i) => i % Math.ceil(all.length / 40) === 0).concat(p.max) : [p.min, p.max]) visit(scene, { ...base, [p.key]: v }, task);
      }
      // нажатия по холсту открывают новые состояния
      if (scene.tap && round < 6) {
        let values = { ...base };
        const view = fakeView(940, 660);
        for (let i = 0; i < 400; i++) {
          const next = scene.tap(view, values, Math.random() * 940, Math.random() * 660);
          if (next) {
            values = { ...values, ...next };
            visit(scene, values, task);
          }
        }
      }
    }
  }
  assert.deepEqual([...new Map([...left].map((s) => [english(s).replace(/[\d.,]+/g, "0"), s])).values()], []);
});

test('буквы оснований ДНК не путаются с обозначениями в геометрии', () => {
  assert.deepEqual(['А', 'Т', 'Г', 'Ц'].map(english), ['A', 'T', 'G', 'C']);
});

test('главный экран переводится', () => {
  for (const page of pages) {
    check(page.name);
    check(page.about);
    check(`← ${page.name}`);
    check(`Экзамен: ${page.name} — задача 2 из 5`);
    for (const section of page.sections) check(section);
  }
  for (const g of giants) for (const s of [g.name, g.years, g.gave]) check(s);
  for (const s of [
    'Лёгкий', 'Средний', 'Сложный', '← Главная', 'Итоговый экзамен', 'Итоговый экзамен · лучший 4 из 5', 'Решено', '★ Решено 3 из 12', 'Тем: 12',
    '★ Решено задач: 3 из 70. Звёзд: 7 из 210', 'Реши задачу в любой теме и получи звезду. Всего тем: 70.',
    'Выйти', 'Лаборатория', 'Задача', 'Новая задача', 'Запустить', 'Пауза', 'Дальше', 'Ещё раз', 'Результат', 'Следующая задача',
    'Экзамен окончен. Решено 3 из 5, оценка 3.', 'Пройти ещё раз', 'Найдено', 'Ничего не нашлось',
  ]) check(s);
  assert.deepEqual([...left], []);
});

test('надписи прямо в index.html переводятся', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const texts = [...page.matchAll(/>([^<>]+)</g), ...page.matchAll(/(?:placeholder|aria-label|alt)="([^"]*)"/g)].map((m) => m[1].replace(/\s+/g, ' ').trim());
  assert.deepEqual(texts.filter((s) => RUSSIAN.test(english(s))), []);
});
