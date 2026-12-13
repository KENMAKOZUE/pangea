import katex from 'katex';
import 'katex/dist/katex.min.css';
import './style.css';
import { C } from './colors.ts';
import { find } from './find.ts';
import { giants } from './home.ts';
import type { View } from './draw.ts';
import { chemistryGroups, groups, notes, scenes } from './scenes/index.ts';
import { law3 } from './scenes/law3.ts';
import type { Mode, Param, Scene, Task, Values } from './types.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('canvas');
const ctx = canvas.getContext('2d')!;

let scene = scenes[0];
let mode: Mode = 'lab';
let values: Values = {};
let task: Task | null = null;
let t = 0;
let running = false;
let last = 0;
/** Время для фонового движения «живых» сцен. */
let clock = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Темы с решённой задачей. Живёт до перезагрузки страницы. */
const solved = new Set<Scene>();
const star = (s: Scene) => (solved.has(s) ? `★ ${s.nav}` : s.nav);

const tex = (el: HTMLElement, source: string) => katex.render(source, el, { throwOnError: false, displayMode: true });

/** Ползунки, видимые в текущем режиме. */
function visible(p: Param): boolean {
  if (task) return !task.hidden?.includes(p.key);
  return !p.taskOnly;
}

const chemistrySections = chemistryGroups.flatMap((g) => g.sections.map((s) => s.name));
const isChemistry = (s: Scene) => chemistrySections.includes(s.section);

// Где пользователь остановился в каждом меню, чтобы «назад» возвращал на то же место.
const places: Record<string, number> = {};
/** Какое меню на экране ('' — главная, 'chem' — химия), null — открыта тема. */
let menuShown: string | null = null;
history.scrollRestoration = 'manual';
const keepPlace = () => { if (menuShown !== null) places[menuShown] = window.scrollY; };
window.addEventListener('scroll', keepPlace, { passive: true });
// событие прокрутки может запоздать, поэтому запоминаем ещё и в момент нажатия, до перехода
document.addEventListener('click', keepPlace, true);

// Адрес страницы хранит тему (#0, #1, …) или меню химии (#chem), чтобы работали «назад» и обновление.
function route() {
  const index = location.hash.slice(1);
  const next = index === '' || index === 'chem' ? undefined : scenes[Number(index)];
  const chem = next ? isChemistry(next) : index === 'chem';
  document.body.classList.toggle('chem', chem);
  $('home').hidden = !!next;
  $('lab').hidden = !next;
  $('back').hidden = !next && !chem;
  const back = $<HTMLAnchorElement>('back');
  back.href = next && chem ? '#chem' : '#';
  back.textContent = next && chem ? '← Химия' : '← Все разделы';
  $('scenes').hidden = !next;
  $('modes').hidden = !next;
  running = false;
  if (next) open(next, 'lab');
  else renderHome(chem); // звёзды могли измениться
  menuShown = next ? null : index;
  window.scrollTo({ top: next ? 0 : places[index] ?? 0, behavior: 'instant' });
}

const goTo = (s: Scene) => { location.hash = String(scenes.indexOf(s)); };

function renderHome(chem: boolean) {
  const here = scenes.filter((s) => isChemistry(s) === chem);
  const stars = here.filter((s) => solved.has(s)).length;
  $('progress').textContent = stars ? `★ Решено задач: ${stars} из ${here.length}` : `Реши задачу в любой теме и получи звезду. Всего тем: ${here.length}.`;
  $('lead').textContent = chem ? 'Химическая лаборатория: собирай атомы, грей вещества и запускай реакции.' : 'Крути значения и смотри, как работают законы физики и математики.';
  $('names').hidden = chem;
  $('portal').hidden = chem;
  $('giants').replaceChildren(...giants.map((g) => {
    const tile = document.createElement('button');
    tile.innerHTML = `<b>${g.letter}</b><span>${g.name}</span><small>${g.years}</small><small>${g.gave}</small>`;
    tile.onclick = () => (g.scene ? goTo(g.scene) : $('workshop').scrollIntoView({ behavior: 'smooth' }));
    return tile;
  }));
  $('cards').replaceChildren(...(chem ? chemistryGroups : groups).map((group) => {
    const block = document.createElement('section');
    block.innerHTML = `<h2>${group.name}</h2><div class="grid"></div>`;
    const workshop = group.sections[0].name === 'Леонардо';
    if (workshop) block.id = 'workshop';
    // мастерская и химия — карточки с картинками, остальное — списки тем
    const names = group.sections.map((s) => s.name);
    block.querySelector('.grid')!.replaceChildren(...workshop || chem ? scenes.filter((s) => names.includes(s.section)).map(sketchCard) : group.sections.map((section) => {
      const card = document.createElement('article');
      card.innerHTML = `<h3>${section.name}</h3><p>${section.about}</p><div class="topics"></div>`;
      card.querySelector('.topics')!.replaceChildren(
        ...scenes.filter((s) => s.section === section.name).map((s) => tab(star(s), false, () => goTo(s))));
      return card;
    }));
    return block;
  }));
}

