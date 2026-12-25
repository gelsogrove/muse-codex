import express from 'express';
import { listTariffs } from '../../../application/listTariffs';
import type { PricesAndLimitsStore } from '../../../ports/pricesAndLimitsStore';

/** Public: the visitors have no account. */
export function createTariffsRouter(store: PricesAndLimitsStore) {
  const router = express.Router();

  router.get('/', async (_request, response) => {
    // The administrator can change prices and limits at any moment.
    response.set('Cache-Control', 'no-store');
    response.json(await listTariffs(store));
  });

  return router;
}
