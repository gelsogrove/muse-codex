import express, { type ErrorRequestHandler } from 'express';
import swaggerUi from 'swagger-ui-express';
import { checkHealth } from '../../../application/checkHealth';
import { Forbidden, InvalidCredentials, TooManyAttempts, Unauthenticated } from '../../../domain/access';
import { InvalidOpeningHours, InvalidPeriods } from '../../../domain/calendar';
import { InvalidGroupLimits } from '../../../domain/groupLimits';
import { GuideNotFound } from '../../../domain/guides';
import type { AccessStore } from '../../../ports/accessStore';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { DatabasePing } from '../../../ports/databasePing';
import type { GuideStore } from '../../../ports/guideStore';
import type { PricesAndLimitsStore } from '../../../ports/pricesAndLimitsStore';
import { createAdminRouter } from './adminRouter';
import { openApiDocument } from './openapi';
import { createSessionRouter } from './sessionRouter';
import { createSlotsRouter } from './slotsRouter';

export interface AppDependencies {
  database: DatabasePing;
  accessStore: AccessStore;
  calendarStore: CalendarStore;
  guideStore: GuideStore;
  pricesAndLimitsStore: PricesAndLimitsStore;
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
];

/** Logs the reason on the server; the client only gets a stable code. */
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
    console.error('Request refused:', code);
  } else {
    // Some connection errors have an empty message but still carry a code.
    console.error('Request failed:', error.message || error.code);
  }
  // The type may already be set by the static file that failed.
  response.status(status).type('json').json({ code });
};

export function createApp(dependencies: AppDependencies) {
  const { database, accessStore, calendarStore, guideStore, pricesAndLimitsStore } = dependencies;
  const app = express();
  app.disable('x-powered-by');

  app.get('/health', async (_request, response) => {
    const health = await checkHealth(database);
    response.status(health.status === 'ok' ? 200 : 503).json(health);
  });

  app.use('/slots', createSlotsRouter(calendarStore, guideStore));
  app.use('/session', createSessionRouter(accessStore));
  app.use('/admin', createAdminRouter(accessStore, calendarStore, guideStore, pricesAndLimitsStore));

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use(handleError);

  return app;
}