/** Карточка изобретения с чертежом, нарисованным самой сценой. */
function sketchCard(s: Scene) {
  const card = document.createElement('button');
  card.className = 'sketch';
  const drawing = document.createElement('canvas');
  drawing.width = 960;
  drawing.height = 640;
  const pen = drawing.getContext('2d')!;
  pen.scale(2, 2);
  const start = Object.fromEntries(s.params.map((p) => [p.key, p.value]));
  Object.assign(start, s.sample);
  s.draw({ ctx: pen, w: 480, h: 320 }, start, s.duration(start, null) * 0.7, null);
  const name = document.createElement('span');
  name.textContent = star(s);
  card.append(drawing, name);
  card.onclick = () => goTo(s);
  return card;
}

function renderTabs() {
  $('scenes').replaceChildren(...scenes
    .filter((s) => s.section === scene.section)
    .map((s) => tab(star(s), s === scene, () => goTo(s))));
  $('modes').replaceChildren(
    tab('Лаборатория', mode === 'lab', () => open(scene, 'lab')),
    tab('Задача', mode === 'task', () => open(scene, 'task')),
  );
}

function tab(label: string, active: boolean, onClick: () => void) {
  const b = document.createElement('button');
  b.textContent = label;
  b.setAttribute('aria-pressed', String(active));
  b.onclick = onClick;
  return b;
}

function open(next: Scene, nextMode: Mode) {
  scene = next;
  mode = nextMode;
  task = mode === 'task' ? scene.makeTask() : null;
  values = Object.fromEntries(scene.params.map((p) => [p.key, p.value]));
  Object.assign(values, task?.fixed);

  $('title').textContent = scene.title;
  $('subtitle').textContent = scene.subtitle;
  const note = notes.get(scene)!;
  $('source').textContent = note.source;
  const original = $('original');
  original.hidden = !note.sheet;
  if (note.sheet) {
    const [folder, about] = note.sheet;
    const src = `${import.meta.env.BASE_URL}sheets/${folder}/sheet.jpg`;
    original.querySelector('a')!.href = src;
    const img = original.querySelector('img')!;
    img.src = src;
    img.alt = `Лист Леонардо да Винчи: ${about}`;
    original.querySelector('figcaption')!.textContent = `Настоящий лист Леонардо. ${about} Викисклад, общественное достояние. Нажми, чтобы увеличить.`;
  }
  $('more').hidden = !note.link;
  if (note.link) $<HTMLAnchorElement>('more').href = note.link;
  $('simplified').textContent = note.simplified;
  $('simplified-row').hidden = !note.simplified;
  $('task').hidden = !task;
  $('next').hidden = !task;
  $('hint').hidden = true;
  if (task) {
    $('task-text').textContent = task.text;
    tex($('hint'), task.hint);
  }
  $('legend').replaceChildren(...scene.legend.map(([color, label]) => {
    const item = document.createElement('span');
    item.style.setProperty('--c', color);
    item.textContent = label;
    return item;
  }));
  canvas.style.cursor = scene.tap ? 'pointer' : '';
  renderTabs();
  renderParams();
  reset();
}

function renderParams() {
  $('params').replaceChildren(...scene.params.filter(visible).map((p) => {
    const row = document.createElement('label');
    row.style.setProperty('--c', p.color);
    const locked = task !== null && p.key in task.fixed;
    row.innerHTML = `<span>${p.label}</span><output></output><input type="range" min="${p.min}" max="${p.max}" step="${p.step}">`;
    const input = row.querySelector('input')!;
    const output = row.querySelector('output')!;
    const show = () => { output.textContent = `${String(values[p.key]).replace('.', ',')} ${p.unit}`; };
    input.value = String(values[p.key]);
    input.disabled = locked;
    input.oninput = () => {
      values[p.key] = Number(input.value);
      show();
      reset();
    };
    show();
    return row;
  }));
}

