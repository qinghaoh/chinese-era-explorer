import { Converter } from 'opencc-js';
import { describe, it, expect } from 'vitest';
import emperorsData from '../data/emperors.json';
import erasData from '../data/eras.json';
import { ChineseEra, Emperor } from '../types';
import { findErasByEmperor, findErasByName, findErasByYears } from './searchUtils';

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
    const found = names(findErasByName(allEras, input));
    expect(found.length).toBeGreaterThan(0);
    expect(new Set(found)).toEqual(new Set([expected]));
  });

  it('finds every era by its Traditional and Simplified name', () => {
    const toSimplified = Converter({ from: 't', to: 'cn' });
    const uniqueNames = [...new Set(names(allEras))];
    const missed = uniqueNames.filter((name) => {
      const expected = allEras.filter((era) => era.name === name).length;
      return [name, toSimplified(name)].some(
        (input) => findErasByName(allEras, input).length !== expected
      );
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

  it('excludes eras outside the range or without dates', () => {
    expect(findErasByYears(eras, 3, 465)).toEqual([]);
    expect(names(findErasByYears(eras, -9999, 9999))).toEqual(['甲', '乙', '丙']);
  });
});

describe('findErasByEmperor', () => {
  const emperors: Emperor[] = [
    { id: '唐-李世民', dynasty_id: 0, dynasty_name: '唐', name: '李世民' },
    { id: '唐-李治', dynasty_id: 0, dynasty_name: '唐', name: '李治' },
    { id: '清-玄燁', dynasty_id: 1, dynasty_name: '清', name: '玄燁' },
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
    expect(names(findErasByEmperor(eras, emperors, '0', ''))).toEqual(['貞觀', '永徽']);
  });

  it('filters by emperor', () => {
    expect(names(findErasByEmperor(eras, emperors, '0', '唐-李治'))).toEqual(['永徽']);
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
    expect(names(findErasByEmperor(allEras, emperorsData, String(dynasty_id), id))).toEqual(
      expected
    );
  });
});
