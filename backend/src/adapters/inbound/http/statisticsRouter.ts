import express from 'express';
import { getStatistics } from '../../../application/getStatistics';
import type { StatisticsReader } from '../../../ports/statisticsReader';
import { isStatisticsPeriod } from '../../../shared/statisticsPeriod';
import { adminOf } from './adminOf';
import { isDay } from './inputChecks';

/** Mounted on the /admin router, which has already checked the administrator. */
export function createStatisticsRouter(reader: StatisticsReader) {
  const router = express.Router();

  router.get('/', async (request, response) => {
    const { from, to } = request.query;
    // Checked before the database is read.
    if (!isDay(from) || !isDay(to) || !isStatisticsPeriod(from, to)) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    response.json(await getStatistics(adminOf(response), reader, from, to));
  });

  return router;
}
