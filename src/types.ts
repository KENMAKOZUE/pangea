import type { View } from './draw.ts';

export type Values = Record<string, number>;
export type Mode = 'lab' | 'task';

export interface Param {
  key: string;
  label: string;
  unit: string;
  color: string;
  min: number;
  max: number;
  step: number;
  value: number;
  /** Ползунок только для задачи (например, поле ответа). */
  taskOnly?: boolean;
}

export interface Task {
  text: string;
  /** Заданные условием значения: ползунки заблокированы. */
  fixed: Values;
  /** Ползунки, которые в этой задаче не нужны. */
  hidden?: string[];
  target: number;
  /** Задача идёт на экзамене: точные ответы до отправки не показываются. */
  exam?: boolean;
  /** Попытка одна: сложный уровень или экзамен. */
  single?: boolean;
  /** Подсказка в виде KaTeX. */
  hint: string;
}

export type SectionName = 'Механика' | 'Волны и ток' | 'Космос' | 'Евклид' | 'Архимед' | 'Пифагор' | 'Анализ' | 'Числа' | 'Леонардо' | 'Астрономия' | 'Электромагнетизм' | 'Вероятность' | 'Алгоритмы' | 'Атомы' | 'Вещества' | 'Реакции' | 'Биология' | 'Графы' | 'Относительность' | 'Логика' | 'Земля' | 'Человек' | 'Фигуры' | 'Кванты и ядро';

export interface Scene {
  section: SectionName;
  /** Звук при запуске (по клику пользователя). */
  sound?(p: Values): void;
  nav: string;
  title: string;
  subtitle: string;
  /** Подзаголовок в режиме задачи, если обычный выдаёт ответ. */
  taskSubtitle?: string;
  params: Param[];
  legend: [color: string, label: string][];
  timeScale?: number;
  makeTask(): Task;
  formulas(p: Values, task: Task | null): string[];
  duration(p: Values, task: Task | null): number;
  /** Сцена движется и без запуска: её перерисовывают постоянно. */
  alive?: boolean;
  /** Что показать на картинке-карточке, если сцена строится нажатиями. */
  sample?: Values;
  /** Пример решения для задач, которые решаются нажатиями. */
  solve?(task: Task): Values;
  /** Сцену можно тянуть мышью: tap вызывается и при движении с нажатой кнопкой. */
  drag?: boolean;
  /** Нажатие по сцене: вернуть новые значения ползунков; `run: 1` запускает анимацию. first — кнопку только что нажали. */
  tap?(view: View, p: Values, x: number, y: number, first?: boolean): Values | null;
  /** Действия без мыши: кнопки для клавиатуры и экранных дикторов. */
  moves?(p: Values): { label: string; set: Values }[];
  /** Текстовое описание того, что сейчас на рисунке, для экранных дикторов. */
  status?(p: Values): string;
  /** clock — время в секундах для фонового движения. */
  draw(view: View, p: Values, t: number, task: Task | null, clock?: number): void;
  judge(p: Values, task: Task): { ok: boolean; message: string };
}
