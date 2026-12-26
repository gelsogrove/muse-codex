import express from 'express';
import { authenticateAdmin } from '../../../application/authenticateAdmin';
import type { AccessStore } from '../../../ports/accessStore';
import type { BookingReader } from '../../../ports/bookingReader';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { GuideStore } from '../../../ports/guideStore';
import type { PricesAndLimitsStore } from '../../../ports/pricesAndLimitsStore';
import { createAdminBookingsRouter } from './adminBookingsRouter';
import { adminOf } from './adminOf';
import { createCalendarRouter } from './calendarRouter';
import { createGuidesRouter } from './guidesRouter';
import { createPricesAndLimitsRouter } from './pricesAndLimitsRouter';
import { readSessionToken } from './sessionCookie';

export { adminOf };

/** Every administrative endpoint is registered here, behind the same check. */
export function createAdminRouter(
  store: AccessStore,
  calendarStore: CalendarStore,
  guideStore: GuideStore,
  pricesAndLimitsStore: PricesAndLimitsStore,
  bookingReader: BookingReader,
) {
  const router = express.Router();

  // Before the check, so that refusals are not cached either.
  router.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  router.use(async (request, response, next) => {
    response.locals.admin = await authenticateAdmin(store, readSessionToken(request));
    next();
  });

  router.get('/me', (_request, response) => {
    response.json({ username: adminOf(response).username });
  });

  router.use('/bookings', createAdminBookingsRouter(bookingReader));
  router.use('/calendar', createCalendarRouter(calendarStore));
  router.use('/guides', createGuidesRouter(guideStore));
  router.use('/prices-and-limits', createPricesAndLimitsRouter(pricesAndLimitsStore));

  return router;
}
