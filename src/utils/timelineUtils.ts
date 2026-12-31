import { ChineseEra, Dynasty, Emperor, TimelineView } from '../types';
import { extractYearFromChineseDateString } from './dateUtils';
import { fromOrdinal, parseNumber, toOrdinal } from './yearUtils';

// Positions on the timeline are ordinal years (see toOrdinal), so that there is no gap between
// 1 BC and 1 AD. A year starts at its ordinal and ends at the next one.

export const FIRST_YEAR = -140;
export const LAST_YEAR = 1945;
/** The range that can be displayed, with a small margin */
export const LIMITS = { start: toOrdinal(FIRST_YEAR) - 3, end: LAST_YEAR + 4 };
const MIN_YEARS = 12;

/** The group of the short-lived regimes, which are displayed separately */
const OTHERS_GROUP = '其他';

export interface TimelineRange {
  start: number;
  end: number;
}

export interface TimelineEra extends TimelineRange {
  era: ChineseEra;
  emperor: Emperor;
  isEndUnknown: boolean;
  /** Eras of a dynasty in use at the same time are in different lanes */
  lane: number;
}

export interface TimelineDynasty extends TimelineRange {
  id: string;
  eras: TimelineEra[];
}

export interface TimelineData {
  dynasties: TimelineDynasty[];
  others: TimelineEra[];
  /** The number of eras without a known start, which are not on the timeline */
  undatedCount: number;
}

export interface Period extends TimelineView {
  name: string;
}

export const PERIODS: Period[] = [
  { name: '兩漢', startYear: -140, endYear: 220, year: -104 },
  { name: '三國', startYear: 220, endYear: 280, year: 230 },
  { name: '兩晉十六國', startYear: 300, endYear: 440, year: 400 },
  { name: '南北朝', startYear: 420, endYear: 589, year: 550 },
  { name: '隋唐', startYear: 581, endYear: 907, year: 690 },
  { name: '五代十國', startYear: 907, endYear: 979, year: 930 },
  { name: '宋遼夏金', startYear: 960, endYear: 1279, year: 1130 },
  { name: '元', startYear: 1260, endYear: 1390, year: 1360 },
  { name: '明', startYear: 1368, endYear: 1662, year: 1645 },
  { name: '清至近代', startYear: 1616, endYear: 1945, year: 1675 },
];

// The conventional succession of dynasties. It only decides which era is displayed first.
const MAIN_DYNASTIES = [
  ...['西漢', '新', '更始', '東漢', '曹魏', '西晉', '東晉', '劉宋', '南齊', '南梁', '南陳'],
  ...['隋', '唐', '武周', '後梁', '後唐', '後晉', '後漢', '後周', '北宋', '南宋', '元', '明', '清'],
];

export const DEFAULT_VIEW: TimelineView = PERIODS[2];

/** Reads the month of a date such as 916年二月. Returns null if there is none. */
function extractMonth(date: string): number | null {
  const match = date.match(/^[^（]*?年閏?(正|[一二三四五六七八九十]+)月/);
  if (!match) {
    return null;
  }
  return match[1] === '正' ? 1 : parseNumber(match[1]);
}

function toTimelineEra(era: ChineseEra, emperor: Emperor): TimelineEra | null {
  const startYear = extractYearFromChineseDateString(era.start);
  if (startYear === null) {
    return null;
  }
  const endYear = extractYearFromChineseDateString(era.end);
  const startMonth = extractMonth(era.start) ?? 1;
  // Without a month, the era is displayed until the end of the year
  const endMonth = (endYear !== null && extractMonth(era.end)) || 12;
  return {
    era,
    emperor,
    start: toOrdinal(startYear) + (startMonth - 1) / 12,
    end: toOrdinal(endYear ?? startYear) + endMonth / 12,
    isEndUnknown: endYear === null,
    lane: 0,
  };
}

const byStart = (a: TimelineRange, b: TimelineRange) => a.start - b.start || a.end - b.end;

/** Sets the lanes of the sorted eras of a dynasty */
function setLanes(eras: TimelineEra[]) {
  const lastEras: TimelineEra[] = [];
  eras.forEach((era) => {
    // An era often ends in the year that the next one starts. If the months are not known,
    // they would overlap, so the first one is trimmed.
    const lane = lastEras.findIndex(
      (last) =>
        last.end - era.start < 0.01 || (last.end - era.start < 1.01 && era.start > last.start)
    );
    if (lane === -1) {
      era.lane = lastEras.length;
    } else {
      era.lane = lane;
      lastEras[lane].end = Math.min(lastEras[lane].end, era.start);
    }
    lastEras[era.lane] = era;
  });
}

