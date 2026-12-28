// The limit of the period of the statistics, checked by the server and by the page of the administrator.

export const MAX_STATISTICS_YEARS = 5;

/** Days are 'YYYY-MM-DD', both included and compared as text. */
export function isStatisticsPeriod(from: string, to: string): boolean {
  // The first day too far; after 29 February it may not exist, which does not matter to a comparison.
  const limit = `${Number(from.slice(0, 4)) + MAX_STATISTICS_YEARS}${from.slice(4)}`;
  return from <= to && to < limit;
}
