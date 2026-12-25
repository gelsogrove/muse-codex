import express from 'express';
import { createBooking } from '../../../application/createBooking';
import type { BookingStore } from '../../../ports/bookingStore';
import type { InTransaction } from '../../../ports/inTransaction';
import { parseBookingRequest } from './bookingInput';

const BODY_LIMIT = '4kb';

/** Public: the visitors have no account. */
export function createBookingsRouter(inTransaction: InTransaction, bookings: BookingStore) {
  const router = express.Router();

  // Set before the body is read, so that its errors carry it too.
  router.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  router.post('/', express.json({ limit: BODY_LIMIT }), async (request, response) => {
    const bookingRequest = parseBookingRequest(request.body);
    if (!bookingRequest) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    const { booking, created } = await createBooking(inTransaction, bookings, bookingRequest);
    response.status(created ? 201 : 200).json(booking);
  });

  return router;
}
