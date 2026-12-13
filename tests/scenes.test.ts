// Каждая сцена: рисуется без ошибок, формулы разбираются, задача решается ползунками.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { chemistryGroups, groups, notes, scenes } from '../src/scenes/index.ts';
import type { View } from '../src/draw.ts';
import type { Param, Scene, Task, Values } from '../src/types.ts';

/** Холст-заглушка, который ловит NaN и Infinity в координатах. */
function fakeView(w: number, h: number): View {
  const store: Record<string, unknown> = {};
  const ctx = new Proxy(store, {
    get: (s, key: string) => {
      if (key === 'measureText') return (text: string) => ({ width: text.length * 6 });
      if (key === 'ellipse' || key === 'bezierCurveTo' || key === 'translate' || key === 'rotate' || key === 'rect' || key === 'clip') return () => {};
      if (key === 'roundRect') return () => {};
      if (key === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (key === 'createLinearGradient') return () => ({ addColorStop() {} });
      if (key in s) return s[key];
      return (...args: unknown[]) => {
        for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${key}: ${a}`);
      };
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, w, h };
}

const defaults = (scene: Scene, task: Task | null): Values => ({
  ...Object.fromEntries(scene.params.map((p) => [p.key, p.value])),
  ...task?.fixed,
});

const options = (p: Param) => Array.from({ length: Math.round((p.max - p.min) / p.step) + 1 }, (_, i) => +(p.min + i * p.step).toFixed(6));

function solvable(scene: Scene, task: Task): boolean {
  // то, что строится нажатиями, проверяется примером решения
  if (scene.solve) return scene.judge({ ...defaults(scene, task), ...scene.solve(task) }, task).ok;
  const free = scene.params.filter((p) => !(p.key in task.fixed) && !task.hidden?.includes(p.key));
  const search = (i: number, values: Values): boolean =>
    i === free.length ? scene.judge(values, task).ok : options(free[i]).some((v) => search(i + 1, { ...values, [free[i].key]: v }));
  return search(0, defaults(scene, task));
}

const render = (source: string) => katex.renderToString(source, { throwOnError: true, strict: 'ignore' });

test('у каждой темы есть пометка и раздел на главном экране', () => {
  const sections = [...groups, ...chemistryGroups].flatMap((g) => g.sections.map((s) => s.name));
  for (const scene of scenes) {
    assert.ok(notes.get(scene)?.source, scene.title);
    assert.ok(sections.includes(scene.section), scene.title);
  }
  for (const name of sections) assert.ok(scenes.some((s) => s.section === name), name);
});

for (const scene of scenes) {
  test(scene.title, () => {
    for (const isTask of [false, true]) {
      for (let round = 0; round < (isTask ? 25 : 1); round++) {
        const task = isTask ? scene.makeTask() : null;
        const base = defaults(scene, task);
        // значения по умолчанию и оба края каждого ползунка
        const cases = [base, ...scene.params.filter((p) => !task || !(p.key in task.fixed)).flatMap((p) => [{ ...base, [p.key]: p.min }, { ...base, [p.key]: p.max }])];
        for (const values of round === 0 ? cases : [base]) {
          scene.formulas(values, task).forEach(render);
          const end = scene.duration(values, task);
          for (const t of [0, 0.4, 1.7, Math.min(end, 100)]) {
            scene.draw(fakeView(343, 360), values, t, task);
            scene.draw(fakeView(940, 660), values, t, task);
          }
        }
        if (task) {
          render(task.hint);
          assert.ok(solvable(scene, task), `задача не решается: ${task.text}`);
        }
      }
    }
  });
}
