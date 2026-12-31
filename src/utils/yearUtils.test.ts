import { describe, it, expect } from 'vitest';
import erasData from '../data/eras.json';
import { ChineseEra } from '../types';
import { extractYearFromChineseDateString } from './dateUtils';
import {
  formatCommonYear,
  formatEraYear,
  formatPeriod,
  formatYearOfEra,
  parseEraYear,
  toChineseDigits,
  toChineseNumber,
  toCommonYear,
  toYearOfEra,
} from './yearUtils';

const allEras: ChineseEra[] = erasData;

const makeEra = (start: string, end: string, first_year?: number): ChineseEra => ({
  id: 0,
  name: '甲',
  start,
  end,
  emperor_id: '',
  first_year,
});

describe('formatting', () => {
  it.each([
    [1, '元年'],
    [2, '二年'],
    [10, '十年'],
    [12, '十二年'],
    [20, '二十年'],
    [61, '六十一年'],
  ])('formats the year %i of an era as %s', (year, expected) => {
    expect(formatEraYear(year)).toBe(expected);
  });

  it('formats years of the common era', () => {
    expect(formatCommonYear(1673)).toBe('公元1673年');
    expect(formatCommonYear(-140)).toBe('公元前140年');
  });
});

describe('numbers in vertical columns', () => {
  it.each([
    [0, '零'],
    [1, '一'],
    [10, '十'],
    [16, '十六'],
    [20, '二十'],
    [105, '一百零五'],
    [110, '一百一十'],
    [111, '一百一十一'],
    [1005, '一千零五'],
    [1050, '一千零五十'],
    [1300, '一千三百'],
  ])('writes %i as %s', (value, expected) => {
    expect(toChineseNumber(value)).toBe(expected);
  });

  it.each([
    ['前140年', '前一四〇年'],
    ['1851年閏八月', '一八五一年閏八月'],
    ['12月12日', '十二月十二日'],
    ['第19窟', '第十九窟'],
    ['8個月', '八個月'],
    ['5年', '五年'],
    ['1851-1864年', '一八五一-一八六四年'],
    ['？', '？'],
  ])('writes the numbers of %s', (text, expected) => {
    expect(toChineseDigits(text)).toBe(expected);
  });

  it.each([
    ['前140年', '前135年', '前一四〇年至前一三五年'],
    ['1398年', '1398年', '一三九八年'],
    ['976年', '？', '九七六年至？'],
    ['？', '？', '起訖年份不詳'],
  ])('formats the period from %s to %s', (start, end, expected) => {
    expect(formatPeriod(start, end)).toBe(expected);
  });
});

describe('parseEraYear', () => {
  it.each([
    ['康熙十二年', '康熙', 12],
    ['康熙十二', '康熙', 12],
    ['康熙12年', '康熙', 12],
    ['康熙１２年', '康熙', 12],
    [' 康熙 六十一年 ', '康熙', 61],
    ['貞觀廿三年', '貞觀', 23],
    ['開元二十年', '開元', 20],
    ['建元元年', '建元', 1],
    ['建元一年', '建元', 1],
    ['五鳳三年', '五鳳', 3],
  ])('parses %s', (text, name, yearOfEra) => {
    expect(parseEraYear(text)).toEqual({ name, yearOfEra });
  });

  it.each(['康熙', '建元', '五鳳', '十二年', '康熙年', '康熙0年', '康熙二三年', '康熙十十年', ''])(
    'does not parse "%s"',
    (text) => {
      expect(parseEraYear(text)).toBeNull();
    }
  );

  it('parses every formatted year', () => {
    for (let year = 1; year < 100; year += 1) {
      expect(parseEraYear(`康熙${formatEraYear(year)}`)).toEqual({ name: '康熙', yearOfEra: year });
    }
  });
});

