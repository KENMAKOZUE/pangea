import katex from 'katex';
import 'katex/dist/katex.min.css';
import './style.css';
import { C } from './colors.ts';
import { COVERS } from './covers.ts';
import { find } from './find.ts';
import { giants } from './home.ts';
import { lang, loadEnglish, setLang, tr, trTex } from './i18n.ts';
import { load, save } from './progress.ts';
import { TOPICS } from './why.ts';
import type { View } from './draw.ts';
import { notes, pages, scenes, type Page } from './scenes/index.ts';
import type { explain as ExplainMap } from './explain.ts';
import type { sources as SourceMap } from './sources.ts';
import { FRESH } from './fresh.ts';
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
const pageById = new Map(pages.map((p) => [p.id, p]));
const pageOf = (s: Scene) => pages.find((p) => p.sections.includes(s.section))!;
const scenesOf = (p: Page) => p.sections.flatMap((name) => scenes.filter((s) => s.section === name));

const LEVELS = ['Лёгкий', 'Средний', 'Сложный'];
const EXAM_LENGTH = 5;
/** Идущий экзамен: темы по порядку, номер текущей и сколько решено. */
let exam: { page: Page; list: Scene[]; at: number; score: number; over: boolean } | null = null;
/** Ответ уже дан, а уровень разрешает только одну попытку. */
let answered = false;
/** Человек уже трогал ползунки или рисунок: до этого «ответом» считается стартовое значение, и засчитывать его нельзя. */
let touched = false;
/** Где экзаменационная задача: ещё не отвечали, ответ запущен или уже проверен. */
type Phase = 'new' | 'started' | 'judged';
let phase: Phase = 'new';
/** Тема, которую открывали последней: к её карточке возвращается фокус. */
let lastOpened = '';
let lastPage = '';
/** Первый показ экрана фокус не двигает: иначе страница при загрузке «перепрыгнет». */
let settled = false;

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

// Где пользователь остановился в каждом меню, чтобы «назад» возвращал на то же место.
const places: Record<string, number> = {};
/** Какое меню на экране ('' — главная, иначе адрес раздела), null — открыта тема. */
let menuShown: string | null = null;
history.scrollRestoration = 'manual';
const keepPlace = () => { if (menuShown !== null) places[menuShown] = window.scrollY; };
window.addEventListener('scroll', keepPlace, { passive: true });
// событие прокрутки может запоздать, поэтому запоминаем ещё и в момент нажатия, до перехода
document.addEventListener('click', keepPlace, true);

/** С карточки раздела тема открывается сразу на задаче, из поиска — в лаборатории. */
let wanted: Mode = 'lab';

// Адрес страницы хранит раздел (#physics), тему (#rainbow) или итоговый экзамен (#exam-physics).
function route() {
  let hash = location.hash.slice(1);
  // старые ссылки с номером темы продолжают открываться
  if (/^\d+$/.test(hash) && scenes[Number(hash)]) {
    hash = idOf(scenes[Number(hash)]);
    history.replaceState(null, '', `#${hash}`);
  }
  const testing = hash.startsWith('exam-') ? pageById.get(hash.slice(5)) : undefined;
  const next = byId.get(hash);
  const page = testing ?? (next ? pageOf(next) : pageById.get(hash));
  const inLab = !!(next || testing);
  document.body.classList.toggle('chem', page?.id === 'chem');
  $('home').hidden = !!page;
  $('page').hidden = !page || inLab;
  $('lab').hidden = !inLab;
  // на странице раздела кнопка «назад» стоит слева над экзаменом
  $('back').hidden = !inLab;
  const back = $<HTMLAnchorElement>('back');
  back.href = `#${page?.id ?? ''}`;
  back.textContent = page ? tr(`← ${page.name}`) : '';
  $('scenes').hidden = !inLab;
  $('modes').hidden = !inLab;
  running = false;
  exam = null;
  if (testing) startExam(testing);
  else if (next) open(next, wanted);
  else if (page) renderPage(page); // звёзды могли измениться
  else renderHome();
  wanted = 'lab';
  menuShown = inLab ? null : page?.id ?? '';
  if (!inLab && settled) {
    // вернулись из темы: фокус на её карточке, иначе на заголовок экрана
    const card = document.querySelector<HTMLElement>(page ? `[data-topic="${lastOpened}"]` : `[data-page="${lastPage}"]`);
    (card ?? ($('page-title').offsetParent ? $('page-title') : null))?.focus({ preventScroll: true });
  }
  settled = true;
  window.scrollTo({ top: inLab ? 0 : places[menuShown!] ?? 0, behavior: 'instant' });
}

