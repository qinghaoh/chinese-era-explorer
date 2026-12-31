import { Converter } from 'opencc-js';
import { describe, it, expect } from 'vitest';
import emperorsData from '../data/emperors.json';
import erasData from '../data/eras.json';
import { ChineseEra, Emperor } from '../types';
import { findEras, findErasByEmperor, findErasByName, findErasByYears } from './searchUtils';

const allEras: ChineseEra[] = erasData;

const makeEra = (
  id: number,
  name: string,
  start: string,
  end: string,
  emperor_id = '唐-李世民'
) => ({
  id,
  name,
  start,
  end,
  emperor_id,
});

const names = (eras: ChineseEra[]) => eras.map((era) => era.name);

describe('findErasByName', () => {
  it.each([
    ['咸豐', '咸豐'],
    ['咸丰', '咸豐'],
    ['天启', '天啟'],
    ['乾隆', '乾隆'],
    ['大历', '大曆'],
    [' 貞觀 ', '貞觀'],
  ])('finds %s as %s', (input, expected) => {
    expect(names(findErasByName(allEras, input))[0]).toBe(expected);
  });

  it('finds every era by its Traditional and Simplified name', () => {
    const toSimplified = Converter({ from: 't', to: 'cn' });
    const uniqueNames = [...new Set(names(allEras))];
    const missed = uniqueNames.filter((name) => {
      const expected = allEras.filter((era) => era.name === name);
      return [name, toSimplified(name)].some((input) => {
        const found = findErasByName(allEras, input);
        return expected.some((era, index) => found[index] !== era);
      });
    });
    expect(missed).toEqual([]);
  }, 30000);

  it('finds eras containing the text, with exact matches first', () => {
    const eras = ['永樂', '建元', '樂', '天啟'].map((name, id) => makeEra(id, name, '1年', '2年'));
    expect(names(findErasByName(eras, '乐'))).toEqual(['樂', '永樂']);
    expect(names(findErasByName(eras, '启'))).toEqual(['天啟']);
  });

  it('finds every era by each of its characters', () => {
    const toSimplified = Converter({ from: 't', to: 'cn' });
    const characters = [...new Set(names(allEras).join(''))];
    const missed = characters.filter((character) => {
      const expected = allEras.filter((era) => era.name.includes(character));
      return [character, toSimplified(character)].some((input) => {
        const found = new Set(findErasByName(allEras, input));
        return expected.some((era) => !found.has(era));
      });
    });
    expect(missed).toEqual([]);
  }, 30000);

  it('returns nothing for unknown or blank names', () => {
    expect(findErasByName(allEras, '不存在')).toEqual([]);
    expect(findErasByName(allEras, '  ')).toEqual([]);
  });
});

describe('findErasByYears', () => {
  const eras = [
    makeEra(0, '甲', '前140年', '前135年'),
    makeEra(1, '乙', '前2年', '2年'),
    makeEra(2, '丙', '466年', '約477年'),
    makeEra(3, '丁', '？', '？'),
  ];

  it('includes eras touching either end of the range', () => {
    expect(names(findErasByYears(eras, -135, -2))).toEqual(['甲', '乙']);
    expect(names(findErasByYears(eras, 2, 466))).toEqual(['乙', '丙']);
  });

  it('includes eras with approximate dates', () => {
    expect(names(findErasByYears(eras, 477, 477))).toEqual(['丙']);
  });

  it('includes eras with an unknown end in their first year only', () => {
    const openEnded = [makeEra(0, '甲', '976年', '？')];
    expect(names(findErasByYears(openEnded, 976, 976))).toEqual(['甲']);
    expect(names(findErasByYears(openEnded, 970, 980))).toEqual(['甲']);
    expect(findErasByYears(openEnded, 970, 975)).toEqual([]);
    expect(findErasByYears(openEnded, 977, 981)).toEqual([]);
  });

  it('excludes eras outside the range or without dates', () => {
    expect(findErasByYears(eras, 3, 465)).toEqual([]);
    expect(names(findErasByYears(eras, -9999, 9999))).toEqual(['甲', '乙', '丙']);
  });
});