describe('conversion', () => {
  it.each([
    [makeEra('1662年', '1722年'), 12, 1673],
    [makeEra('前140年', '前135年'), 2, -139],
    [makeEra('1662年五月', '1681年正月', 16), 18, 1664],
    // There is no year 0
    [makeEra('前2年', '3年'), 3, 1],
  ])('converts both ways', (era, yearOfEra, year) => {
    expect(toCommonYear(era, yearOfEra)).toBe(year);
    expect(toYearOfEra(era, year)).toBe(yearOfEra);
  });

  it('returns null outside the era and for unknown dates', () => {
    const era = makeEra('1662年', '1722年');
    expect(toCommonYear(era, 62)).toBeNull();
    expect(toYearOfEra(era, 1661)).toBeNull();
    expect(toCommonYear(makeEra('1662年', '1681年', 16), 15)).toBeNull();
    expect(toCommonYear(makeEra('？', '？'), 1)).toBeNull();
    expect(toCommonYear(makeEra('？', '1204年'), 1)).toBeNull();
  });

  it('converts years of an era with an unknown end, up to the length of the longest era', () => {
    const era = makeEra('976年', '？');
    expect(toCommonYear(era, 1)).toBe(976);
    expect(toCommonYear(era, 6)).toBe(981);
    expect(toYearOfEra(era, 981)).toBe(6);
    expect(toCommonYear(era, 61)).toBe(1036);
    expect(toCommonYear(era, 62)).toBeNull();
    expect(toYearOfEra(era, 975)).toBeNull();
  });
});

describe('formatYearOfEra', () => {
  it('formats a year with the name of the era', () => {
    expect(formatYearOfEra(makeEra('1662年', '1722年'), 1673)).toBe('甲十二年');
    expect(formatYearOfEra(makeEra('1662年', '1722年'), 1723)).toBeNull();
  });

  it('does not count the years of an era without a known name', () => {
    expect(formatYearOfEra({ ...makeEra('907年', '926年'), name: '？？' }, 918)).toBeNull();
    expect(formatYearOfEra({ ...makeEra('568年', '？'), name: '景□' }, 571)).toBe('景□四年');
  });
});

describe('years in the data', () => {
  it('agrees with the years in the remarks, e.g. 貞觀九年（635年）', () => {
    let count = 0;
    const errors = allEras.flatMap((era) =>
      [...(era.remark ?? '').matchAll(/([元一二三四五六七八九十]+年)（(前?\d+年)）/g)].flatMap(
        (match) => {
          const text = `${era.name}${match[0]}`;
          const eraYear = parseEraYear(`${era.name}${match[1]}`);
          const expected = extractYearFromChineseDateString(match[2]);
          const isAboutThisEra = era.remark!.slice(0, match.index).endsWith(era.name);
          const actual = eraYear && toCommonYear(era, eraYear.yearOfEra);
          // The remark can mention a year after the era ended
          if (!isAboutThisEra || actual === null) {
            return [];
          }
          count += 1;
          return actual === expected ? [] : [text];
        }
      )
    );
    expect(errors).toEqual([]);
    expect(count).toBeGreaterThan(100);
  });

  it('has no era longer than the limit for unknown ends', () => {
    expect(
      allEras.filter((era) => {
        const start = extractYearFromChineseDateString(era.start);
        const end = extractYearFromChineseDateString(era.end);
        return start !== null && end !== null && end - start + 1 > 61;
      })
    ).toEqual([]);
  });

  // 黃華 counted 1283 as the fifth year of 祥興, although it started in 1278.
  // 天德 started in 1851 according to a remark, but that era has no dates in the data.
  const KNOWN_ORIGINS = ['祥興 其他-黃華', '天德 其他-林萬青'];

  it('continues the count of an existing era', () => {
    const continued = allEras.filter((era) => era.first_year);
    const withoutOrigin = continued.filter((era) => {
      const start = extractYearFromChineseDateString(era.start)!;
      return !allEras.some(
        (origin) =>
          origin.name === era.name &&
          !origin.first_year &&
          extractYearFromChineseDateString(origin.start) === start - era.first_year! + 1
      );
    });
    expect(continued.length).toBeGreaterThan(0);
    expect(withoutOrigin.map((era) => `${era.name} ${era.emperor_id}`)).toEqual(KNOWN_ORIGINS);
  });
});
