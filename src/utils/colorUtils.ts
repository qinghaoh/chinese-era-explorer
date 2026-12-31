import { ElementType } from '@/types';

export const elementColors: { [K in ElementType]: string } = {
  金: 'white', // 白
  木: 'cyan', // 青
  水: 'black', // 黑
  火: 'red', // 赤
  土: '#f2ce54', // 黄
};

/** Softer colors for the many small blocks of the timeline, with their text colors */
export const timelineColors: { [K in ElementType]: [string, string] } = {
  金: ['#fff', '#1f1f1f'],
  木: ['#2f93a6', '#fff'],
  水: ['#2b2b2b', '#fff'],
  火: ['#c8372d', '#fff'],
  土: ['#f2ce54', '#3d2b1f'],
};
export const timelineDefaultColor: [string, string] = ['#d9d4c9', '#1f1f1f'];

export const textColorForBackground: { [K in ElementType]: string } = {
  金: 'black', // 黑 on 白
  木: 'darkblue', // 深蓝 on 青
  水: 'white', // 白 on 黑
  火: 'white', // 白 on 赤
  土: '#5c4033', // 深棕 on 黄
};

/** The background and text colors of an era on the timeline */
export const getTimelineColor = (element?: string | null) =>
  timelineColors[element as ElementType] ?? timelineDefaultColor;
