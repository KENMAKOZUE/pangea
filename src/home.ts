// Главный экран: расшифровка названия.
import { lever } from './scenes/archimedes.ts';
import { law1 } from './scenes/law1.ts';
import { galton } from './scenes/numbers.ts';
import { binary } from './scenes/codes.ts';
import { crystals } from './scenes/chemlab.ts';
import { seasons } from './scenes/earth.ts';
import type { Scene } from './types.ts';

export interface Giant {
  letter: string;
  name: string;
  years: string;
  gave: string;
  /** Тема, которая открывается по нажатию; без неё — переход к планам. */
  scene?: Scene;
}

export const giants: Giant[] = [
  { letter: 'P', name: 'Пастер', years: '1822–1895', gave: 'Кристаллы, микробы и прививки: химия и биология', scene: crystals },
  { letter: 'A', name: 'Архимед', years: 'ок. 287–212 до н. э.', gave: 'Рычаг, плавание тел, число π: физика', scene: lever },
  { letter: 'N', name: 'Ньютон', years: '1643–1727', gave: 'Законы движения и тяготения: физика и космос', scene: law1 },
  { letter: 'G', name: 'Гаусс', years: '1777–1855', gave: 'Числа и «колокол» случайностей: математика', scene: galton },
  { letter: 'E', name: 'Эратосфен', years: 'ок. 276–194 до н. э.', gave: 'Измерил Землю и дал имя географии', scene: seasons },
  { letter: 'A', name: 'Ада Лавлейс', years: '1815–1852', gave: 'Одна из первых программ: информатика', scene: binary },
];
