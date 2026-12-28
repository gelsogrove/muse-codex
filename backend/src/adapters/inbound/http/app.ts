import express, { type ErrorRequestHandler } from 'express';
import swaggerUi from 'swagger-ui-express';
import { checkHealth } from '../../../application/checkHealth';
import { createEmailLimits } from '../../../domain/emailLimits';
import {
  Forbidden,
  InvalidCredentials,
  type Operator,
  TooManyAttempts,
  Unauthenticated,
} from '../../../domain/access';
import {
  BookingCancelled,
  BookingNotFound,
  DaysWithBookings,
  GroupSizeOutOfLimits,
  GuideNotAvailable,
  NoOtherGuide,
  NotEnoughSeats,
  ReassignmentsNotConfirmed,
  SlotNotAvailable,
  TotalChanged,
  VisitAlreadyStarted,
} from '../../../domain/bookings';
import { InvalidOpeningHours, InvalidPeriods } from '../../../domain/calendar';
import { AlreadyEntered, OtherDay, OtherTime } from '../../../domain/entrance';
import { InvalidGroupLimits } from '../../../domain/groupLimits';
import { GuideNotFound } from '../../../domain/guides';
import type { AccessStore } from '../../../ports/accessStore';
import type { BookingReader } from '../../../ports/bookingReader';
import type { BookingStore } from '../../../ports/bookingStore';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { DatabasePing } from '../../../ports/databasePing';
import type { EntranceStore } from '../../../ports/entranceStore';
import type { GuideStore } from '../../../ports/guideStore';
import type { ChangeStores, InTransaction } from '../../../ports/inTransaction';
import type { Mailer } from '../../../ports/mailer';
import type { PricesAndLimitsStore } from '../../../ports/pricesAndLimitsStore';
import type { StatisticsReader } from '../../../ports/statisticsReader';
import { createAdminRouter } from './adminRouter';
import { createBookingsRouter } from './bookingsRouter';
import { openApiDocument } from './openapi';
import { createOperatorRouter } from './operatorRouter';
import { createSessionRouter } from './sessionRouter';
import { createSlotsRouter } from './slotsRouter';
import { createTariffsRouter } from './tariffsRouter';

export interface AppDependencies {
  database: DatabasePing;
  accessStore: AccessStore;
  calendarStore: CalendarStore;
  guideStore: GuideStore;
  pricesAndLimitsStore: PricesAndLimitsStore;
  bookingStore: BookingStore;
  bookingReader: BookingReader;
  inTransaction: InTransaction<ChangeStores>;
  /** Absent: no entrance can be checked or recorded. */
  entranceStore?: EntranceStore;
  /** Absent: there are no statistics. */
  statisticsReader?: StatisticsReader;
  /** Absent: no email is sent. */
  mailer?: Mailer;
}

const DOMAIN_ERRORS = [
  { type: InvalidCredentials, status: 401, code: 'INVALID_CREDENTIALS' },
  { type: Unauthenticated, status: 401, code: 'UNAUTHENTICATED' },
  { type: Forbidden, status: 403, code: 'FORBIDDEN' },
  { type: TooManyAttempts, status: 429, code: 'TOO_MANY_ATTEMPTS' },
  { type: InvalidPeriods, status: 400, code: 'INVALID_PERIODS' },
  { type: InvalidOpeningHours, status: 400, code: 'INVALID_OPENING_HOURS' },
  { type: InvalidGroupLimits, status: 400, code: 'INVALID_GROUP_LIMITS' },
  { type: GuideNotFound, status: 404, code: 'GUIDE_NOT_FOUND' },
  { type: BookingNotFound, status: 404, code: 'BOOKING_NOT_FOUND' },
  { type: GroupSizeOutOfLimits, status: 400, code: 'GROUP_SIZE_OUT_OF_LIMITS' },
  { type: SlotNotAvailable, status: 409, code: 'SLOT_NOT_AVAILABLE' },
  { type: GuideNotAvailable, status: 409, code: 'GUIDE_NOT_AVAILABLE' },
  { type: NotEnoughSeats, status: 409, code: 'NOT_ENOUGH_SEATS' },
  { type: TotalChanged, status: 409, code: 'TOTAL_CHANGED' },
  { type: VisitAlreadyStarted, status: 409, code: 'VISIT_ALREADY_STARTED' },
  { type: BookingCancelled, status: 409, code: 'BOOKING_CANCELLED' },
  { type: DaysWithBookings, status: 409, code: 'DAYS_WITH_BOOKINGS' },
  { type: NoOtherGuide, status: 409, code: 'NO_OTHER_GUIDE' },
  { type: ReassignmentsNotConfirmed, status: 409, code: 'REASSIGNMENTS_NOT_CONFIRMED' },
  { type: AlreadyEntered, status: 409, code: 'ALREADY_ENTERED' },
  { type: OtherDay, status: 409, code: 'ENTRANCE_OTHER_DAY' },
  { type: OtherTime, status: 409, code: 'ENTRANCE_OTHER_TIME' },
];

/** Logs the reason on the server; the client only gets a stable code, with the details of the errors that have them. */
const handleError: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  const known = DOMAIN_ERRORS.find(({ type }) => error instanceof type);
  const status = known?.status ?? (typeof error.status === 'number' ? error.status : 500);
  const code = known?.code ?? (status < 500 ? 'INVALID_REQUEST' : 'INTERNAL_ERROR');
  // The message of a client error can quote the body, password included: log only the code.
  if (status < 500) {
    // Who tried, when it is an operator: whoever tries codes at the entrance leaves a trace.
    const operator: Operator | undefined = response.locals.operator;
    console.error('Request refused:', operator ? `${code} by ${operator.username}` : code);
  } else {
    // Some connection errors have an empty message but still carry a code.
    console.error('Request failed:', error.message || error.code);
  }
  // The type may already be set by the static file that failed.
  // Only the errors of the domain can add details.
  response.status(status).type('json').json({ code, ...(known && error.details) });
};

export function createApp(dependencies: AppDependencies) {
  const { database, accessStore, calendarStore, guideStore, pricesAndLimitsStore } = dependencies;
  const { bookingStore, bookingReader, inTransaction, entranceStore, statisticsReader, mailer } = dependencies;
  const app = express();
  app.disable('x-powered-by');
  // One count of the emails, whoever books.
  const mail = mailer && { mailer, allow: createEmailLimits() };

  app.get('/health', async (_request, response) => {
    const health = await checkHealth(database);
    response.status(health.status === 'ok' ? 200 : 503).json(health);
  });

  app.use(
    '/slots',
    createSlotsRouter({
      calendar: calendarStore,
      guides: guideStore,
      bookings: bookingStore,
      pricesAndLimits: pricesAndLimitsStore,
    }),
  );
  app.use('/tariffs', createTariffsRouter(pricesAndLimitsStore));
  app.use('/bookings', createBookingsRouter(inTransaction, bookingStore, mail));
  app.use('/session', createSessionRouter(accessStore));
  const adminBookings = {
    reader: bookingReader,
    stores: {
      calendar: calendarStore,
      guides: guideStore,
      bookings: bookingStore,
      pricesAndLimits: pricesAndLimitsStore,
    },
    inTransaction,
    mail,
  };
  app.use(
    '/admin',
    createAdminRouter(accessStore, calendarStore, guideStore, pricesAndLimitsStore, adminBookings, statisticsReader),
  );

  app.use('/operator', createOperatorRouter(accessStore, entranceStore));

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use(handleError);

  return app;
}
