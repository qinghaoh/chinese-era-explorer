import { describe, it, expect } from 'vitest';
import dynasties from './dynasties.json';
import emperors from './emperors.json';
import eras from './eras.json';
import { extractYearFromChineseDateString } from '../utils/dateUtils';
import inscription from '../components/Hero/inscription.json';
import { FAMOUS_ERAS } from '../components/BambooSlips/BambooSlips';
import fontChars from '../../scripts/fonts/Chinese_characters.txt?raw';

describe('generated data', () => {
  it.each([
    ['eras', eras],
    ['emperors', emperors],
    ['dynasties', dynasties],
  ])('has unique ids in %s', (_, items: { id: number | string }[]) => {
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
  });

  it('links every era to an emperor', () => {
    const ids = new Set(emperors.map((emperor) => emperor.id));
    expect(eras.filter((era) => !ids.has(era.emperor_id))).toEqual([]);
  });

  it('links every emperor to the dynasty with the same name', () => {
    const dynastyNames = new Map(dynasties.map((dynasty) => [dynasty.id, dynasty.name]));
    expect(
      emperors.filter((emperor) => dynastyNames.get(emperor.dynasty_id) !== emperor.dynasty_name)
    ).toEqual([]);
  });

  it('has an emperor and an era for every dynasty', () => {
    const emperorIds = new Set(eras.map((era) => era.emperor_id));
    expect(
      dynasties.filter((dynasty) => !dynasty.emperors.some(([id]) => emperorIds.has(id)))
    ).toEqual([]);
  });

  it('uses readable emperor ids that do not depend on the order', () => {
    expect(
      emperors.filter(({ id, dynasty_name, name }) => {
        const key = `${dynasty_name}-${name}`;
        return id !== key && !(id.startsWith(`${key}-`) && /^\d+$/.test(id.slice(key.length + 1)));
      })
    ).toEqual([]);
  });

  it('lists every emperor of a dynasty with a distinct label', () => {
    const repeated = dynasties.flatMap((dynasty) => {
      const labels = dynasty.emperors.map(([, label]) => label).filter((label) => label !== '？');
      return labels.filter((label, index) => labels.indexOf(label) !== index);
    });
    expect(repeated).toEqual([]);
  });

  it('has an emperor for every avatar', () => {
    const ids = new Set(emperors.map((emperor) => emperor.id));
    const avatars = Object.keys(import.meta.glob('../assets/avatars/*.webp')).map((path) =>
      path.replace(/^.*\/|\.webp$/g, '')
    );
    expect(avatars.length).toBeGreaterThan(0);
    expect(avatars.filter((id) => !ids.has(id))).toEqual([]);
  });

  it('has the characters of every dynasty and era in the font', () => {
    // If this fails, run scripts/optimize_assets.py
    const names = [...emperors.map((e) => e.dynasty_name), ...eras.map((era) => era.name)];
    const missing = names.flatMap((name) => [...name]).filter((char) => !fontChars.includes(char));
    expect(missing).toEqual([]);
  });

  it('has the eras of the header and the bamboo slips', () => {
    const names = new Set(eras.map((era) => era.name));
    expect(inscription.filter((name) => !names.has(name))).toEqual([]);
    const ids = new Set(eras.map((era) => `${era.name} ${era.emperor_id}`));
    expect(FAMOUS_ERAS.filter((era) => !ids.has(era.join(' ')))).toEqual([]);
  });

  it('uses the displayed names as dynasty ids', () => {
    expect(
      dynasties.filter((dynasty) => dynasty.id !== (dynasty.display_name ?? dynasty.name))
    ).toEqual([]);
  });

  it('has well-formed years', () => {
    // Every number must be followed by '年' or '月', e.g. not '1854八月'
    expect(eras.filter((era) => /\d(?![\d年月])/.test(`${era.start} ${era.end}`))).toEqual([]);
  });

  it('does not give an unknown end the year of the start', () => {
    // E.g. '976年？' instead of '？'
    const ends = [...eras.map((era) => era.end), ...emperors.map((e) => e.final_regnal_year)];
    expect(ends.filter((end) => end && /^[^（]*\d.*？$/.test(end))).toEqual([]);
  });

  it('has no era ending before it starts', () => {
    expect(
      eras.filter((era) => {
        const start = extractYearFromChineseDateString(era.start);
        const end = extractYearFromChineseDateString(era.end);
        return start !== null && end !== null && start > end;
      })
    ).toEqual([]);
  });
});