const goTo = (s: Scene, how: Mode = 'lab') => {
  wanted = how;
  location.hash = idOf(s);
};

const EXAM_KEY = 'pangea-exam';
interface SavedExam { page: string; ids: string[]; at: number; score: number; phase: Phase; task: Task | null }

/** Незаконченный экзамен хранится в браузере: обновление страницы и смена языка его не теряют. */
function saveExam() {
  try {
    if (!exam || exam.over) localStorage.removeItem(EXAM_KEY);
    else localStorage.setItem(EXAM_KEY, JSON.stringify({ page: exam.page.id, ids: exam.list.map(idOf), at: exam.at, score: exam.score, phase, task } satisfies SavedExam));
  } catch {
    /* хранить негде */
  }
}

function readExam(pageId: string): SavedExam | null {
  try {
    const saved = JSON.parse(localStorage.getItem(EXAM_KEY) ?? 'null') as SavedExam | null;
    const fine = saved && saved.page === pageId && Array.isArray(saved.ids) && saved.ids.length === EXAM_LENGTH && saved.ids.every((id) => byId.has(id))
      && Number.isInteger(saved.at) && saved.at >= 0 && saved.at < EXAM_LENGTH && Number.isInteger(saved.score) && saved.score >= 0 && saved.score <= EXAM_LENGTH;
    return fine ? saved : null;
  } catch {
    return null;
  }
}

function startExam(page: Page) {
  const saved = readExam(page.id);
  // после смены языка страница перезагружается, и экзамен продолжается сам
  const silent = sessionStorage.getItem('pangea-resume') === '1';
  sessionStorage.removeItem('pangea-resume');
  if (saved && (silent || confirm(tr(`Есть незаконченный экзамен: задача ${saved.at + 1} из ${EXAM_LENGTH}. Продолжить? «Отмена» начнёт новый.`)))) {
    exam = { page, list: saved.ids.map((id) => byId.get(id)!), at: saved.at, score: saved.score, over: false };
    // задачу, на которую уже ответили или начали отвечать, второй раз не дают
    if (saved.phase !== 'new') {
      exam.at++;
      if (exam.at >= EXAM_LENGTH) {
        open(exam.list[EXAM_LENGTH - 1], 'task');
        return endExam();
      }
      return open(exam.list[exam.at], 'task');
    }
    return open(exam.list[exam.at], 'task', saved.task ?? undefined);
  }
  const own = scenesOf(page).map((s) => ({ s, order: Math.random() })).sort((a, b) => a.order - b.order).map((x) => x.s);
  exam = { page, list: Array.from({ length: EXAM_LENGTH }, (_, i) => own[i % own.length]), at: 0, score: 0, over: false };
  open(exam.list[0], 'task');
}

/** «Решено N из M» для списка тем. */
function solved(list: Scene[]) {
  const done = list.filter((s) => starsOf(s)).length;
  const stars = list.reduce((sum, s) => sum + starsOf(s), 0);
  return done ? `★ Решено задач: ${done} из ${list.length}. Звёзд: ${stars} из ${list.length * 3}` : `Реши задачу в любой теме и получи звезду. Всего тем: ${list.length}.`;
}

/** Картинки тем рисуются самими сценами, по одному разу. */
const drawings = new Map<Scene, HTMLCanvasElement>();

