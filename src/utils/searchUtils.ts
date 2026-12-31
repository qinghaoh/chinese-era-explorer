// Only includes the Traditional to Simplified dictionaries, which are much smaller
import { Converter } from 'opencc-js/t2cn';
import { ChineseEra, Emperor, Search, SearchResult } from '../types';
import { extractYearFromChineseDateString } from './dateUtils';
import { parseEraYear, toCommonYear } from './yearUtils';

const toSimplified = Converter({ from: 't', to: 'cn' });

// Compare names in Simplified Chinese. Converting to Traditional is ambiguous
// (e.g. '咸' can become '鹹'), so it may not produce the variant used in the data.
// Each character is converted separately, because the result can depend on the rest of
// the name (e.g. '乾' in '乾隆'), which would prevent partial matches.
const normalizeName = (name: string) => [...name.trim()].map(toSimplified).join('');

/** Finds eras whose name contains the given text. Exact matches come first. */
export function findErasByName(eras: ChineseEra[], name: string): ChineseEra[] {
  const target = normalizeName(name);
  if (!target) {
    return [];
  }

  const exactMatches: ChineseEra[] = [];
  const partialMatches: ChineseEra[] = [];
  eras.forEach((era) => {
    const eraName = normalizeName(era.name);
    if (eraName === target) {
      exactMatches.push(era);
    } else if (eraName.includes(target)) {
      partialMatches.push(era);
    }
  });
  return [...exactMatches, ...partialMatches];
}

/**
 * Finds eras overlapping the inclusive year range. BC years are negative.
 * An era with an unknown end is only known to have been in use in its first year.
 */
export function findErasByYears(
  eras: ChineseEra[],
  startYear: number,
  endYear: number
): ChineseEra[] {
  return eras.filter((era) => {
    const start = extractYearFromChineseDateString(era.start);
    const end = extractYearFromChineseDateString(era.end) ?? start;
    return start !== null && end !== null && start <= endYear && end >= startYear;
  });
}

/**
 * Finds eras by dynasty and emperor id. An empty id matches everything.
 * If the emperor reigned more than once, the eras of all the reigns are included.
 */
export function findErasByEmperor(
  eras: ChineseEra[],
  emperors: Emperor[],
  dynastyId: string,
  emperorId: string
): ChineseEra[] {
  if (!dynastyId) {
    return eras;
  }

  const selected = emperors.find((emperor) => emperor.id === emperorId);

  // Without a title, emperors with the same name can be different people.
  const isSelected = (emperor: Emperor) =>
    emperor.id === emperorId ||
    (!!selected?.title &&
      emperor.title === selected.title &&
      emperor.name === selected.name &&
      emperor.dynasty_id === selected.dynasty_id);

  return emperors
    .filter((emperor) => (emperorId ? isSelected(emperor) : emperor.dynasty_id === dynastyId))
    .flatMap((emperor) => eras.filter((era) => era.emperor_id === emperor.id));
}

/** Finds a year of an era, e.g. 康熙十二年. Returns null if the text is not a year of a known era. */
function findYearOfEra(eras: ChineseEra[], text: string): SearchResult[] | null {
  const eraYear = parseEraYear(text);
  if (!eraYear) {
    return null;
  }

  const target = normalizeName(eraYear.name);
  const namedEras = eras.filter((era) => normalizeName(era.name) === target);
  return namedEras.length === 0
    ? null
    : namedEras.flatMap((era) => {
        const year = toCommonYear(era, eraYear.yearOfEra);
        return year === null ? [] : [{ era, year }];
      });
}

export function findEras(search: Search, eras: ChineseEra[], emperors: Emperor[]): SearchResult[] {
  switch (search.type) {
    case 'name':
      return (
        findYearOfEra(eras, search.name) ??
        findErasByName(eras, search.name).map((era) => ({ era }))
      );
    case 'years': {
      const year = search.startYear === search.endYear ? search.startYear : undefined;
      return findErasByYears(eras, search.startYear, search.endYear).map((era) => ({ era, year }));
    }
    default:
      return findErasByEmperor(eras, emperors, search.dynasty, search.emperor).map((era) => ({
        era,
      }));
  }
}
