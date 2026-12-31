import { ChineseEra } from '../types';
import { extractYearFromChineseDateString } from './dateUtils';

const DIGITS = '一二三四五六七八九';

/** Formats a year of an era, e.g. 1 as 元年 and 12 as 十二年. Supports years up to 99. */
export function formatEraYear(year: number): string {
  if (year === 1) {
    return '元年';
  }
  const tens = Math.floor(year / 10);
  const tensText = tens > 0 ? `${tens > 1 ? DIGITS[tens - 1] : ''}十` : '';
  return `${tensText}${DIGITS[(year % 10) - 1] ?? ''}年`;
}

/** Formats a number up to 9999, e.g. 25 as 二十五 and 1300 as 一千三百 */
export function toChineseNumber(value: number): string {
  let text = '';
  [1000, 100, 10, 1].forEach((unit, index) => {
    const digit = Math.floor(value / unit) % 10;
    if (digit > 0) {
      text += DIGITS[digit - 1] + ['千', '百', '十', ''][index];
    } else if (text && !text.endsWith('零') && value % unit > 0) {
      // Zeros are only written between other digits, e.g. 一千零五
      text += '零';
    }
  });
  return text.replace(/^一十/, '十') || '零';
}

/** Writes the numbers of a text for vertical columns, e.g. 前140年 as 前一四〇年 and 12月 as 十二月 */
export const toChineseDigits = (text: string) =>
  text.replace(/\d+(年?)/g, (match, suffix) => {
    const digits = match.slice(0, match.length - suffix.length);
    // Years are written digit by digit
    return suffix || digits.length > 2
      ? [...digits].map((digit) => `〇${DIGITS}`[Number(digit)]).join('') + suffix
      : toChineseNumber(Number(digits));
  });

/** Formats a period for vertical columns, e.g. 前一四〇年至前一三五年 */
export function formatPeriod(start: string, end: string): string {
  if (start === end) {
    return start === '？' ? '起訖年份不詳' : toChineseDigits(start);
  }
  return `${toChineseDigits(start)}至${toChineseDigits(end)}`;
}

/** Formats a year of the common era. BC years are negative. */
export const formatCommonYear = (year: number) => (year < 0 ? `公元前${-year}年` : `公元${year}年`);

/** Parses a number up to 99, e.g. 元, 12, 十二 or 廿三. Returns null if it is not a number. */
export function parseNumber(text: string): number | null {
  if (text === '元') {
    return 1;
  }
  if (/^\d+$/.test(text)) {
    return Number(text) || null;
  }
  const match = text.match(/^(?:([二三四五六七八九]?)十|([廿卅]))?([一二三四五六七八九]?)$/);
  if (!match || !text) {
    return null;
  }
  const [, tens, shortTens, units] = match;
  let value = units ? DIGITS.indexOf(units) + 1 : 0;
  if (shortTens) {
    value += shortTens === '廿' ? 20 : 30;
  } else if (tens !== undefined) {
    value += (tens ? DIGITS.indexOf(tens) + 1 : 1) * 10;
  }
  return value;
}

// The name must not end with a number, so that all of the number is the year. The word 年 is
// optional after a number, but not after 元, which many names end with (e.g. 建元).
const ERA_YEAR_REGEX =
  /^(.*[^\d一二三四五六七八九十廿卅])(?:(元)年|(\d{1,2}|[一二三四五六七八九十廿卅]+)年?)$/;

/** Splits a text such as 康熙十二年, 康熙12年 or 康熙十二 into the era name and the year. */
export function parseEraYear(text: string): { name: string; yearOfEra: number } | null {
  const match = text
    .normalize('NFKC') // Full-width digits
    .replace(/\s/g, '')
    .match(ERA_YEAR_REGEX);
  const yearOfEra = match && parseNumber(match[2] ?? match[3]);
  return yearOfEra ? { name: match[1], yearOfEra } : null;
}

// There is no year 0: 1 BC is followed by 1 AD
export const toOrdinal = (year: number) => (year < 0 ? year + 1 : year);
export const fromOrdinal = (ordinal: number) => (ordinal <= 0 ? ordinal - 1 : ordinal);

// The longest era, 康熙, had 61 years. Limits the years of eras with an unknown end.
const MAX_YEARS = 61;

function getYearRange(era: ChineseEra): [number, number] | null {
  const start = extractYearFromChineseDateString(era.start);
  if (start === null) {
    return null;
  }
  const end = extractYearFromChineseDateString(era.end);
  return [start, end ?? fromOrdinal(toOrdinal(start) + MAX_YEARS - 1)];
}

/** Converts a year of the common era to a year of the era. Returns null if it was not in use. */
export function toYearOfEra(era: ChineseEra, year: number): number | null {
  const range = getYearRange(era);
  if (!range || year < range[0] || year > range[1]) {
    return null;
  }
  return toOrdinal(year) - toOrdinal(range[0]) + (era.first_year ?? 1);
}

/** Converts a year of the era to a year of the common era. Returns null if it was not in use. */
export function toCommonYear(era: ChineseEra, yearOfEra: number): number | null {
  const range = getYearRange(era);
  if (!range) {
    return null;
  }
  const year = fromOrdinal(toOrdinal(range[0]) + yearOfEra - (era.first_year ?? 1));
  return year >= range[0] && year <= range[1] ? year : null;
}

/** Formats a year with the name of the era, e.g. 康熙十二年. Returns null if it was not in use. */
export function formatYearOfEra(era: ChineseEra, year: number): string | null {
  const yearOfEra = toYearOfEra(era, year);
  // The names of some eras are lost. A year after the question marks would be misleading.
  return yearOfEra === null || /^？+$/.test(era.name)
    ? null
    : `${era.name}${formatEraYear(yearOfEra)}`;
}
