import express from 'express';
import { bookAsVisitor } from '../../../application/bookAsVisitor';
import { createEmailLimits } from '../../../domain/emailLimits';
import type { BookingStore } from '../../../ports/bookingStore';
import type { InTransaction } from '../../../ports/inTransaction';
import type { Mailer } from '../../../ports/mailer';
import { parseBookingRequest } from './bookingInput';

const BODY_LIMIT = '4kb';

/** Public: the visitors have no account. */
export function createBookingsRouter(inTransaction: InTransaction, bookings: BookingStore, mailer?: Mailer) {
  const router = express.Router();
  const mail = mailer && { mailer, allow: createEmailLimits() };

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
    // English for a page that does not tell its language, as for a browser in another language.
    const { pageLanguage = 'en', ...visit } = bookingRequest;
    const { booking, created } = await bookAsVisitor(inTransaction, bookings, visit, pageLanguage, mail);
    response.status(created ? 201 : 200).json(booking);
  });

  return router;
}
