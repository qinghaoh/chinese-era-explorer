import { describe, it, expect } from 'vitest';
import dynastiesData from '../data/dynasties.json';
import emperorsData from '../data/emperors.json';
import erasData from '../data/eras.json';
import { ChineseEra, Dynasty, Emperor } from '../types';
import { findErasByYears } from './searchUtils';
import {
  LIMITS,
  PERIODS,
  buildTimeline,
  clampRange,
  findErasInUse,
  getTicks,
  moveRange,
  packLanes,
  parseYear,
  toRange,
  toView,
  yearAt,
  zoomRange,
} from './timelineUtils';

const allEras: ChineseEra[] = erasData;
const timeline = buildTimeline(allEras, emperorsData, dynastiesData as unknown as Dynasty[]);

describe('buildTimeline', () => {
  const emperors: Emperor[] = [
    { id: '甲-一', dynasty_id: '甲', dynasty_name: '甲', name: '一' },
    { id: '乙-二', dynasty_id: '乙', dynasty_name: '乙', name: '二' },
  ];
  const dynasties: Dynasty[] = [
    { id: '甲', name: '甲', group: '唐朝', emperors: [] },
    { id: '乙', name: '乙', group: '其他', emperors: [] },
  ];
  const build = (...dates: [string, string, string?][]) =>
    buildTimeline(
      dates.map(([start, end, emperor_id = '甲-一'], id) => ({
        id,
        name: String(id),
        start,
        end,
        emperor_id,
      })),
      emperors,
      dynasties
    );
  const getBlocks = (...dates: [string, string][]) =>
    build(...dates).dynasties[0].eras.map(({ start, end, lane }) => [start, end, lane]);

  it('uses the months, and whole years without them', () => {
    expect(getBlocks(['916年四月', '922年閏六月'])).toEqual([[916.25, 922.5, 0]]);
    expect(getBlocks(['916年正月', '922年十二月'])).toEqual([[916, 923, 0]]);
    expect(getBlocks(['916年', '922年'])).toEqual([[916, 923, 0]]);
  });

  it('has no gap between 1 BC and 1 AD', () => {
    expect(getBlocks(['前2年', '前1年'], ['1年', '5年'])).toEqual([
      [-1, 1, 0],
      [1, 6, 0],
    ]);
  });

  it('trims an era ending in the year that the next one starts', () => {
    expect(getBlocks(['402年', '404年'], ['404年', '405年'])).toEqual([
      [402, 404, 0],
      [404, 406, 0],
    ]);
  });

  it('separates eras used at the same time', () => {
    expect(getBlocks(['402年', '410年'], ['404年', '405年'], ['406年', '407年'])).toEqual([
      [402, 411, 0],
      [404, 406, 1],
      [406, 408, 1],
    ]);
  });

  it('separates the short-lived regimes and leaves out eras without a start', () => {
    const data = build(['402年', '？'], ['403年', '404年', '乙-二'], ['？', '405年']);
    expect(data.dynasties[0].eras).toMatchObject([{ start: 402, end: 403, isEndUnknown: true }]);
    expect(data.others).toMatchObject([{ start: 403, end: 405, isEndUnknown: false }]);
    expect(data.undatedCount).toBe(1);
  });
});

