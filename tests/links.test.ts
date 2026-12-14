// Постоянные ссылки, «Почему так» и сохранение прогресса.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scenes } from '../src/scenes/index.ts';
import { parse } from '../src/progress.ts';
import { TOPICS } from '../src/why.ts';

test('у каждой темы свой постоянный адрес и объяснение на двух языках', () => {
  const byNav = new Map(TOPICS.map((row) => [row[0], row]));
  assert.equal(new Set(scenes.map((s) => s.nav)).size, scenes.length, 'названия тем не повторяются');
  assert.equal(TOPICS.length, scenes.length);
  assert.equal(new Set(TOPICS.map((row) => row[1])).size, TOPICS.length, 'адреса не повторяются');
  for (const scene of scenes) {
    const row = byNav.get(scene.nav);
    assert.ok(row, scene.nav);
    const [, id, ru, en] = row;
    // адрес не должен пересекаться с меню химии, экзаменом и старыми номерами
    assert.ok(/^[a-z][a-z0-9-]*$/.test(id) && id !== 'chem' && !id.startsWith('exam-') && id !== 'workshop', id);
    assert.ok(ru.length > 40, scene.nav);
    assert.ok(en.length > 40 && !/[А-Яа-яЁё]/.test(en), scene.nav);
  }
});

test('прогресс читается, а испорченная запись не ломает сайт', () => {
  const empty = { stars: {}, exams: {}, level: 2 };
  assert.deepEqual(parse(null), empty);
  assert.deepEqual(parse('{сломано'), empty);
  assert.deepEqual(parse('5'), empty);
  assert.deepEqual(parse('{"stars":{"lever":3}}'), { ...empty, stars: { lever: 3 } });
});
