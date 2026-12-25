import express from 'express';
import { getPricesAndLimits } from '../../../application/getPricesAndLimits';
import { savePricesAndLimits } from '../../../application/savePricesAndLimits';
import type { PricesAndLimitsStore } from '../../../ports/pricesAndLimitsStore';
import { adminOf } from './adminOf';
import { parsePricesAndLimits } from './pricesAndLimitsInput';

const BODY_LIMIT = '2kb';

/** Mounted on the /admin router, which has already checked the administrator. */
export function createPricesAndLimitsRouter(store: PricesAndLimitsStore) {
  const router = express.Router();

  router.get('/', async (_request, response) => {
    response.json(await getPricesAndLimits(adminOf(response), store));
  });

  router.put('/', express.json({ limit: BODY_LIMIT }), async (request, response) => {
    const configuration = parsePricesAndLimits(request.body);
    if (!configuration) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    await savePricesAndLimits(adminOf(response), store, configuration);
    response.status(204).end();
  });

  return router;
}
