import { Search, TimelineView } from '../types';

/** Reads a search from the query string of the page. Returns null if there is no valid search. */
export function parseSearch(params: URLSearchParams): Search | null {
  const name = params.get('name')?.trim();
  if (name) {
    return { type: 'name', name };
  }

  if (params.has('from') && params.has('to')) {
    const startYear = Number(params.get('from'));
    const endYear = Number(params.get('to'));
    // There is no year 0
    const isValid = [startYear, endYear].every((year) => Number.isInteger(year) && year !== 0);
    return isValid && startYear <= endYear ? { type: 'years', startYear, endYear } : null;
  }

  // An empty dynasty means all the dynasties
  const dynasty = params.get('dynasty');
  if (dynasty !== null) {
    return { type: 'emperor', dynasty, emperor: params.get('emperor') ?? '' };
  }

  return null;
}

export function toSearchParams(search: Search): Record<string, string> {
  switch (search.type) {
    case 'name':
      return { name: search.name.trim() };
    case 'years':
      return { from: String(search.startYear), to: String(search.endYear) };
    default:
      return search.emperor
        ? { dynasty: search.dynasty, emperor: search.emperor }
        : { dynasty: search.dynasty };
  }
}

/**
 * Reads the years of the timeline, e.g. timeline=300..440&year=400. The years are optional.
 * Returns null if the page does not show the timeline.
 */
export function parseTimeline(params: URLSearchParams): Partial<TimelineView> | null {
  const range = params.get('timeline');
  if (range === null) {
    return null;
  }
  const isYear = (year: number) => Number.isInteger(year) && year !== 0;
  const match = range.match(/^(-?\d{1,4})\.\.(-?\d{1,4})$/);
  const [startYear, endYear] = match ? [Number(match[1]), Number(match[2])] : [0, 0];
  const year = Number(params.get('year'));
  return {
    ...(isYear(startYear) && isYear(endYear) && startYear <= endYear && { startYear, endYear }),
    ...(isYear(year) && { year }),
  };
}

export const toTimelineParams = ({ startYear, endYear, year }: TimelineView) => ({
  timeline: `${startYear}..${endYear}`,
  year: String(year),
});
