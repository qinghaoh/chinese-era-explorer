import { ElementType } from '@/types';

/** The background and text colors of the five elements, in the pigments of old paintings */
export const elementColors: { [K in ElementType]: [string, string] } = {
  金: ['#fbf6ea', '#1a1611'], // 白
  木: ['#3f7568', '#fff'], // 青
  水: ['#3a342d', '#fff'], // 黑
  火: ['#a2392b', '#fff'], // 赤
  土: ['#d9a53a', '#1a1611'], // 黃
};

const DEFAULT_COLOR: [string, string] = ['#e4d8bd', '#1a1611'];

/** The background and text colors of an era */
export const getElementColor = (element?: string | null) =>
  elementColors[element as ElementType] ?? DEFAULT_COLOR;
