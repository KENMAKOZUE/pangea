// Пояснения под симуляцией: есть у каждой темы, на обоих языках, и без русских букв в английском.
import { test } from 'node:test';
import assert from 'node:assert/strict';

Object.assign(globalThis, { window: globalThis, localStorage: { getItem: () => null, setItem() {} } });
const { scenes } = await import('../src/scenes/index.ts');
const { explain } = await import('../src/explain.ts');
const { sources } = await import('../src/sources.ts');

const RUSSIAN = /[А-Яа-яЁё]/;

test('у каждой темы есть пояснение с терминами на двух языках', () => {
  for (const scene of scenes) {
    const e = explain.get(scene.nav);
    assert.ok(e, `нет пояснения: ${scene.nav}`);
    assert.ok(RUSSIAN.test(e.ru.intro), `русский текст без русских букв: ${scene.nav}`);
    assert.ok(e.ru.intro.length > 150 && e.en.intro.length > 150, `вступление слишком короткое: ${scene.nav}`);
    assert.ok(e.ru.terms.length >= 3, `меньше трёх терминов: ${scene.nav}`);
    assert.equal(e.ru.terms.length, e.en.terms.length, `разное число терминов: ${scene.nav}`);
    for (const [term, def] of [...e.en.terms, [e.en.intro, '']]) assert.ok(!RUSSIAN.test(term + def), `русский в английском: ${scene.nav}`);
    for (const [term, def] of e.ru.terms) assert.ok(term && def.length > 20, `пустой термин: ${scene.nav}`);
  }
  assert.equal(explain.size, scenes.length);
});

test('источники есть у каждой темы', () => {
  for (const scene of scenes) assert.ok(sources.get(scene.nav)?.[1].length, `нет источников: ${scene.nav}`);
});
