import katex from 'katex';
import 'katex/dist/katex.min.css';
import './style.css';
import { C } from './colors.ts';
import { find } from './find.ts';
import { giants } from './home.ts';
import { lang, setLang, tr, trTex } from './i18n.ts';
import { load, save } from './progress.ts';
import { TOPICS } from './why.ts';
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
/** Звёзды за задачи, лучшие экзамены и выбранный уровень. */
const progress = load();

const topics = new Map(TOPICS.map(([nav, id, ru, en]) => [nav, { id, ru, en }]));
const idOf = (s: Scene) => topics.get(s.nav)!.id;
const byId = new Map(scenes.map((s) => [idOf(s), s]));
const starsOf = (s: Scene) => progress.stars[idOf(s)] ?? 0;
const star = (s: Scene) => (starsOf(s) ? `${'★'.repeat(starsOf(s))} ${tr(s.nav)}` : tr(s.nav));

const LEVELS = ['Лёгкий', 'Средний', 'Сложный'];
const EXAM_LENGTH = 5;
/** Идущий экзамен: темы по порядку, номер текущей и сколько решено. */
let exam: { section: string; list: Scene[]; at: number; score: number; over: boolean } | null = null;
/** Ответ уже дан, а уровень разрешает только одну попытку. */
let answered = false;

const strict = () => task !== null && (exam !== null || progress.level === 3);
const tex = (el: HTMLElement, source: string) => katex.render(trTex(source), el, { throwOnError: false, displayMode: true });

/** Переводит то, что написано прямо в index.html. */
function translatePage() {
  document.documentElement.lang = lang;
  $('lang').textContent = lang === 'ru' ? 'EN' : 'RU';
  $('lang').setAttribute('aria-label', lang === 'ru' ? 'Switch to English' : 'Переключить на русский');
  if (lang === 'ru') return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent!.replace(/\s+/g, ' ');
    if (text.trim()) node.textContent = tr(text);
  }
  for (const el of document.querySelectorAll('[placeholder], [aria-label], [alt]')) {
    for (const name of ['placeholder', 'aria-label', 'alt']) {
      const value = el.getAttribute(name);
      if (value && el.id !== 'lang') el.setAttribute(name, tr(value));
    }
  }
}

// надписи на холсте переводятся в одном месте
const fillText = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function (text, x, y, max) {
  fillText.call(this, tr(String(text)), x, y, max as number);
};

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

// Адрес страницы хранит тему (#rainbow), экзамен (#exam-rainbow) или меню химии (#chem).
function route() {
  let hash = location.hash.slice(1);
  // старые ссылки с номером темы продолжают открываться
  if (/^\d+$/.test(hash) && scenes[Number(hash)]) {
    hash = idOf(scenes[Number(hash)]);
    history.replaceState(null, '', `#${hash}`);
  }
  const testing = hash.startsWith('exam-');
  const next = byId.get(testing ? hash.slice(5) : hash);
  const chem = next ? isChemistry(next) : hash === 'chem';
  document.body.classList.toggle('chem', chem);
  $('home').hidden = !!next;
  $('lab').hidden = !next;
  $('back').hidden = !next && !chem;
  const back = $<HTMLAnchorElement>('back');
  back.href = next && chem ? '#chem' : '#';
  back.textContent = tr(next && chem ? '← Химия' : '← Все разделы');
  $('scenes').hidden = !next;
  $('modes').hidden = !next;
  running = false;
  exam = null;
  if (next && testing) startExam(next.section);
  else if (next) open(next, 'lab');
  else renderHome(chem); // звёзды могли измениться
  menuShown = next ? null : chem ? 'chem' : '';
  window.scrollTo({ top: next ? 0 : places[menuShown!] ?? 0, behavior: 'instant' });
}

const goTo = (s: Scene) => { location.hash = idOf(s); };

