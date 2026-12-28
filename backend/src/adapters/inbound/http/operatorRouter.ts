import express from 'express';
import { authenticateOperator } from '../../../application/authenticateOperator';
import { checkEntrance } from '../../../application/checkEntrance';
import { registerEntrance } from '../../../application/registerEntrance';
import type { Operator } from '../../../domain/access';
import { parseBookingCode } from '../../../domain/bookingCode';
import type { AccessStore } from '../../../ports/accessStore';
import type { EntranceStore } from '../../../ports/entranceStore';
import { fieldsOf } from './inputChecks';
import { readSessionToken } from './sessionCookie';

const BODY_LIMIT = '1kb';

/** The code travels in the body only: an address ends up in logs and histories. */
function codeOf(body: unknown): string | undefined {
  const { code } = fieldsOf(body);
  return typeof code === 'string' ? parseBookingCode(code) : undefined;
}

/** Every endpoint of the operator is registered here, behind the same check. */
export function createOperatorRouter(store: AccessStore, entrances?: EntranceStore) {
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

  if (entrances) {
    router.post('/entrance-checks', express.json({ limit: BODY_LIMIT }), async (request, response) => {
      const code = codeOf(request.body);
      if (!code) {
        response.status(400).json({ code: 'INVALID_REQUEST' });
        return;
      }
      response.json(await checkEntrance(response.locals.operator, entrances, code));
    });

    router.post('/entrances', express.json({ limit: BODY_LIMIT }), async (request, response) => {
      const code = codeOf(request.body);
      if (!code) {
        response.status(400).json({ code: 'INVALID_REQUEST' });
        return;
      }
      const operator: Operator = response.locals.operator;
      const id = await registerEntrance(operator, entrances, code);
      // The number of the booking, never its code or the name of who booked.
      console.log(`Entrance registered: ${id} by ${operator.username}`);
      response.status(204).end();
    });
  }

  return router;
}
