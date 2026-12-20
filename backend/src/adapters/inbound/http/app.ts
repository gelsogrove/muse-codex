import express, { type ErrorRequestHandler } from 'express';
import swaggerUi from 'swagger-ui-express';
import { checkHealth } from '../../../application/checkHealth';
import type { DatabasePing } from '../../../ports/databasePing';
import { openApiDocument } from './openapi';

export interface AppDependencies {
  database: DatabasePing;
}

/** Logs the reason on the server; the client only gets a stable code. */
const handleError: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  const status = typeof error.status === 'number' ? error.status : 500;
  console.error('Request failed:', error.message);
  // The type may already be set by the static file that failed.
  response.status(status).type('json').json({ code: status < 500 ? 'INVALID_REQUEST' : 'INTERNAL_ERROR' });
};

export function createApp({ database }: AppDependencies) {
  const app = express();
  app.disable('x-powered-by');

  app.get('/health', async (_request, response) => {
    const health = await checkHealth(database);
    response.status(health.status === 'ok' ? 200 : 503).json(health);
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use(handleError);

  return app;
}