function startExam(section: string) {
  const own = scenes.filter((s) => s.section === section).map((s) => ({ s, order: Math.random() })).sort((a, b) => a.order - b.order).map((x) => x.s);
  exam = { section, list: Array.from({ length: EXAM_LENGTH }, (_, i) => own[i % own.length]), at: 0, score: 0, over: false };
  open(exam.list[0], 'task');
}

function examButton(section: string) {
  const best = progress.exams[section];
  const first = scenes.find((s) => s.section === section)!;
  const button = tab(tr(best === undefined ? 'Экзамен по разделу' : `Экзамен по разделу · лучший ${best} из ${EXAM_LENGTH}`), false, () => {
    const address = `exam-${idOf(first)}`;
    if (location.hash === `#${address}`) route();
    else location.hash = address;
  });
  button.className = 'exam';
  return button;
}

function renderHome(chem: boolean) {
  const here = scenes.filter((s) => isChemistry(s) === chem);
  const done = here.filter((s) => starsOf(s)).length;
  const stars = here.reduce((sum, s) => sum + starsOf(s), 0);
  $('progress').textContent = tr(done ? `★ Решено задач: ${done} из ${here.length}. Звёзд: ${stars} из ${here.length * 3}` : `Реши задачу в любой теме и получи звезду. Всего тем: ${here.length}.`);
  $('lead').textContent = tr(chem ? 'Химическая лаборатория: собирай атомы, грей вещества и запускай реакции.' : 'Крути значения и смотри, как работают законы физики и математики.');
  $('names').hidden = chem;
  $('portal').hidden = chem;
  $('giants').replaceChildren(...giants.map((g) => {
    const tile = document.createElement('button');
    tile.innerHTML = `<b>${g.letter}</b><span>${tr(g.name)}</span><small>${tr(g.years)}</small><small>${tr(g.gave)}</small>`;
    tile.onclick = () => (g.scene ? goTo(g.scene) : $('workshop').scrollIntoView({ behavior: 'smooth' }));
    return tile;
  }));
  $('cards').replaceChildren(...(chem ? chemistryGroups : groups).map((group) => {
    const block = document.createElement('section');
    block.innerHTML = `<h2>${tr(group.name)}</h2><div class="grid"></div>`;
    const workshop = group.sections[0].name === 'Леонардо';
    if (workshop) block.id = 'workshop';
    // мастерская и химия — карточки с картинками, остальное — списки тем
    const names = group.sections.map((s) => s.name);
    block.querySelector('.grid')!.replaceChildren(...workshop || chem ? scenes.filter((s) => names.includes(s.section)).map(sketchCard) : group.sections.map((section) => {
      const card = document.createElement('article');
      card.innerHTML = `<h3>${tr(section.name)}</h3><p>${tr(section.about)}</p><div class="topics"></div>`;
      card.querySelector('.topics')!.replaceChildren(
        ...scenes.filter((s) => s.section === section.name).map((s) => tab(star(s), false, () => goTo(s))));
      card.append(examButton(section.name));
      return card;
    }));
    if (workshop || chem) block.append(...names.map(examButton));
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
  if (exam) {
    const title = document.createElement('span');
    title.className = 'exam-title';
    title.textContent = tr(`Экзамен: ${exam.section} — задача ${exam.at + 1} из ${EXAM_LENGTH}`);
    $('scenes').replaceChildren(title);
    $('modes').replaceChildren(tab(tr('Выйти'), false, () => goTo(scene)));
    return;
  }
  $('scenes').replaceChildren(...scenes
    .filter((s) => s.section === scene.section)
    .map((s) => tab(star(s), s === scene, () => goTo(s))), examButton(scene.section));
  $('modes').replaceChildren(
    tab(tr('Лаборатория'), mode === 'lab', () => open(scene, 'lab')),
    tab(tr('Задача'), mode === 'task', () => open(scene, 'task')),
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
  answered = false;

  $('title').textContent = tr(scene.title);
  $('subtitle').textContent = tr(scene.subtitle);
  // объяснение — только в лаборатории, чтобы не подсказывать ответ
  const why = $<HTMLDetailsElement>('why');
  why.hidden = mode !== 'lab';
  why.open = false;
  $('why-text').textContent = topics.get(scene.nav)![lang];
  const note = notes.get(scene)!;
  $('source').textContent = tr(note.source);
  const original = $('original');
  original.hidden = !note.sheet;
  if (note.sheet) {
    const [folder, about] = note.sheet;
    const src = `${import.meta.env.BASE_URL}sheets/${folder}/sheet.jpg`;
    original.querySelector('a')!.href = src;
    const img = original.querySelector('img')!;
    img.src = src;
    img.alt = tr(`Лист Леонардо да Винчи: ${about}`);
    original.querySelector('figcaption')!.textContent = tr(`Настоящий лист Леонардо. ${about} Викисклад, общественное достояние. Нажми, чтобы увеличить.`);
  }
  $('more').hidden = !note.link;
  if (note.link) $<HTMLAnchorElement>('more').href = note.link;
  $('record').textContent = tr(note.record ?? '');
  $('record-row').hidden = !note.record;
  $('simplified').textContent = tr(note.simplified);
  $('simplified-row').hidden = !note.simplified;
  $('task').hidden = !task;
  $('next').hidden = !task || exam !== null;
  $('next').textContent = tr('Новая задача');
  $('reset').hidden = false;
  $('run').hidden = false;
  $('levels').hidden = exam !== null;
  $('levels').replaceChildren(...LEVELS.map((name, i) => tab(`${tr(name)} ${'★'.repeat(i + 1)}`, progress.level === i + 1, () => {
    progress.level = i + 1;
    save(progress);
    open(scene, 'task');
  })));
  // лёгкий: подсказка открыта; сложный и экзамен: подсказки нет
  $('hint-btn').hidden = strict();
  $('hint').hidden = !(task && !exam && progress.level === 1);
  if (task) {
    $('task-text').textContent = tr(task.text);
    tex($('hint'), task.hint);
  }
  $('legend').replaceChildren(...scene.legend.map(([color, label]) => {
    const item = document.createElement('span');
    item.style.setProperty('--c', color);
    item.textContent = tr(label);
    return item;
  }));
  canvas.style.cursor = scene.drag ? 'grab' : scene.tap ? 'pointer' : '';
  canvas.style.touchAction = scene.drag ? 'none' : '';
  renderTabs();
  renderParams();
  reset();
}

function renderParams() {
  $('params').replaceChildren(...scene.params.filter(visible).map((p) => {
    const row = document.createElement('label');
    row.style.setProperty('--c', p.color);
    const locked = task !== null && p.key in task.fixed;
    row.innerHTML = `<span>${tr(p.label)}</span><output></output><input type="range" min="${p.min}" max="${p.max}" step="${p.step}">`;
    const input = row.querySelector('input')!;
    const output = row.querySelector('output')!;
    const show = () => { output.textContent = tr(`${String(values[p.key]).replace('.', ',')} ${p.unit}`); };
    input.value = String(values[p.key]);
    input.disabled = locked || answered;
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
  // на сложном уровне и экзамене формулы не показываются
  $('formulas').replaceChildren(...(strict() ? [] : scene.formulas(values, task)).map((source) => {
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
  $('run').textContent = tr('Запустить');
  $<HTMLButtonElement>('run').disabled = false;
  $<HTMLButtonElement>('reset').disabled = false;
  $('result').textContent = '';
  renderFormulas();
  paint();
}

function toggle() {
  if (answered) return;
  if (!running && t >= scene.duration(values, task)) reset();
  running = !running;
  if (running && t === 0) scene.sound?.(values);
  // на телефоне ползунки ниже сцены: поднимаем анимацию в экран
  if (running && matchMedia('(max-width: 820px)').matches) canvas.scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('run').textContent = tr(running ? 'Пауза' : 'Дальше');
  // одна попытка: после запуска ответ уже не поменять
  if (running && strict()) {
    answered = true;
    for (const el of [...$('params').querySelectorAll('input'), $<HTMLButtonElement>('run'), $<HTMLButtonElement>('reset')]) el.disabled = true;
  }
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
  $('run').textContent = tr('Ещё раз');
  if (!task) return;
  const { ok, message } = scene.judge(values, task);
  if (ok) {
    const level = exam ? 2 : progress.level;
    progress.stars[idOf(scene)] = Math.max(starsOf(scene), level);
    save(progress);
    if (!exam) renderTabs();
  }
  $('result').textContent = ok ? `★ ${tr(message)}` : tr(message);
  $('result').style.color = ok ? C.accel : C.force;
  if (exam) {
    if (ok) exam.score++;
    const lastOne = exam.at === EXAM_LENGTH - 1;
    $('next').hidden = false;
    $('next').textContent = tr(lastOne ? 'Результат' : 'Следующая задача');
  }
}

/** «Новая задача», а на экзамене — переход к следующей или итог. */
function next() {
  if (!exam) return open(scene, 'task');
  if (exam.over) return startExam(exam.section);
  if (exam.at < EXAM_LENGTH - 1) {
    exam.at++;
    return open(exam.list[exam.at], 'task');
  }
  exam.over = true;
  const { section, score } = exam;
  progress.exams[section] = Math.max(progress.exams[section] ?? 0, score);
  save(progress);
  $('task-text').textContent = tr(`Экзамен окончен. Решено ${score} из ${EXAM_LENGTH}, оценка ${Math.max(2, score)}.`);
  $('result').textContent = '';
  $('run').hidden = true;
  $('reset').hidden = true;
  $('params').replaceChildren();
  $('next').textContent = tr('Пройти ещё раз');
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
  // искать нужно по тому тексту, который видит читатель
  const seen = scenes.map((s) => ({ nav: tr(s.nav), title: tr(s.title), subtitle: tr(s.subtitle), section: tr(s.section), real: s }));
  const list = find(seen, query.value).map((found) => found.real);
  // без запроса темы собраны по разделам, при поиске — одним списком по важности
  const groupsFound = query.value.trim() ? [['Найдено', list] as const]
    : [...new Set(list.map((s) => s.section))].map((name) => [name, list.filter((s) => s.section === name)] as const);
  $('found').replaceChildren(...groupsFound.flatMap(([name, found]) => {
    const title = document.createElement('h3');
    title.textContent = tr(found.length ? name : 'Ничего не нашлось');
    return [title, ...found.map((s) => {
      const item = document.createElement('button');
      item.className = 'item';
      item.innerHTML = '<span></span><small></small>';
      item.querySelector('span')!.textContent = star(s);
      item.querySelector('small')!.textContent = tr(s.section);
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

function press(e: MouseEvent, first: boolean) {
  if (answered) return;
  const box = canvas.getBoundingClientRect();
  const next = scene.tap?.({ ctx, w: box.width, h: box.height }, values, e.clientX - box.left, e.clientY - box.top, first);
  if (!next || Object.keys(next).some((key) => task && key in task.fixed)) return;
  const { run, ...rest } = next;
  Object.assign(values, rest);
  renderParams();
  reset();
  if (run) toggle();
}

let held = false;
canvas.onpointerdown = (e) => {
  if (!scene.drag || e.button !== 0) return;
  held = true;
  canvas.setPointerCapture(e.pointerId);
  press(e, true);
};
canvas.onpointermove = (e) => { if (held) press(e, false); };
canvas.onpointerup = canvas.onpointercancel = () => { held = false; };
canvas.onclick = (e) => { if (!scene.drag) press(e, true); };

$('run').onclick = toggle;
$('reset').onclick = restore;
$('next').onclick = next;
$('lang').onclick = () => {
  setLang(lang === 'ru' ? 'en' : 'ru');
  location.reload();
};
$('hint-btn').onclick = () => { $('hint').hidden = !$('hint').hidden; };
new ResizeObserver(paint).observe(canvas);
window.addEventListener('hashchange', route);
translatePage();
route();
