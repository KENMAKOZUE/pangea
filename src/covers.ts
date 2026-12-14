// Обложки разделов главной страницы: простой знак темы, рисуется цветом раздела.
export const COVERS: Record<string, string> = {
  // атом
  physics: '<ellipse cx="60" cy="40" rx="34" ry="13"/><ellipse cx="60" cy="40" rx="34" ry="13" transform="rotate(60 60 40)"/><ellipse cx="60" cy="40" rx="34" ry="13" transform="rotate(120 60 40)"/><circle cx="60" cy="40" r="4" fill="currentColor"/>',
  // график и знак суммы
  math: '<path d="M22 66V14M14 58H108"/><path d="M26 56C40 20 50 18 60 36S82 62 104 16"/><path d="M50 62h-14l8 7-8 7h14" transform="translate(48 -66)"/>',
  // треугольник в окружности
  geometry: '<circle cx="60" cy="40" r="30"/><path d="M60 10 34 55h52Z"/><path d="M60 10v45M34 55l39-22M86 55 47 33"/>',
  // колба
  chem: '<path d="M50 10h20M54 10v22L34 66q-3 6 4 6h44q7 0 4-6L66 32V10"/><path d="M42 54h36"/><circle cx="54" cy="63" r="3"/><circle cx="66" cy="60" r="2"/><circle cx="61" cy="47" r="2"/>',
  // двойная спираль
  biology: '<path d="M38 10C38 34 82 46 82 70M82 10C82 34 38 46 38 70"/><path d="M43 19h34M54 30h12M54 50h12M43 61h34"/>',
  // гора и планета в разрезе
  earth: '<path d="M14 62 44 24l14 18 12-14 36 34Z"/><path d="M37 33l7 5 6-6M10 70h100M22 76h76"/><circle cx="92" cy="18" r="7"/>',
  // глаз
  human: '<path d="M16 40q44-44 88 0-44 44-88 0Z"/><circle cx="60" cy="40" r="14"/><circle cx="60" cy="40" r="5" fill="currentColor"/>',
  // код
  cs: '<rect x="18" y="12" width="84" height="56" rx="7"/><path d="M45 30 33 40l12 10M75 30l12 10-12 10M66 27 54 53"/>',
  // шестерня
  leonardo: '<circle cx="60" cy="40" r="20"/><circle cx="60" cy="40" r="7"/><path d="M60 12v8M60 60v8M32 40h8M80 40h8M40 20l6 6M74 54l6 6M80 20l-6 6M46 54l-6 6"/>',
};
