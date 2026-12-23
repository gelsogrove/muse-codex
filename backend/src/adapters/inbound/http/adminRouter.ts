import express, { type Response } from 'express';
import { authenticateAdmin } from '../../../application/authenticateAdmin';
import { Admin, Unauthenticated } from '../../../domain/access';
import type { AccessStore } from '../../../ports/accessStore';
import { readSessionToken } from './sessionCookie';

/** The administrator checked by the router, to pass to the use cases. */
export function adminOf(response: Response): Admin {
  const { admin } = response.locals;
  if (!(admin instanceof Admin)) {
    throw new Unauthenticated();
  }
  return admin;
}

/** Every administrative endpoint is registered here, behind the same check. */
export function createAdminRouter(store: AccessStore) {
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

  return router;
}
