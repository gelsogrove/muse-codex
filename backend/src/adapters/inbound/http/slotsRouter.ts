import express from 'express';
import { listBookableSlots } from '../../../application/listBookableSlots';
import type { Stores } from '../../../ports/inTransaction';

/** Public: the visitors have no account. */
export function createSlotsRouter(stores: Stores) {
  const router = express.Router();

  router.get('/', async (_request, response) => {
    // What can be booked changes from one minute to the next.
    response.set('Cache-Control', 'no-store');
    response.json(await listBookableSlots(stores));
  });

  return router;
}
