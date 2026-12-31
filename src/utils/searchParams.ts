import { Search } from '../types';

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
