// Only includes the Traditional to Simplified dictionaries, which are much smaller
import { Converter } from 'opencc-js/t2cn';
import { ChineseEra, Emperor } from '../types';
import { extractYearFromChineseDateString } from './dateUtils';

const toSimplified = Converter({ from: 't', to: 'cn' });

// Compare names in Simplified Chinese. Converting to Traditional is ambiguous
// (e.g. '咸' can become '鹹'), so it may not produce the variant used in the data.
const normalizeName = (name: string) => toSimplified(name.trim());

export function findErasByName(eras: ChineseEra[], name: string): ChineseEra[] {
  const target = normalizeName(name);
  return target ? eras.filter((era) => normalizeName(era.name) === target) : [];
}

/** Finds eras overlapping the inclusive year range. BC years are negative. */
export function findErasByYears(
  eras: ChineseEra[],
  startYear: number,
  endYear: number
): ChineseEra[] {
  return eras.filter((era) => {
    const start = extractYearFromChineseDateString(era.start);
    const end = extractYearFromChineseDateString(era.end);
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
    .filter((emperor) =>
      emperorId ? isSelected(emperor) : String(emperor.dynasty_id) === dynastyId
    )
    .flatMap((emperor) => eras.filter((era) => era.emperor_id === emperor.id));
}
