import express from 'express';
import { getBooking } from '../../../application/getBooking';
import { listBookingsOfDay } from '../../../application/listBookingsOfDay';
import type { BookingReader } from '../../../ports/bookingReader';
import { adminOf } from './adminOf';
import { isDay, parseId } from './inputChecks';

/** Mounted on the /admin router, which has already checked the administrator. */
export function createAdminBookingsRouter(bookings: BookingReader) {
  const router = express.Router();

  router.get('/', async (request, response) => {
    const { day } = request.query;
    if (!isDay(day)) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    response.json(await listBookingsOfDay(adminOf(response), bookings, day));
  });

  router.get('/:id', async (request, response) => {
    const id = parseId(request.params.id);
    if (id === undefined) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    response.json(await getBooking(adminOf(response), bookings, id));
  });

  return router;
}
