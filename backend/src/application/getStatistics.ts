import type { Admin } from '../domain/access';
import { type Statistics, summarize } from '../domain/statistics';
import type { StatisticsReader } from '../ports/statisticsReader';

export async function getStatistics(
  admin: Admin,
  reader: StatisticsReader,
  from: string,
  to: string,
): Promise<Statistics> {
  return summarize(await reader.findConfirmed(from, to), from, to);
}
