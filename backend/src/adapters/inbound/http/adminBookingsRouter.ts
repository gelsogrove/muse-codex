import express from 'express';
import { bookAsAdmin } from '../../../application/bookAsAdmin';
import { cancelBooking } from '../../../application/cancelBooking';
import { changeBooking } from '../../../application/changeBooking';
import type { Mail } from '../../../application/confirmByEmail';
import { getBooking } from '../../../application/getBooking';
import { getBookingOptions } from '../../../application/getBookingOptions';
import { listBookingsOfDay } from '../../../application/listBookingsOfDay';
import type { BookingReader } from '../../../ports/bookingReader';
import type { ChangeStores, InTransaction, Stores } from '../../../ports/inTransaction';
import { adminOf } from './adminOf';
import { parseAdminBookingAmendment, parseAdminBookingRequest } from './bookingInput';
import { fieldsOf, isDay, parseId } from './inputChecks';

const BODY_LIMIT = '4kb';

export interface AdminBookingsDependencies {
  reader: BookingReader;
  /** Reads outside a transaction. */
  stores: Stores;
  inTransaction: InTransaction<ChangeStores>;
  /** Undefined without a mail service. */
  mail: Mail | undefined;
}

/** Mounted on the /admin router, which has already checked the administrator. */
export function createAdminBookingsRouter({ reader, stores, inTransaction, mail }: AdminBookingsDependencies) {
  const router = express.Router();

  router.get('/booking-options', async (request, response) => {
    const { day, booking } = request.query;
    // The number of the booking being changed, if one is.
    const id = typeof booking === 'string' ? parseId(booking) : undefined;
    if (!isDay(day) || (booking !== undefined && id === undefined)) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    const changing = id === undefined ? undefined : { reader, id };
    response.json(await getBookingOptions(adminOf(response), stores, day, undefined, changing));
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

  router.put('/bookings/:id', express.json({ limit: BODY_LIMIT }), async (request, response) => {
    const id = parseId(request.params.id);
    const parsed = parseAdminBookingAmendment(request.body);
    if (id === undefined || !parsed) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    const admin = adminOf(response);
    const { amendment, sizeConfirmed } = parsed;
    const { previousTotal, total } = await changeBooking(admin, inTransaction, id, amendment, sizeConfirmed);
    // Who did it and what was paid before, which is kept nowhere else, stay in the log: nothing of the visitor.
    console.log(`Booking changed: ${id} by ${admin.username}, total ${previousTotal} -> ${total}`);
    response.status(204).end();
  });

  router.put('/bookings/:id/status', express.json({ limit: BODY_LIMIT }), async (request, response) => {
    const id = parseId(request.params.id);
    // The only change of status there is: a cancelled booking is not restored.
    if (id === undefined || fieldsOf(request.body).status !== 'cancelled') {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    const admin = adminOf(response);
    // It cannot be undone: who did it stays in the log, with nothing of the visitor.
    if (await cancelBooking(admin, inTransaction, id)) {
      console.log(`Booking cancelled: ${id} by ${admin.username}`);
    }
    response.status(204).end();
  });

  return router;
}
