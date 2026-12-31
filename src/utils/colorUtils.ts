import { ElementType } from '@/types';

/** The background and text colors of the five elements, in the pigments of old paintings */
export const elementColors: { [K in ElementType]: [string, string] } = {
  金: ['#fffaf0', '#1b1510'], // 白
  木: ['#3f7568', '#fff'], // 青
  水: ['#2a2420', '#fff'], // 黑
  火: ['#a5301f', '#fff'], // 赤
  土: ['#dcab3f', '#2e1f0c'], // 黃
};

const DEFAULT_COLOR: [string, string] = ['#cfc0a0', '#1b1510'];

/** The background and text colors of an era */
export const getElementColor = (element?: string | null) =>
  elementColors[element as ElementType] ?? DEFAULT_COLOR;