function renderFormulas() {
  $('formulas').replaceChildren(...scene.formulas(values, task).map((source) => {
    const el = document.createElement('div');
    tex(el, source);
    return el;
  }));
}

/** «Сброс» убирает и то, что построено нажатиями. */
function restore() {
  for (const key of Object.keys(values)) if (!scene.params.some((p) => p.key === key)) delete values[key];
  reset();
}

function reset() {
  t = 0;
  running = false;
  $('run').textContent = 'Запустить';
  $('result').textContent = '';
  renderFormulas();
  paint();
}

function toggle() {
  if (!running && t >= scene.duration(values, task)) reset();
  running = !running;
  if (running && t === 0) scene.sound?.(values);
  // на телефоне ползунки ниже сцены: поднимаем анимацию в экран
  if (running && matchMedia('(max-width: 820px)').matches) canvas.scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('run').textContent = running ? 'Пауза' : 'Дальше';
  if (running) {
    last = performance.now();
    requestAnimationFrame(frame);
  }
}

function frame(now: number) {
  if (!running) return;
  const speed = task && scene === law3 ? 2 : 1; // 10 секунд полёта показываем вдвое быстрее
  t += Math.min(0.25, Math.max(0, (now - last) / 1000)) * speed;
  last = now;
  clock = now / 1000;
  const end = scene.duration(values, task);
  if (t >= end) finish(end);
  paint();
  if (running) requestAnimationFrame(frame);
}

function finish(end: number) {
  t = end;
  running = false;
  $('run').textContent = 'Ещё раз';
  if (!task) return;
  const { ok, message } = scene.judge(values, task);
  if (ok) {
    solved.add(scene);
    renderTabs();
  }
  $('result').textContent = ok ? `★ ${message}` : message;
  $('result').style.color = ok ? C.accel : C.force;
}

function paint() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width) return; // открыт главный экран
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const view: View = { ctx, w: width, h: height };
  scene.draw(view, values, t, task, clock);
}

const menu = $<HTMLDialogElement>('menu');
const query = $<HTMLInputElement>('query');

function renderFound() {
  const list = find(scenes, query.value);
  // без запроса темы собраны по разделам, при поиске — одним списком по важности
  const groupsFound = query.value.trim() ? [['Найдено', list] as const]
    : [...new Set(list.map((s) => s.section))].map((name) => [name, list.filter((s) => s.section === name)] as const);
  $('found').replaceChildren(...groupsFound.flatMap(([name, found]) => {
    const title = document.createElement('h3');
    title.textContent = found.length ? name : 'Ничего не нашлось';
    return [title, ...found.map((s) => {
      const item = document.createElement('button');
      item.className = 'item';
      item.innerHTML = '<span></span><small></small>';
      item.querySelector('span')!.textContent = star(s);
      item.querySelector('small')!.textContent = s.section;
      item.onclick = () => { menu.close(); goTo(s); };
      return item;
    })];
  }));
}

function openMenu() {
  query.value = '';
  renderFound();
  menu.showModal();
  menu.scrollTop = 0;
  query.focus();
}

$('menu-open').onclick = openMenu;
$('menu-close').onclick = () => menu.close();
query.oninput = renderFound;
query.onkeydown = (e) => {
  if (e.key === 'Enter') $('found').querySelector('button')?.click();
};
// щелчок по затемнению и переход по ссылке закрывают меню
menu.onclick = (e) => {
  if (e.target === menu || (e.target as HTMLElement).closest('a')) menu.close();
};
window.addEventListener('keydown', (e) => {
  if (menu.open) return;
  if (e.key === '/' || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
    e.preventDefault();
    openMenu();
  }
});

/** Пока анимация не запущена, «живые» сцены всё равно дышат. */
function idle(now: number) {
  if (scene.alive && !running && !calm) {
    clock = now / 1000;
    paint();
  }
  requestAnimationFrame(idle);
}
requestAnimationFrame(idle);

canvas.onclick = (e) => {
  const box = canvas.getBoundingClientRect();
  const next = scene.tap?.({ ctx, w: box.width, h: box.height }, values, e.clientX - box.left, e.clientY - box.top);
  if (!next || Object.keys(next).some((key) => task && key in task.fixed)) return;
  Object.assign(values, next);
  renderParams();
  reset();
};

$('run').onclick = toggle;
$('reset').onclick = restore;
$('next').onclick = () => open(scene, 'task');
$('hint-btn').onclick = () => { $('hint').hidden = !$('hint').hidden; };
new ResizeObserver(paint).observe(canvas);
window.addEventListener('hashchange', route);
route();