export function buildTimeline(
  eras: ChineseEra[],
  emperors: Emperor[],
  dynasties: Dynasty[]
): TimelineData {
  const emperorsById = new Map(emperors.map((emperor) => [emperor.id, emperor]));
  const otherIds = new Set(
    dynasties.filter(({ group }) => group === OTHERS_GROUP).map(({ id }) => id)
  );
  const erasByDynasty = new Map<string, TimelineEra[]>();
  const others: TimelineEra[] = [];
  let undatedCount = 0;

  eras.forEach((era) => {
    const emperor = emperorsById.get(era.emperor_id);
    const timelineEra = emperor && toTimelineEra(era, emperor);
    if (!timelineEra) {
      undatedCount += 1;
    } else if (otherIds.has(emperor.dynasty_id)) {
      others.push(timelineEra);
    } else {
      const dynastyEras = erasByDynasty.get(emperor.dynasty_id) ?? [];
      dynastyEras.push(timelineEra);
      erasByDynasty.set(emperor.dynasty_id, dynastyEras);
    }
  });

  return {
    dynasties: [...erasByDynasty]
      .map(([id, dynastyEras]) => {
        dynastyEras.sort(byStart);
        setLanes(dynastyEras);
        return {
          id,
          eras: dynastyEras,
          start: dynastyEras[0].start,
          end: Math.max(...dynastyEras.map(({ end }) => end)),
        };
      })
      .sort(byStart),
    others: others.sort(byStart),
    undatedCount,
  };
}

export const overlaps = (a: TimelineRange, b: TimelineRange) => a.start < b.end && a.end > b.start;

/** Places sorted items in as few lanes as possible. Returns the lane of each item. */
export function packLanes(items: TimelineRange[]): number[] {
  const ends: number[] = [];
  return items.map(({ start, end }) => {
    const free = ends.findIndex((laneEnd) => laneEnd <= start);
    const lane = free === -1 ? ends.length : free;
    ends[lane] = end;
    return lane;
  });
}

/** Moves and resizes a range, so that it is within the limits */
export function clampRange({ start, end }: TimelineRange): TimelineRange {
  const length = Math.min(Math.max(end - start, MIN_YEARS), LIMITS.end - LIMITS.start);
  const middle = Math.min(
    Math.max((start + end) / 2, LIMITS.start + length / 2),
    LIMITS.end - length / 2
  );
  return { start: middle - length / 2, end: middle + length / 2 };
}

/** Zooms around a position. A factor below 1 zooms in. */
export const zoomRange = ({ start, end }: TimelineRange, factor: number, position: number) =>
  clampRange({
    start: position - (position - start) * factor,
    end: position + (end - position) * factor,
  });

export const moveRange = ({ start, end }: TimelineRange, years: number) =>
  clampRange({ start: start + years, end: end + years });

export const toRange = ({ startYear, endYear }: TimelineView) =>
  clampRange({ start: toOrdinal(startYear), end: toOrdinal(endYear) + 1 });

export function toView(range: TimelineRange, year: number): TimelineView {
  return {
    startYear: fromOrdinal(Math.round(range.start)),
    endYear: fromOrdinal(Math.round(range.end) - 1),
    year,
  };
}

/** The year at a position. BC years are negative. */
export const yearAt = (position: number) =>
  fromOrdinal(Math.min(Math.max(Math.floor(position), toOrdinal(FIRST_YEAR)), LAST_YEAR));

/** The years displayed on the axis, at least `minGap` pixels apart */
export function getTicks({ start, end }: TimelineRange, width: number, minGap = 58): number[] {
  const pixelsPerYear = width / (end - start);
  const step =
    [1, 2, 5, 10, 20, 25, 50, 100, 200].find((years) => years * pixelsPerYear >= minGap) ?? 500;
  const ticks: number[] = [];
  for (let year = Math.ceil(start / step) * step; year < end; year += step) {
    // There is no year 0
    const tick = year === 0 ? 1 : year;
    if (toOrdinal(tick) >= start && toOrdinal(tick) < end && !ticks.includes(tick)) {
      ticks.push(tick);
    }
  }
  return ticks;
}

export const isInUse = ({ era }: TimelineEra, year: number) => {
  const start = extractYearFromChineseDateString(era.start)!;
  // An era with an unknown end is only known to have been in use in its first year
  return start <= year && year <= (extractYearFromChineseDateString(era.end) ?? start);
};

/**
 * Finds the eras in use in a year. The main dynasty comes first (the later one, if there are
 * two), and then the others from the longest to the shortest.
 */
export function findErasInUse({ dynasties, others }: TimelineData, year: number): TimelineEra[] {
  const inUse = (eras: TimelineEra[]) => eras.filter((era) => isInUse(era, year));
  return [
    ...[...dynasties]
      .sort(
        (a, b) =>
          MAIN_DYNASTIES.indexOf(b.id) - MAIN_DYNASTIES.indexOf(a.id) ||
          b.end - b.start - (a.end - a.start)
      )
      // If a dynasty changed the era in this year, the new one comes first
      .flatMap((dynasty) => inUse(dynasty.eras).reverse()),
    ...inUse(others),
  ];
}

/** Reads a year such as 618, 前139 or -139. Returns null if it is not on the timeline. */
export function parseYear(text: string): number | null {
  const match = text.normalize('NFKC').match(/^\s*(?:公元)?(前|-)?\s*(\d{1,4})\s*年?\s*$/);
  if (!match) {
    return null;
  }
  const year = match[1] ? -Number(match[2]) : Number(match[2]);
  return year !== 0 && year >= FIRST_YEAR && year <= LAST_YEAR ? year : null;
}