describe('timeline of the data', () => {
  const placed = [...timeline.dynasties.flatMap(({ eras }) => eras), ...timeline.others];

  it('includes every era once, except those without a start', () => {
    expect(new Set(placed.map(({ era }) => era.id)).size).toBe(placed.length);
    expect(placed.length + timeline.undatedCount).toBe(allEras.length);
    expect(timeline.undatedCount).toBe(
      allEras.filter(({ start }) => !/^約?前?\d+年/.test(start)).length
    );
  });

  it('has only visible eras, which do not overlap in a lane', () => {
    expect(placed.filter(({ start, end }) => !(end > start))).toEqual([]);
    const overlapping = timeline.dynasties.flatMap(({ eras }) =>
      eras.filter((era, index) =>
        eras.some(
          (other, otherIndex) =>
            otherIndex > index && other.lane === era.lane && other.start < era.end - 0.001
        )
      )
    );
    expect(overlapping.map(({ era }) => `${era.name} ${era.emperor_id}`)).toEqual([]);
  });

  it('fits in the limits', () => {
    expect(placed.filter(({ start, end }) => start < LIMITS.start || end > LIMITS.end)).toEqual([]);
  });

  it('finds the same eras in use as the search by year', () => {
    for (let year = -140; year <= 1945; year += 1) {
      if (year !== 0) {
        const ids = findErasInUse(timeline, year).map(({ era }) => era.id);
        const expected = findErasByYears(allEras, year, year).map(({ id }) => id);
        expect(ids.sort()).toEqual(expected.sort());
      }
    }
  });

  it.each([
    [400, '東晉-司馬德宗'],
    [618, '唐-李淵'],
    [1130, '南宋-趙構'],
    [1673, '清-玄燁'],
    // Without a main dynasty, the longest one is first
    [1940, '滿洲國-溥儀'],
  ])('lists the main dynasty of %i first', (year, emperorId) => {
    expect(findErasInUse(timeline, year)[0].era.emperor_id).toBe(emperorId);
  });

  it('has every main dynasty', () => {
    const years = [-100, 10, 24, 100, 250, 300, 400, 450, 490, 530, 580, 600, 750, 700];
    years.push(910, 930, 940, 948, 955, 1000, 1200, 1300, 1500, 1800);
    const ids = years.map((year) => findErasInUse(timeline, year)[0].emperor.dynasty_id);
    expect(ids.join()).toBe(
      '西漢,新,更始,東漢,曹魏,西晉,東晉,劉宋,南齊,南梁,南陳,隋,唐,武周,後梁,後唐,後晉,後漢,後周,北宋,南宋,元,明,清'
    );
  });

  it.each(PERIODS)('has eras in the selected year of $name', ({ startYear, endYear, year }) => {
    expect(year).toBeGreaterThanOrEqual(startYear);
    expect(year).toBeLessThanOrEqual(endYear);
    expect(findErasInUse(timeline, year)).not.toEqual([]);
  });
});

describe('ranges', () => {
  it.each(PERIODS)('converts $name from and to a view', ({ startYear, endYear, year }) => {
    expect(toView(toRange({ startYear, endYear, year }), year)).toEqual({
      startYear,
      endYear,
      year,
    });
  });

  it('stays within the limits', () => {
    expect(clampRange({ start: -9999, end: 9999 })).toEqual(LIMITS);
    expect(clampRange({ start: 400, end: 401 })).toEqual({ start: 394.5, end: 406.5 });
    expect(moveRange({ start: 1900, end: 1940 }, 500)).toEqual({
      start: LIMITS.end - 40,
      end: LIMITS.end,
    });
  });

  it('keeps the position under the pointer when zooming', () => {
    expect(zoomRange({ start: 300, end: 400 }, 0.5, 320)).toEqual({ start: 310, end: 360 });
  });

  it('finds the year at a position', () => {
    expect(yearAt(400.9)).toBe(400);
    expect(yearAt(0.5)).toBe(-1);
    expect(yearAt(-9999)).toBe(-140);
    expect(yearAt(9999)).toBe(1945);
  });

  it('has readable ticks without a year 0', () => {
    expect(getTicks({ start: 300, end: 400 }, 600)).toEqual([
      300, 310, 320, 330, 340, 350, 360, 370, 380, 390,
    ]);
    expect(getTicks({ start: -25, end: 25 }, 300)).toEqual([-20, -10, 1, 10, 20]);
  });
});

describe('packLanes', () => {
  it('reuses a lane when it is free', () => {
    expect(
      packLanes([
        { start: 0, end: 5 },
        { start: 1, end: 3 },
        { start: 3, end: 9 },
        { start: 4, end: 6 },
      ])
    ).toEqual([0, 1, 1, 2]);
  });
});

describe('parseYear', () => {
  it.each([
    ['618', 618],
    [' 618年 ', 618],
    ['公元618年', 618],
    ['６１８', 618],
    ['前139', -139],
    ['公元前139年', -139],
    ['-139', -139],
  ])('parses "%s"', (text, year) => {
    expect(parseYear(text)).toBe(year);
  });

  it.each(['', '0', '1946', '前141', '康熙', '12345'])('rejects "%s"', (text) => {
    expect(parseYear(text)).toBeNull();
  });
});
