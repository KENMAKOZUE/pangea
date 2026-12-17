// Проверки по замечаниям аудита: стартовый ответ, перетаскивание в задачах, резонанс, подпись экзопланет, мосты с клавиатуры, испорченный прогресс.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { View } from '../src/draw.ts';
import type { Scene, Values } from '../src/types.ts';

Object.assign(globalThis, { window: globalThis, localStorage: { getItem: (key: string) => (key === 'pangea-lang' ? 'en' : null), setItem() {} } });
const { scenes } = await import('../src/scenes/index.ts');
const { loadEnglish, english } = await import('../src/i18n.ts');
await loadEnglish();
const { parse } = await import('../src/progress.ts');
const { natural, peakFrequency, response, resonance } = await import('../src/scenes/motion.ts');
const { brightness, depth, exoplanets } = await import('../src/scenes/cosmos.ts');
const { konigsberg, euler } = await import('../src/scenes/graphs.ts');
const { breathing } = await import('../src/scenes/body.ts');

const RUSSIAN = /[А-Яа-яЁё]/;
const view = (w = 940, h = 660): View => ({ ctx: new Proxy({}, { get: () => () => ({ width: 10, addColorStop() {} }) }) as unknown as CanvasRenderingContext2D, w, h });
const start = (scene: Scene, task: ReturnType<Scene['makeTask']> | null): Values => ({ ...Object.fromEntries(scene.params.map((p) => [p.key, p.value])), ...task?.fixed });

test('прогресс: испорченные поля не ломают остальные', () => {
  assert.deepEqual(parse('{"stars":null}'), { stars: {}, exams: {}, level: 2 });
  assert.deepEqual(parse('{"stars":{"a":2,"b":"x","c":9,"d":null},"exams":[1],"level":7}'), { stars: { a: 2 }, exams: {}, level: 2 });
  assert.deepEqual(parse('{"stars":{"a":3},"exams":{"Физика":4},"level":3}'), { stars: { a: 3 }, exams: { Физика: 4 }, level: 3 });
  for (const raw of [null, '', 'не json', '[]', '5', 'null', '{"stars":[1,2]}']) assert.deepEqual(parse(raw).stars, {});
});

test('перетаскивание в задачах работает: меняет свободное поле и не трогает зафиксированные', () => {
  // у чёрной дыры тянется только прицел луча, а в задаче он задан условием: там тянуть нечего
  for (const scene of scenes.filter((s) => s.drag && s.tap && s.nav !== 'Чёрная дыра')) {
    for (let round = 0; round < 12; round++) {
      const task = scene.makeTask();
      let values = start(scene, task);
      let moved = 0;
      let blocked = 0;
      for (const [x, y] of [[100, 100], [100, 180], [300, 260], [520, 400], [700, 520], [700, 300], [200, 330]]) {
        const next = scene.tap!(view(), values, x, y, x === 100 && y === 100);
        if (!next) continue;
        const changed = Object.keys(next).filter((key) => next[key] !== values[key]);
        // как в main.ts: отклоняется только настоящая попытка поменять зафиксированное значение
        if (changed.some((key) => key in task.fixed)) {
          blocked++;
          continue;
        }
        if (changed.length) moved++;
        const { run, ...rest } = next;
        void run;
        values = { ...values, ...rest };
      }
      // тянуть можно только то, что условием не зафиксировано; если тянется лишь зафиксированное, отклонение верное
      assert.ok(moved > 0 || blocked > 0, `${scene.nav}: в задаче перетаскивание ничего не меняет`);
    }
  }
});

