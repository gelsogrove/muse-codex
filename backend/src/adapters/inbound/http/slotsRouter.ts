import express from 'express';
import { listBookableSlots } from '../../../application/listBookableSlots';
import type { Stores } from '../../../ports/inTransaction';
import { isLanguage } from './inputChecks';

/** Public: the visitors have no account. */
export function createSlotsRouter(stores: Stores) {
  const router = express.Router();

  router.get('/', async (request, response) => {
    // What can be booked changes from one minute to the next.
    response.set('Cache-Control', 'no-store');
    const { language } = request.query;
    if (!isLanguage(language)) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    response.json(await listBookableSlots(stores, language));
  });

  return router;
}
