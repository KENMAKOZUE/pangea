// Какие темы сейчас помечены «Новое!». Добавили новую пачку — здесь указывают её, и метка переходит к ней.
import { packMeta2 } from './scenes/pack2-meta.ts';

export const FRESH = new Set(packMeta2.map((m) => m.nav));