function picture(s: Scene) {
  let drawing = drawings.get(s);
  if (drawing) return drawing;
  drawing = document.createElement('canvas');
  drawing.width = 720;
  drawing.height = 480;
  const pen = drawing.getContext('2d')!;
  pen.scale(1.5, 1.5);
  const start = Object.fromEntries(s.params.map((p) => [p.key, p.value]));
  Object.assign(start, s.sample);
  try {
    s.draw({ ctx: pen, w: 480, h: 320 }, start, Math.min(30, s.duration(start, null)) * 0.7, null);
  } catch {
    // сбой одной миниатюры не должен ломать весь список: остаётся тёмная заглушка
    pen.fillStyle = '#10142a';
    pen.fillRect(0, 0, 480, 320);
  }
  drawings.set(s, drawing);
  return drawing;
}

/** Карточка: сверху обложка или картинка, под ней название, пояснение и отметка. */
function card(top: HTMLElement, name: string, about: string, mark: string, color: string, onClick: () => void, id?: { kind: 'topic' | 'page'; value: string }, fresh = false) {
  const el = document.createElement('button');
  if (fresh) el.append(Object.assign(document.createElement('i'), { className: 'new', textContent: tr('Новое!') }));
  el.className = 'sketch';
  if (id) el.dataset[id.kind] = id.value;
  el.style.setProperty('--c', color);
  if (name) el.append(Object.assign(document.createElement('b'), { textContent: name.replace(/^Wikipedia: /, '') }));
  el.append(Object.assign(document.createElement('small'), { textContent: about }));
  if (mark) el.append(Object.assign(document.createElement('em'), { textContent: mark }));
  el.prepend(top);
  el.onclick = onClick;
  return el;
}

/** Обложка раздела: знак темы и название его цветом. */
function cover(p: Page) {
  const el = document.createElement('span');
  el.className = 'cover';
  el.innerHTML = `<svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${COVERS[p.id]}</svg><strong></strong>`;
  el.querySelector('strong')!.textContent = tr(p.name);
  return el;
}

const topicCard = (s: Scene) => card(picture(s), tr(s.nav), tr(s.subtitle),
  starsOf(s) ? `${'★'.repeat(starsOf(s))} ${tr('Решено')}` : '', pageOf(s).color, () => goTo(s), { kind: 'topic', value: idOf(s) }, FRESH.has(s.nav));

function renderHome() {
  $('progress').textContent = tr(solved(scenes));
  $('giants').replaceChildren(...giants.map((g) => {
    const tile = document.createElement('button');
    tile.innerHTML = `<b>${g.letter}</b><span>${tr(g.name)}</span><small>${tr(g.years)}</small><small>${tr(g.gave)}</small>`;
    tile.onclick = () => goTo(g.scene);
    return tile;
  }));
  $('cards').replaceChildren(...pages.map((p) => {
    const own = scenesOf(p);
    const done = own.filter((s) => starsOf(s)).length;
    return card(cover(p), '', tr(p.about), done ? tr(`★ Решено ${done} из ${own.length}`) : tr(`Тем: ${own.length}`), p.color, () => { location.hash = p.id; }, { kind: 'page', value: p.id });
  }));
  renderResults();
}

/** Поиск на главной: пока в поле что-то есть, вместо разделов виден список тем. */
function renderResults() {
  const words = $<HTMLInputElement>('search').value.trim();
  $('overview').hidden = !!words;
  $('results').hidden = !words;
  if (!words) return;
  const found = search(words);
  $('results').replaceChildren(...(found.length ? found.map((s) => item(s, () => goTo(s))) : [Object.assign(document.createElement('p'), { textContent: tr('Ничего не нашлось') })]));
}

