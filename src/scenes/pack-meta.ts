// Сведения о новых темах: пометка «откуда», «почему так», пояснение под рисунком и источники.
import type { Source } from '../sources.ts';
import { packMeta2 } from './pack2-meta.ts';
import { packMeta3 } from './pack3-meta.ts';
import { packMeta4 } from './pack4-meta.ts';
import { packMeta5 } from './pack5-meta.ts';
import { packMeta6 } from './pack6-meta.ts';
import { packMeta7 } from './pack7-meta.ts';
import { packMeta8 } from './pack8-meta.ts';
import { packMeta9 } from './pack9-meta.ts';
import { packMeta10 } from './pack10-meta.ts';
import { packMeta11 } from './pack11-meta.ts';

export interface Meta {
  nav: string;
  id: string;
  /** Откуда закон и что на рисунке упрощено. */
  origin: string;
  simplified: string;
  why: [ru: string, en: string];
  explain: { ru: { intro: string; terms: [string, string][] }; en: { intro: string; terms: [string, string][] } };
  /** Подтверждена ли тема полностью и по каким страницам. */
  checked: [done: boolean, list: Source[]];
}

const W = 'https://ru.wikipedia.org/wiki/';
const WE = 'https://en.wikipedia.org/wiki/';

export const packMeta: Meta[] = [
  {
    nav: 'Закон Гука',
    id: 'hooke',
    origin: 'Роберт Гук, 1660 год («каково растяжение, такова и сила»); период T = 2π√(m/k) выводится из второго закона Ньютона.',
    simplified: 'Пружина считается невесомой и идеальной, трения нет; растяжение показано условным масштабом.',
    why: ['Чем жёстче пружина, тем сильнее она возвращает груз, и тем быстрее он колеблется. Чем тяжелее груз, тем он инертнее и колеблется медленнее. Поэтому период растёт как √m и падает как √k.', 'The stiffer the spring, the harder it pulls the mass back and the faster it oscillates. The heavier the mass, the more inertia it has and the slower it moves. So the period grows as √m and falls as √k.'],
    explain: {
      ru: {
        intro: 'Слева груз на пружине: жёлтая линия отмечает положение равновесия, где сила тяжести уравновешена упругостью. Справа график: как груз смещается со временем после того, как его оттянули и отпустили. Расстояние между соседними пунктирными линиями — один период.',
        terms: [['k', 'Жёсткость пружины: сколько ньютонов нужно, чтобы растянуть её на один метр (Н/м).'], ['T', 'Период: время одного полного колебания, секунды.'], ['Растяжение в равновесии', 'x₀ = mg/k: насколько пружина растянута под весом неподвижного груза.'], ['F = −kx', 'Закон Гука: сила упругости направлена против смещения и пропорциональна ему.']],
      },
      en: {
        intro: 'On the left a mass hangs from a spring: the yellow line marks the equilibrium position where gravity balances the spring force. On the right is a graph of how the mass moves after it is pulled down and released. The distance between neighbouring dashed lines is one period.',
        terms: [['k', 'Spring constant: how many newtons it takes to stretch the spring by one metre (N/m).'], ['T', 'Period: the time of one full oscillation, in seconds.'], ['Stretch at equilibrium', 'x₀ = mg/k: how far the spring is stretched under the weight of the resting mass.'], ['F = −kx', "Hooke's law: the spring force points against the displacement and is proportional to it."]],
      },
    },
    checked: [false, [['wiki', 'Wikipedia (RU): Закон Гука', `${W}Закон_Гука`], ['wiki', 'Wikipedia: Hooke\'s law', `${WE}Hooke%27s_law`], ['wiki', 'Wikipedia: Harmonic oscillator', `${WE}Harmonic_oscillator`]]],
  },
  {
    nav: 'Наклонная плоскость',
    id: 'incline',
    origin: 'Разложение силы тяжести на составляющие вдоль склона и перпендикулярно ему; закон сухого трения Амонтона — Кулона.',
    simplified: 'Трение считается одинаковым в покое и при скольжении, брусок не вращается.',
    why: ['Вдоль склона тянет mg·sin α, а трение держит с силой не больше μ·mg·cos α. Масса сокращается: брусок поедет, когда sin α > μ·cos α, то есть tg α > μ, и это не зависит от его массы.', 'Along the slope gravity pulls with mg·sin α, and friction holds with at most μ·mg·cos α. The mass cancels: the block slides when sin α > μ·cos α, that is tan α > μ, whatever its mass.'],
    explain: {
      ru: {
        intro: 'Брусок лежит на склоне, и от его центра идут стрелки сил: красная — тяжесть, зелёная — реакция опоры, жёлтая — трение, синяя — составляющая тяжести вдоль склона. Пока жёлтая стрелка не короче синей, брусок стоит; когда синяя побеждает, он едет вниз.',
        terms: [['α', 'Угол наклона склона к горизонту.'], ['μ', 'Коэффициент трения: во сколько раз наибольшая сила трения меньше силы, прижимающей брусок.'], ['N', 'Сила реакции опоры: давит перпендикулярно склону и равна mg·cos α.'], ['tg α = μ', 'Критический угол: при нём брусок едва начинает скользить.']],
      },
      en: {
        intro: 'A block rests on a slope and force arrows start at its centre: red is gravity, green is the normal force, yellow is friction and blue is the part of gravity along the slope. While the yellow arrow is not shorter than the blue one the block stays; when blue wins, it slides down.',
        terms: [['α', 'The angle of the slope above the horizontal.'], ['μ', 'Friction coefficient: how many times the largest friction force is smaller than the force pressing the block on the surface.'], ['N', 'The normal force: it pushes perpendicular to the slope and equals mg·cos α.'], ['tan α = μ', 'The critical angle: at it the block just starts to slide.']],
      },
    },
    checked: [false, [['wiki', 'Wikipedia (RU): Наклонная плоскость', `${W}Наклонная_плоскость`], ['wiki', 'Wikipedia: Inclined plane', `${WE}Inclined_plane`], ['wiki', 'Wikipedia: Friction', `${WE}Friction`]]],
  },
  {
    nav: 'Парниковый эффект',
    id: 'greenhouse',
    origin: 'Однослойная модель атмосферы: энергия Солнца S(1−A)/4 равна тепловому излучению Земли, часть которого поглощается воздухом (закон Стефана — Больцмана).',
    simplified: 'Атмосфера взята одним тонким слоем с одной долей поглощения; конвекция, облака и океан не учтены. При ε = 0,78 получается примерно 288 К, как в жизни.',
    why: ['Земля получает свет и должна отдавать столько же тепла. Воздух задерживает часть теплового излучения и возвращает его вниз, поэтому поверхности приходится нагреться сильнее, чтобы вытолкнуть то же количество энергии в космос.', 'The Earth receives sunlight and must give back as much heat. The air traps part of the thermal radiation and sends it down, so the surface has to be warmer to push the same amount of energy out into space.'],
    explain: {
      ru: {
        intro: 'Жёлтые точки — солнечный свет, он проходит воздух и греет землю. Красные точки — тепло земли: часть уходит в космос, часть застревает в воздухе, и фиолетовые точки возвращают её вниз. Справа график: чем больше доля задержанного тепла, тем теплее поверхность.',
        terms: [['ε', 'Доля теплового излучения Земли, которую поглощает воздух (от 0 до 1).'], ['Альбедо A', 'Доля солнечного света, отражённая облаками, льдом и поверхностью.'], ['S', 'Солнечная постоянная: около 1361 Вт/м² на границе атмосферы.'], ['σ', 'Постоянная Стефана — Больцмана: связывает температуру с мощностью излучения.']],
      },
      en: {
        intro: 'Yellow dots are sunlight: it passes through the air and warms the ground. Red dots are heat from the ground: some escapes into space, some is trapped by the air, and the purple dots send it back down. On the right is a graph: the larger the share of trapped heat, the warmer the surface.',
        terms: [['ε', "The share of the Earth's thermal radiation absorbed by the air (from 0 to 1)."], ['Albedo A', 'The share of sunlight reflected by clouds, ice and the surface.'], ['S', 'The solar constant: about 1361 W/m² at the top of the atmosphere.'], ['σ', 'The Stefan–Boltzmann constant: it links temperature to radiated power.']],
      },
    },
    checked: [false, [['wiki', 'Wikipedia (RU): Парниковый эффект', `${W}Парниковый_эффект`], ['wiki', 'Wikipedia: Greenhouse effect', `${WE}Greenhouse_effect`], ['wiki', 'Wikipedia: Stefan–Boltzmann law', `${WE}Stefan%E2%80%93Boltzmann_law`]]],
  },
  {
    nav: 'Эпидемия',
    id: 'epidemic',
    origin: 'Модель SIR Кермака и Маккендрика, 1927 год: население делится на восприимчивых, больных и выздоровевших.',
    simplified: 'Все люди одинаковы и встречаются случайно, болезнь длится 7 суток, иммунитет после неё пожизненный, рождения и смертей нет.',
    why: ['Пока больной заражает больше одного человека, число больных растёт. Если привита доля v, то на каждого больного приходится (1−v) восприимчивых, и вспышка гаснет при R₀(1−v) ≤ 1, то есть v ≥ 1 − 1/R₀.', 'While a sick person infects more than one other, cases grow. If a share v is vaccinated, only (1−v) of contacts are susceptible, and the outbreak dies out when R₀(1−v) ≤ 1, that is v ≥ 1 − 1/R₀.'],
    explain: {
      ru: {
        intro: 'Слева толпа: каждая точка — человек. Белые ещё могут заболеть, красные больны, зелёные переболели, синие привиты. Справа кривые долей: красная показывает, как вспышка растёт и затихает. Ползунками меняй заразность болезни и долю привитых.',
        terms: [['R₀', 'Базовое репродуктивное число: сколько людей заражает один больной в полностью восприимчивой толпе.'], ['Привито', 'Доля людей, которые не заразятся и не передадут болезнь дальше.'], ['Коллективный иммунитет', 'Состояние, когда привитых так много, что цепочка заражений обрывается сама.'], ['Пик', 'Наибольшая доля больных одновременно: от неё зависит нагрузка на больницы.']],
      },
      en: {
        intro: 'On the left is a crowd: each dot is a person. White can still fall ill, red are sick, green have recovered and blue are vaccinated. On the right are curves of the shares: the red one shows how the outbreak grows and fades. Use the sliders to change how contagious the disease is and how many are vaccinated.',
        terms: [['R₀', 'The basic reproduction number: how many people one sick person infects in a fully susceptible crowd.'], ['Vaccinated', 'The share of people who will neither catch the disease nor pass it on.'], ['Herd immunity', 'The state when so many are vaccinated that the chain of infections breaks by itself.'], ['Peak', 'The largest share of sick people at the same time: hospital load depends on it.']],
      },
    },
    checked: [false, [['wiki', 'Wikipedia: Compartmental models in epidemiology', `${WE}Compartmental_models_in_epidemiology`], ['wiki', 'Wikipedia: Herd immunity', `${WE}Herd_immunity`], ['wiki', 'Wikipedia: Basic reproduction number', `${WE}Basic_reproduction_number`]]],
  },
  {
    nav: 'Осмос',
    id: 'osmosis',
    origin: 'Осмос — движение воды через полупроницаемую мембрану в сторону большей концентрации растворённого вещества; закон Вант-Гоффа.',
    simplified: 'Раствор считается идеальным, соль через мембрану не проходит, а объём клетки меняется по формуле V = c внутри / c снаружи. В настоящей клетке мембрана упруга, и клетка лопается, когда объём вырастает примерно в полтора раза.',
    why: ['Воде «выгоднее» разбавить более солёную сторону, поэтому она идёт туда, где растворённого вещества больше. Солёного внутри клетки столько же, сколько и было, поэтому её объём подстраивается, пока концентрации не сравняются.', 'It is "easier" for water to dilute the saltier side, so it flows where there is more dissolved matter. The amount of salt inside the cell stays the same, so its volume adjusts until the concentrations match.'],
    explain: {
      ru: {
        intro: 'В центре клетка с каплей цитоплазмы и ядром. Вокруг раствор: жёлтые точки — соль, синие — молекулы воды. Синие стрелки-точки на границе показывают, куда сейчас течёт вода. Клетка набухает в пресной воде и сморщивается в солёной.',
        terms: [['Полупроницаемая мембрана', 'Плёнка, через которую проходит вода, но не проходят растворённые ионы.'], ['Изотонический раствор', 'Раствор с такой же концентрацией, как внутри клетки: объём клетки не меняется (для крови около 0,9% NaCl).'], ['Гипотонический раствор', 'Раствор слабее, чем внутри клетки: вода входит, клетка набухает и может лопнуть.'], ['Гипертонический раствор', 'Раствор крепче, чем внутри клетки: вода выходит, клетка сморщивается.']],
      },
      en: {
        intro: 'In the centre is a cell with a drop of cytoplasm and a nucleus. Around it is a solution: yellow dots are salt, blue ones are water molecules. The blue dots at the border show where water is moving now. The cell swells in fresh water and shrinks in salty water.',
        terms: [['Semipermeable membrane', 'A film that lets water through but not the dissolved ions.'], ['Isotonic solution', 'A solution with the same concentration as inside the cell: the cell volume does not change (about 0.9% NaCl for blood).'], ['Hypotonic solution', 'A solution weaker than inside the cell: water enters, and the cell swells and may burst.'], ['Hypertonic solution', 'A solution stronger than inside the cell: water leaves and the cell shrinks.']],
      },
    },
    checked: [false, [['wiki', 'Wikipedia (RU): Осмос', `${W}Осмос`], ['wiki', 'Wikipedia: Osmosis', `${WE}Osmosis`], ['wiki', 'Wikipedia: Tonicity', `${WE}Tonicity`]]],
  },
  {
    nav: 'Пищевая пирамида',
    id: 'food-pyramid',
    origin: 'Правило десяти процентов Линдемана (1942): на следующий трофический уровень переходит около десятой части энергии.',
    simplified: 'Доля переходящей энергии зависит от группы организмов и обычно лежит между 5 и 20%; число уровней взято равным четырём.',
    why: ['На каждом уровне организмы тратят большую часть энергии на дыхание, движение и тепло. Остаётся лишь доля q, и после трёх переходов её хватает всего на q³ от исходного: в 1000 раз меньше при 10%.', 'At each level organisms burn most of their energy on respiration, movement and heat. Only a share q remains, and after three steps just q³ of the original is left: 1000 times less at 10%.'],
    explain: {
      ru: {
        intro: 'Пирамида из четырёх ярусов: растения, травоядные, хищники и суперхищники. Ширина яруса — запас энергии, но в логарифмическом масштабе, иначе верхние ярусы были бы незаметны. Слева направо читай числа: на каждом уровне энергии остаётся всё меньше.',
        terms: [['Трофический уровень', 'Ступень в пищевой цепи: кто кого ест.'], ['q', 'Доля энергии, которая переходит с уровня на следующий; в среднем около 10%.'], ['кДж', 'Килоджоуль: единица энергии; здесь запас энергии в организмах каждого уровня.'], ['Продуценты', 'Растения и водоросли: делают органику из света, углекислого газа и воды.']],
      },
      en: {
        intro: 'A pyramid of four tiers: plants, herbivores, predators and top predators. The width of a tier is its energy stock on a logarithmic scale, otherwise the upper tiers would be invisible. Read the numbers from bottom to top: each level has less energy left.',
        terms: [['Trophic level', 'A step in a food chain: who eats whom.'], ['q', 'The share of energy passed from one level to the next; about 10% on average.'], ['kJ', 'Kilojoule: a unit of energy; here the energy stock in the organisms of each level.'], ['Producers', 'Plants and algae: they make organic matter from light, carbon dioxide and water.']],
      },
    },
    checked: [false, [['wiki', 'Wikipedia (RU): Экологическая пирамида', `${W}Экологическая_пирамида`], ['wiki', 'Wikipedia: Trophic level', `${WE}Trophic_level`], ['wiki', 'Wikipedia: Ecological pyramid', `${WE}Ecological_pyramid`]]],
  },
  {
    nav: 'Закон больших чисел',
    id: 'large-numbers',
    origin: 'Закон больших чисел Якоба Бернулли («Искусство предположений», 1713) и стандартное отклонение доли √(p(1−p)/n).',
    simplified: 'Броски моделируются повторяемым «случайным» рядом, а не настоящей монетой; коридор ±2σ накрывает около 95% случаев.',
    why: ['Каждый бросок случаен, но их среднее — нет: разброс доли уменьшается как 1/√n. Чтобы сузить коридор вдвое, нужно в четыре раза больше бросков.', 'Each toss is random but their average is not: the spread of the share falls as 1/√n. To halve the corridor you need four times as many tosses.'],
    explain: {
      ru: {
        intro: 'Вверху видны последние броски: жёлтый кружок — орёл. Внизу график доли орлов: жёлтая линия сначала прыгает, потом успокаивается рядом с вероятностью (синяя пунктирная). Голубые линии — коридор, в который доля попадает примерно в 95% случаев.',
        terms: [['p', 'Вероятность орла при одном броске.'], ['n', 'Число бросков, то есть число испытаний.'], ['σ', 'Стандартное отклонение доли: √(p(1−p)/n); оно уменьшается с ростом n.'], ['Коридор ±2σ', 'Диапазон, в который доля успехов попадает примерно в 95% случаев.']],
      },
      en: {
        intro: 'At the top you see the latest tosses: a yellow circle is heads. Below is a graph of the share of heads: the yellow line first jumps around and then settles near the probability (the blue dashed line). The light-blue lines are a corridor that the share stays inside in about 95% of cases.',
        terms: [['p', 'The probability of heads in one toss.'], ['n', 'The number of tosses, that is, the number of trials.'], ['σ', 'The standard deviation of the share: √(p(1−p)/n); it falls as n grows.'], ['±2σ corridor', 'The range that the share of successes falls into in about 95% of cases.']],
      },
    },
    checked: [false, [['wiki', 'Wikipedia (RU): Закон больших чисел', `${W}Закон_больших_чисел`], ['wiki', 'Wikipedia: Law of large numbers', `${WE}Law_of_large_numbers`], ['wiki', 'Wikipedia: Binomial proportion confidence interval', `${WE}Binomial_proportion_confidence_interval`]]],
  },
  {
    nav: 'Переход Гомана',
    id: 'hohmann',
    origin: 'Вальтер Гоман, 1925 год: эллиптическая орбита, касающаяся орбит старта и цели, — самый экономный по топливу двухимпульсный перелёт; время считается по третьему закону Кеплера.',
    simplified: 'Орбиты планет круговые и лежат в одной плоскости, притяжением планет и их размерами пренебрегаем.',
    why: ['Перелётный эллипс имеет большую полуось a = (1 + r₂)/2 а. е., а время полёта — половина его периода: t = ½·a^(3/2) лет. Чем дальше цель, тем дольше полёт и тем позже нужно стартовать, чтобы встретиться с ней.', 'The transfer ellipse has semi-major axis a = (1 + r₂)/2 AU, and the flight takes half its period: t = ½·a^(3/2) years. The farther the target, the longer the flight and the earlier you must leave to meet it.'],
    explain: {
      ru: {
        intro: 'В центре Солнце, вокруг него орбиты Земли и цели. Жёлтый пунктир — эллипс перелёта: он касается орбиты Земли в точке старта и орбиты цели в точке встречи. Корабль летит по эллипсу, а цель успевает прийти в место встречи как раз к его прибытию.',
        terms: [['а. е.', 'Астрономическая единица: расстояние от Земли до Солнца, около 150 млн км.'], ['Δv', 'Прирост скорости, который даёт двигатель: первый разгоняет корабль со старта, второй — выводит на орбиту цели.'], ['Большая полуось', 'Половина длины эллипса по длинной оси: у перелёта это среднее радиусов орбит.'], ['Окно запуска', 'Выгодное взаимное положение планет, при котором корабль и цель встретятся.']],
      },
      en: {
        intro: 'The Sun is in the centre with the orbits of Earth and the target around it. The yellow dashed line is the transfer ellipse: it touches the orbit of Earth at the start and the orbit of the target at the meeting point. The ship follows the ellipse while the target arrives at the meeting point just in time.',
        terms: [['AU', 'Astronomical unit: the Earth–Sun distance, about 150 million km.'], ['Δv', 'The speed gain from the engine: the first burn speeds the ship up at the start, the second puts it on the target orbit.'], ['Semi-major axis', 'Half the length of the ellipse along its long axis: for the transfer it is the average of the orbit radii.'], ['Launch window', 'A favourable relative position of the planets, when the ship and the target will meet.']],
      },
    },
    checked: [false, [['wiki', 'Wikipedia (RU): Орбита Гомана — Ветчинкина', `${W}Орбита_Гомана-Ветчинкина`], ['wiki', 'Wikipedia: Hohmann transfer orbit', `${WE}Hohmann_transfer_orbit`], ['wiki', 'Wikipedia: Kepler\'s laws of planetary motion', `${WE}Kepler%27s_laws_of_planetary_motion`]]],
  },
  {
    nav: 'Диаграмма звёзд',
    id: 'hr-diagram',
    origin: 'Диаграмма Герцшпрунга — Рассела (1910-е годы); для главной последовательности взяты зависимости светимость — масса и радиус — масса из учебных обзоров.',
    simplified: 'Приближённые степенные законы L ≈ 0,23·M²·³ (до 0,43 масс Солнца), L ∝ M⁴ (до 2) и L ≈ 1,4·M³·⁵ (выше); радиус ∝ M⁰·⁸ (ниже массы Солнца) и ∝ M⁰·⁵⁷ (выше). Температура считается по закону Стефана — Больцмана.',
    why: ['Масса задаёт давление и температуру в недрах, а от них зависит скорость горения водорода. Светимость растёт с массой гораздо быстрее, чем запас топлива, поэтому массивные звёзды живут недолго.', 'Mass sets the pressure and temperature in the core, and those set how fast hydrogen burns. Luminosity grows with mass much faster than the fuel supply does, so massive stars live a short time.'],
    explain: {
      ru: {
        intro: 'Слева диаграмма: по горизонтали температура поверхности (горячее — левее), по вертикали яркость в логарифмическом масштабе. Жёлтая полоса — главная последовательность, на ней живёт большинство звёзд. Справа сама звезда рядом с кругом размера Солнца; цвет зависит от температуры.',
        terms: [['Светимость L', 'Полная мощность излучения звезды; здесь в единицах светимости Солнца.'], ['Температура поверхности', 'Определяет цвет: красные звёзды холодные, голубые горячие.'], ['Главная последовательность', 'Полоса, где звёзды сжигают водород в ядре; на ней проходит большая часть жизни звезды.'], ['M☉', 'Масса Солнца — единица для масс звёзд, около 2·10³⁰ кг.']],
      },
      en: {
        intro: 'On the left is the diagram: the horizontal axis is surface temperature (hotter is to the left) and the vertical axis is brightness on a logarithmic scale. The yellow band is the main sequence, where most stars live. On the right is the star itself next to a circle of the size of the Sun; its colour depends on temperature.',
        terms: [['Luminosity L', 'The total power radiated by a star; here in units of the luminosity of the Sun.'], ['Surface temperature', 'It sets the colour: red stars are cool and blue ones are hot.'], ['Main sequence', 'The band where stars burn hydrogen in their cores; most of a star\'s life is spent there.'], ['M☉', 'The mass of the Sun, a unit for stellar masses, about 2·10³⁰ kg.']],
      },
    },
    checked: [false, [['wiki', 'Wikipedia (RU): Диаграмма Герцшпрунга — Рассела', `${W}Диаграмма_Герцшпрунга_—_Рассела`], ['wiki', 'Wikipedia: Hertzsprung–Russell diagram', `${WE}Hertzsprung%E2%80%93Russell_diagram`], ['wiki', 'Wikipedia: Mass–luminosity relation', `${WE}Mass%E2%80%93luminosity_relation`]]],
  },
  {
    nav: 'Энергия активации',
    id: 'activation',
    origin: 'Уравнение Аррениуса, 1889 год: скорость реакции пропорциональна e^(−Ea/RT); катализатор снижает энергию активации.',
    simplified: 'Предэкспоненциальный множитель не меняется, а распределение энергий взято в виде максвелловского; показана доля молекул, чья энергия выше барьера.',
    why: ['Доля молекул с энергией выше барьера равна e^(−Ea/RT): она резко растёт при нагреве и при снижении барьера. Поэтому скорость реакции гораздо чувствительнее к Ea и T, чем кажется.', 'The share of molecules with energy above the barrier is e^(−Ea/RT): it grows sharply on heating and when the barrier is lowered. That is why the reaction rate is far more sensitive to Ea and T than it seems.'],
    explain: {
      ru: {
        intro: 'Слева путь реакции: исходные вещества должны перебраться через барьер высотой Ea, чтобы стать продуктами. Справа распределение молекул по энергии при выбранной температуре: закрашенный хвост — те, у кого энергии хватает. Чем он больше, тем быстрее идёт реакция.',
        terms: [['Энергия активации Ea', 'Минимальная энергия, нужная молекулам для реакции; кДж на моль вещества.'], ['Катализатор', 'Вещество, которое понижает барьер и не расходуется в реакции.'], ['R', 'Газовая постоянная: 8,314 Дж/(моль·К).'], ['Уравнение Аррениуса', 'k = A·e^(−Ea/RT): связывает скорость реакции с барьером и температурой.']],
      },
      en: {
        intro: 'On the left is the reaction path: the reactants must climb over a barrier of height Ea to become products. On the right is the distribution of molecules by energy at the chosen temperature: the shaded tail shows those with enough energy. The larger it is, the faster the reaction goes.',
        terms: [['Activation energy Ea', 'The minimum energy molecules need to react; kJ per mole of substance.'], ['Catalyst', 'A substance that lowers the barrier and is not used up in the reaction.'], ['R', 'The gas constant: 8.314 J/(mol·K).'], ['Arrhenius equation', 'k = A·e^(−Ea/RT): it links the reaction rate to the barrier and the temperature.']],
      },
    },
    checked: [false, [['wiki', 'Wikipedia (RU): Энергия активации', `${W}Энергия_активации`], ['wiki', 'Wikipedia: Arrhenius equation', `${WE}Arrhenius_equation`], ['wiki', 'Wikipedia: Catalysis', `${WE}Catalysis`]]],
  },
];

packMeta.push(...packMeta2, ...packMeta3, ...packMeta4, ...packMeta5, ...packMeta6, ...packMeta7, ...packMeta8, ...packMeta9, ...packMeta10, ...packMeta11);
