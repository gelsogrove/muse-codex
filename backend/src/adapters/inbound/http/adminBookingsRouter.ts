import express from 'express';
import { bookAsAdmin } from '../../../application/bookAsAdmin';
import type { Mail } from '../../../application/confirmByEmail';
import { getBooking } from '../../../application/getBooking';
import { getBookingOptions } from '../../../application/getBookingOptions';
import { listBookingsOfDay } from '../../../application/listBookingsOfDay';
import type { BookingReader } from '../../../ports/bookingReader';
import type { InTransaction, Stores } from '../../../ports/inTransaction';
import { adminOf } from './adminOf';
import { parseAdminBookingRequest } from './bookingInput';
import { isDay, parseId } from './inputChecks';

const BODY_LIMIT = '4kb';

export interface AdminBookingsDependencies {
  reader: BookingReader;
  /** Reads outside a transaction. */
  stores: Stores;
  inTransaction: InTransaction;
  /** Undefined without a mail service. */
  mail: Mail | undefined;
}

/** Mounted on the /admin router, which has already checked the administrator. */
export function createAdminBookingsRouter({ reader, stores, inTransaction, mail }: AdminBookingsDependencies) {
  const router = express.Router();

  router.get('/booking-options', async (request, response) => {
    const { day } = request.query;
    if (!isDay(day)) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    response.json(await getBookingOptions(adminOf(response), stores, day));
  });

  router.post('/bookings', express.json({ limit: BODY_LIMIT }), async (request, response) => {
    const parsed = parseAdminBookingRequest(request.body);
    if (!parsed) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    const { id, created } = await bookAsAdmin(
      adminOf(response),
      inTransaction,
      stores.bookings,
      reader,
      parsed.booking,
      parsed.sizeConfirmed,
      mail,
    );
    response.status(created ? 201 : 200).json({ id });
  });

  router.get('/bookings', async (request, response) => {
    const { day } = request.query;
    if (!isDay(day)) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    response.json(await listBookingsOfDay(adminOf(response), reader, day));
  });

  router.get('/bookings/:id', async (request, response) => {
    const id = parseId(request.params.id);
    if (id === undefined) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    response.json(await getBooking(adminOf(response), reader, id));
  });

  return router;
}
