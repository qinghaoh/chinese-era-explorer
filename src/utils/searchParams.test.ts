import { describe, it, expect } from 'vitest';
import { Search } from '../types';
import { parseSearch, toSearchParams } from './searchParams';

const parse = (query: string) => parseSearch(new URLSearchParams(query));

describe('search params', () => {
  it.each<[string, Search]>([
    ['name=永樂', { type: 'name', name: '永樂' }],
    ['from=-140&to=25', { type: 'years', startYear: -140, endYear: 25 }],
    ['dynasty=', { type: 'emperor', dynasty: '', emperor: '' }],
    ['dynasty=明', { type: 'emperor', dynasty: '明', emperor: '' }],
    ['dynasty=明&emperor=明-朱棣', { type: 'emperor', dynasty: '明', emperor: '明-朱棣' }],
  ])('converts %s from and to a search', (query, search) => {
    expect(parse(query)).toEqual(search);
    expect(toSearchParams(search)).toEqual(Object.fromEntries(new URLSearchParams(query)));
  });

  it.each(['', 'name=', 'name=%20', 'from=1', 'from=a&to=5', 'from=0&to=5', 'from=9&to=5', 'x=1'])(
    'ignores the invalid query "%s"',
    (query) => {
      expect(parse(query)).toBeNull();
    }
  );
});
