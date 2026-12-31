export function extractYearFromChineseDateString(chineseDateStr: string): number | null {
  // Approximate years are prefixed with '約', e.g. '約477年'.
  const regex = /^約?(前)?(\d+)年/;
  const match = chineseDateStr.match(regex);

  if (!match) {
    return null;
  }

  const isBC = !!match[1];
  const year = parseInt(match[2], 10);

  return isBC ? -year : year;
}