describe('findErasByEmperor', () => {
  const emperors: Emperor[] = [
    { id: '唐-李世民', dynasty_id: '唐', dynasty_name: '唐', name: '李世民' },
    { id: '唐-李治', dynasty_id: '唐', dynasty_name: '唐', name: '李治' },
    { id: '清-玄燁', dynasty_id: '清', dynasty_name: '清', name: '玄燁' },
  ];
  const eras = [
    makeEra(0, '貞觀', '627年', '649年', '唐-李世民'),
    makeEra(1, '永徽', '650年', '655年', '唐-李治'),
    makeEra(2, '康熙', '1662年', '1722年', '清-玄燁'),
  ];

  it('returns all eras without a dynasty', () => {
    expect(findErasByEmperor(eras, emperors, '', '')).toEqual(eras);
  });

  it('filters by dynasty', () => {
    expect(names(findErasByEmperor(eras, emperors, '唐', ''))).toEqual(['貞觀', '永徽']);
  });

  it('filters by emperor', () => {
    expect(names(findErasByEmperor(eras, emperors, '唐', '唐-李治'))).toEqual(['永徽']);
  });

  it.each([
    ['明-朱祁鎮', ['正統', '天順']],
    ['明-朱祁鎮-2', ['正統', '天順']],
    ['唐-李顯', ['嗣聖', '景龍']],
    ['清-溥儀', ['宣統', '宣統']],
    // Different people without a title
    ['其他-李珍', ['正德']],
    ['其他-李珍-2', ['天順']],
  ])('finds the eras of every reign of %s', (id, expected) => {
    const { dynasty_id } = emperorsData.find((emperor) => emperor.id === id)!;
    expect(names(findErasByEmperor(allEras, emperorsData, dynasty_id, id))).toEqual(expected);
  });
});

describe('findEras', () => {
  const findYears = (name: string) =>
    findEras({ type: 'name', name }, allEras, emperorsData).map(({ era, year }) => [
      era.emperor_id,
      year,
    ]);

  it('converts a year of an era', () => {
    expect(findYears('康熙十二年')).toEqual([['清-玄燁', 1673]]);
    expect(findYears('贞观9年')).toContainEqual(['唐-李世民', 635]);
  });

  // 元興: a letter sent in 981. The others: inscriptions with the year of the 60-year cycle.
  it.each([
    ['元興六年', '定安-烏玄明', 981],
    ['延嘉七年', '高句麗-高延', 539],
    ['建興五年', '高句麗-高璉', 476],
    ['太和三年', '高句麗-高延', 546],
  ])('converts %s, although the end of the era is unknown', (name, emperor, year) => {
    expect(findYears(name)).toContainEqual([emperor, year]);
  });

  it('includes rulers who continued an earlier count', () => {
    expect(findYears('永曆十八年')).toEqual([['明鄭-鄭經', 1664]]);
    expect(findYears('洪武三十五年')).toEqual([['明-朱棣', 1402]]);
  });

  it('returns nothing for a year when the era was not in use', () => {
    expect(findYears('康熙七十年')).toEqual([]);
  });

  it('searches the text if it is not a year of a known era', () => {
    expect(findYears('康熙')).toEqual([['清-玄燁', undefined]]);
  });

  it('includes the year only when a single year is searched', () => {
    const search = (startYear: number, endYear: number) =>
      findEras({ type: 'years', startYear, endYear }, allEras, emperorsData);
    expect(search(1673, 1673).length).toBeGreaterThan(0);
    expect(search(1673, 1673).every(({ year }) => year === 1673)).toBe(true);
    expect(search(1673, 1674).every(({ year }) => year === undefined)).toBe(true);
  });
});
