import express from 'express';
import { authenticateOperator } from '../../../application/authenticateOperator';
import type { Operator } from '../../../domain/access';
import type { AccessStore } from '../../../ports/accessStore';
import { readSessionToken } from './sessionCookie';

/** Every endpoint of the operator is registered here, behind the same check. */
export function createOperatorRouter(store: AccessStore) {
  const router = express.Router();

  // Before the check, so that refusals are not cached either.
  router.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  router.use(async (request, response, next) => {
    response.locals.operator = await authenticateOperator(store, readSessionToken(request));
    next();
  });

  router.get('/me', (_request, response) => {
    const operator: Operator = response.locals.operator;
    response.json({ username: operator.username });
  });

  return router;
}