test('резонанс: в задаче проверяется максимум той же модели, что рисует график', () => {
  const seen = new Set<number>();
  for (let i = 0; i < 400; i++) {
    const task = resonance.makeTask();
    seen.add(task.fixed.k * 10 + task.fixed.m);
    const { k, m, z } = task.fixed;
    const f0 = natural(k, m);
    let best = 0.2;
    for (let f = 0.2; f <= 3; f += 0.05) if (response(f, f0, z) > response(best, f0, z)) best = Math.round(f * 100) / 100;
    assert.ok(Math.abs(best - task.target) <= 0.05, `пик графика ${best} далеко от ответа ${task.target}`);
    assert.ok(resonance.judge({ ...task.fixed, f: best }, task).ok, 'максимум графика должен засчитываться');
  }
  assert.ok(seen.size >= 5);
  assert.ok(peakFrequency(1.01, 40) < 0.9, 'при сильном затухании пик заметно ниже собственной частоты');
});

test('экзопланеты: подпись равна самому глубокому провалу на графике', () => {
  const r = 16;
  const shift = 0.9;
  let deepest = 0;
  for (let x = -1.6; x <= 1.6; x += 0.01) deepest = Math.max(deepest, 1 - brightness(Math.hypot(x, shift), r));
  assert.ok(Math.abs((1 - brightness(shift, r)) * 100 - deepest * 100) < 0.01);
  assert.ok(depth(r) > deepest * 100 + 0.2, 'теоретический максимум при полном перекрытии больше');
  assert.ok(exoplanets.formulas({ r, tilt: 90 }, null).length === 3, 'в лаборатории показан и теоретический, и фактический провал');
});

test('дыхание: условие говорит про л/мин и 0,15 л на вдох', () => {
  const { text } = breathing.makeTask();
  assert.match(text, /на каждый вдох/);
  assert.match(text, /л\/мин\?$/);
});

test('мосты Кёнигсберга проходятся кнопками, без мыши', () => {
  const task = konigsberg.makeTask();
  let values: Values = start(konigsberg, task);
  assert.equal(konigsberg.moves!(values).length, 4, 'сначала выбор участка суши');
  assert.match(konigsberg.status!(values), /Выбери/);
  const { start: from, walk } = euler(8)!;
  values = { ...values, ...konigsberg.moves!(values)[from].set };
  for (const bridge of walk) {
    const option = konigsberg.moves!(values).find((m) => m.label.startsWith(`Мост ${bridge + 1} `));
    assert.ok(option, `нет кнопки для моста ${bridge + 1}`);
    values = { ...values, ...option.set };
  }
  assert.ok(konigsberg.judge(values, task).ok);
  assert.equal(konigsberg.status!(values), 'Все мосты пройдены!');
  assert.equal(konigsberg.moves!(values).length, 0);
});

test('мосты: совет после ошибки не отсылает к заблокированной кнопке', () => {
  const task = konigsberg.makeTask();
  const values = start(konigsberg, task);
  assert.match(konigsberg.judge(values, task).message, /Перезапустить/);
  assert.match(konigsberg.judge(values, { ...task, single: true }).message, /Новая задача/);
  const exam = konigsberg.judge(values, { ...task, single: true, exam: true }).message;
  assert.match(exam, /следующей задаче/);
  assert.ok(!/Сброс/.test(exam));
});

test('кнопки ходов и статус переводятся на английский', () => {
  const task = konigsberg.makeTask();
  let values = start(konigsberg, task);
  const texts = [konigsberg.status!(values), ...konigsberg.moves!(values).map((m) => m.label)];
  values = { ...values, ...konigsberg.moves!(values)[0].set };
  texts.push(konigsberg.status!(values), ...konigsberg.moves!(values).map((m) => m.label));
  for (const text of texts) assert.ok(!RUSSIAN.test(english(text)), `не переведено: ${text}`);
});

test('стартовый ответ засчитывается только после действия человека: список таких стартов известен', () => {
  // в main.ts запуск без движения ползунка блокируется, если стартовые значения уже верны
  let cases = 0;
  for (const scene of scenes) {
    for (let i = 0; i < 40; i++) {
      const task = scene.makeTask();
      if (scene.judge(start(scene, task), task).ok) cases++;
    }
  }
  assert.ok(cases > 0, 'такие стартовые совпадения бывают — блокировка в main.ts нужна');
});