function renderPage(page: Page) {
  $('page').style.setProperty('--c', page.color);
  $('page-title').textContent = tr(page.name);
  $('page-about').textContent = tr(page.about);
  $('page-progress').textContent = tr(solved(scenesOf(page)));
  const best = progress.exams[page.name];
  $('final').textContent = tr(best === undefined ? 'Итоговый экзамен' : `Итоговый экзамен · лучший ${best} из ${EXAM_LENGTH}`);
  $('final').onclick = () => {
    const address = `exam-${page.id}`;
    if (location.hash === `#${address}`) route();
    else location.hash = address;
  };
  $('topics').replaceChildren(...page.sections.map((name) => {
    const block = document.createElement('section');
    // один подраздел называется так же, как вся страница, — заголовок не нужен
    if (page.sections.length > 1) block.append(Object.assign(document.createElement('h3'), { textContent: tr(name) }));
    const grid = document.createElement('div');
    grid.className = 'grid';
    grid.append(...scenes.filter((s) => s.section === name).map(topicCard));
    block.append(grid);
    return block;
  }));
}

function renderTabs() {
  if (exam) {
    const title = document.createElement('span');
    title.className = 'exam-title';
    title.textContent = tr(`Экзамен: ${exam.page.name} — задача ${exam.at + 1} из ${EXAM_LENGTH}`);
    $('scenes').replaceChildren(title);
    $('modes').replaceChildren(tab(tr('Выйти'), false, () => { location.hash = exam!.page.id; }));
    return;
  }
  $('scenes').replaceChildren(...scenes
    .filter((s) => s.section === scene.section)
    .map((s) => tab(star(s), s === scene, () => goTo(s))));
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

/** Стартовые значения. В задаче они не должны сразу быть верным ответом: тогда подбирается другое положение ползунка. */
function startValues(): Values {
  const start: Values = Object.fromEntries(scene.params.map((p) => [p.key, p.value]));
  Object.assign(start, task?.fixed);
  if (!task || !scene.judge(start, task).ok) return start;
  for (const p of scene.params) {
    if (p.key in task.fixed) continue;
    const mid = Math.round((p.min + (p.max - p.min) / 3) / p.step) * p.step;
    for (const v of [p.min, p.max, mid]) {
      const tried = { ...start, [p.key]: Number(v.toFixed(6)) };
      if (!scene.judge(tried, task).ok) return tried;
    }
  }
  return start;
}

/** Пояснения и источники грузятся отдельными файлами уже после первого экрана. */
let explain: typeof ExplainMap | undefined;
let sources: typeof SourceMap | undefined;
const details = Promise.all([import('./explain.ts'), import('./sources.ts')]).then(([e, so]) => {
  explain = e.explain;
  sources = so.sources;
});

function fillExplain() {
  const text = explain?.get(scene.nav)?.[lang];
  $('explain').hidden = !text || mode !== 'lab';
  if (text) {
    $('explain-intro').textContent = text.intro;
    $('explain-terms').replaceChildren(...text.terms.flatMap(([term, def]) => {
      const dt = Object.assign(document.createElement('dt'), { textContent: term });
      const dd = Object.assign(document.createElement('dd'), { textContent: def });
      return [dt, dd];
    }));
  }
}

function fillSources() {
  if (!sources) {
    $('method').hidden = true;
    return;
  }
  const [verified, links] = sources.get(scene.nav) ?? [false, []];
  $('method-status').textContent = tr(verified ? '✔ Подтверждено источниками: формула, числа, имена и даты сошлись.' : '◐ Подтверждено частично: закон сошёлся, но часть чисел, имён или дат ещё не найдена в источниках.');
  $('method-links').replaceChildren(...links.map(([kind, name, href]) => {
    const li = document.createElement('li');
    const a = Object.assign(document.createElement('a'), { href, target: '_blank', rel: 'noopener', textContent: name.replace(/^Wikipedia: /, '') });
    li.append(`${tr(kind === 'book' ? 'Учебник' : kind === 'wiki' ? 'Википедия' : 'Источник')}: `, a);
    return li;
  }));
  $('method').hidden = links.length === 0;
}

function open(next: Scene, nextMode: Mode, restored?: Task) {
  scene = next;
  mode = nextMode;
  task = mode === 'task' ? restored ?? scene.makeTask() : null;
  if (task) {
    task.exam = exam !== null;
    task.single = exam !== null || progress.level === 3;
  }
  values = startValues();
  answered = false;
  touched = false;
  phase = 'new';
  lastOpened = idOf(scene);
  lastPage = pageOf(scene).id;
  if (exam) saveExam();

  $('title').textContent = tr(scene.title);
  $('subtitle').textContent = tr(task && scene.taskSubtitle ? scene.taskSubtitle : scene.subtitle);
  // объяснение — только в лаборатории, чтобы не подсказывать ответ
  const why = $<HTMLDetailsElement>('why');
  why.hidden = mode !== 'lab';
  why.open = false;
  $('why-text').textContent = topics.get(scene.nav)![lang];
  fillExplain();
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
  fillSources();
  $('task').hidden = !task;
  $('next').hidden = !task || exam !== null;
  $('next').textContent = tr('Новая задача');
  $('reset').hidden = false;
  $('defaults').hidden = false;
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
  // читающая с экрана программа должна услышать новое условие или заголовок, а не остаться на пропавшей кнопке
  if (settled) (task ? $('task-text') : $('title')).focus({ preventScroll: true });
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
      touched = true;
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

/** «Перезапустить» убирает анимацию и то, что построено нажатиями; ползунки остаются. */
function restore() {
  for (const key of Object.keys(values)) if (!scene.params.some((p) => p.key === key)) delete values[key];
  reset();
}

/** «Исходные значения» возвращает и ползунки: к начальным, а в задаче — к условию. */
function defaults() {
  if (answered) return;
  values = startValues();
  touched = false;
  renderParams();
  reset();
}

/** Кнопки ходов для тех, кто не пользуется мышью, и текст о том, что сейчас на рисунке. */
function renderMoves() {
  const box = $('moves');
  const had = box.contains(document.activeElement);
  const list = scene.moves && !answered ? scene.moves(values) : [];
  box.hidden = list.length === 0;
  box.replaceChildren(...list.map(({ label, set }) => {
    const b = document.createElement('button');
    b.textContent = tr(label);
    b.onclick = () => applyChange(set);
    return b;
  }));
  if (had) box.querySelector('button')?.focus();
  $('status').textContent = scene.status ? tr(scene.status(values)) : '';
}

/** Меняет значения от нажатия на рисунок или кнопки. Фиксированные условием поля трогать нельзя, а те же значения — можно. */
function applyChange(next: Values): boolean {
  if (answered) return false;
  const changed = Object.keys(next).filter((key) => next[key] !== values[key]);
  if (task && changed.some((key) => key in task!.fixed)) return false;
  touched = true;
  const { run, ...rest } = next;
  Object.assign(values, rest);
  renderParams();
  reset();
  if (run) toggle();
  return true;
}

function reset() {
  t = 0;
  running = false;
  $('run').textContent = tr('Запустить');
  $<HTMLButtonElement>('run').disabled = false;
  $<HTMLButtonElement>('reset').disabled = false;
  $<HTMLButtonElement>('defaults').disabled = false;
  $('result').textContent = '';
  renderFormulas();
  renderMoves();
  paint();
}

function toggle() {
  if (answered) return;
  // стартовое положение ползунков не должно засчитываться как ответ
  if (task && !touched && !running) {
    $('result').textContent = tr('Сначала выбери ответ: подвинь ползунок или нажми на рисунок.');
    $('result').style.color = C.force;
    return;
  }
  if (!running && t >= scene.duration(values, task)) reset();
  running = !running;
  if (running && t === 0) scene.sound?.(values);
  // на телефоне ползунки ниже сцены: поднимаем анимацию в экран
  if (running && matchMedia('(max-width: 820px)').matches) canvas.scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('run').textContent = tr(running ? 'Пауза' : 'Дальше');
  // одна попытка: после запуска ответ уже не поменять
  if (running && strict()) {
    answered = true;
    if (exam) {
      // балл начисляется в момент отправки, чтобы обновление страницы до конца анимации его не потеряло
      if (task && scene.judge(values, task).ok) exam.score++;
      phase = 'started';
      saveExam();
    }
    renderMoves();
    for (const el of [...$('params').querySelectorAll('input'), $<HTMLButtonElement>('run'), $<HTMLButtonElement>('reset'), $<HTMLButtonElement>('defaults')]) el.disabled = true;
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
    phase = 'judged';
    saveExam();
    const lastOne = exam.at === EXAM_LENGTH - 1;
    $('next').hidden = false;
    $('next').textContent = tr(lastOne ? 'Результат' : 'Следующая задача');
  }
}

/** «Новая задача», а на экзамене — переход к следующей или итог. */
function next() {
  if (!exam) return open(scene, 'task');
  if (exam.over) return startExam(exam.page);
  if (exam.at < EXAM_LENGTH - 1) {
    exam.at++;
    return open(exam.list[exam.at], 'task');
  }
  endExam();
}

function endExam() {
  if (!exam) return;
  exam.over = true;
  saveExam();
  const { page, score } = exam;
  progress.exams[page.name] = Math.max(progress.exams[page.name] ?? 0, score);
  save(progress);
  $('task-text').textContent = tr(`Экзамен окончен. Решено ${score} из ${EXAM_LENGTH}, оценка ${Math.max(2, score)}.`);
  $('result').textContent = '';
  $('run').hidden = true;
  $('reset').hidden = true;
  $('defaults').hidden = true;
  $('moves').hidden = true;
  $('params').replaceChildren();
  $('next').hidden = false;
  $('next').textContent = tr('Пройти ещё раз');
  $('next').focus({ preventScroll: true });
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

/** Искать нужно по тому тексту, который видит читатель. */
function search(words: string) {
  const seen = scenes.map((s) => ({ nav: tr(s.nav), title: tr(s.title), subtitle: tr(s.subtitle), section: tr(s.section), real: s }));
  return find(seen, words).map((found) => found.real);
}

/** Строка в списке тем: название и раздел. */
function item(s: Scene, onClick: () => void) {
  const el = document.createElement('button');
  el.className = 'item';
  el.innerHTML = '<span></span><small></small>';
  el.querySelector('span')!.textContent = star(s);
  el.querySelector('small')!.textContent = tr(s.section);
  el.onclick = onClick;
  return el;
}

function renderFound() {
  const list = search(query.value);
  // без запроса темы собраны по разделам, при поиске — одним списком по важности
  const groupsFound = query.value.trim() ? [['Найдено', list] as const]
    : [...new Set(list.map((s) => s.section))].map((name) => [name, list.filter((s) => s.section === name)] as const);
  $('found').replaceChildren(...groupsFound.flatMap(([name, found]) => {
    const title = document.createElement('h3');
    title.textContent = tr(found.length ? name : 'Ничего не нашлось');
    return [title, ...found.map((s) => item(s, () => { menu.close(); goTo(s); }))];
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
  // одиночный «/» в поле ввода — это символ, а не вызов меню
  if (e.key === '/' && (e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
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
  if (next) applyChange(next);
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
$('defaults').onclick = defaults;
$('next').onclick = next;
$('lang').onclick = () => {
  // продолжать без вопроса нужно только настоящий незаконченный экзамен
  if (exam && !exam.over) sessionStorage.setItem('pangea-resume', '1');
  setLang(lang === 'ru' ? 'en' : 'ru');
  location.reload();
};
$('hint-btn').onclick = () => { $('hint').hidden = !$('hint').hidden; };
new ResizeObserver(paint).observe(canvas);
window.addEventListener('hashchange', route);
if (lang === 'en') await loadEnglish();
translatePage();
$('menu-links').replaceChildren(...[['#', 'Главная'], ...pages.map((p) => [`#${p.id}`, p.name])].map(([href, name]) => Object.assign(document.createElement('a'), { href, textContent: tr(name) })));
$('search').oninput = renderResults;
$('search').onkeydown = (e) => {
  if (e.key === 'Enter') $('results').querySelector('button')?.click();
};
route();
// когда пояснения подгрузились, дописываем их в уже открытую тему
void details.then(() => {
  if (location.hash.slice(1) !== lastOpened) return;
  fillExplain();
  fillSources();
});
