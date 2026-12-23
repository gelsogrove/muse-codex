import express from 'express';
import { login } from '../../../application/login';
import { logout } from '../../../application/logout';
import { isValidUsername } from '../../../domain/access';
import type { AccessStore } from '../../../ports/accessStore';
import { clearSessionCookie, readSessionToken, setSessionCookie } from './sessionCookie';

const PASSWORD_MAX_LENGTH = 200;
const BODY_LIMIT = '4kb';

function isValidPassword(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= PASSWORD_MAX_LENGTH;
}

/** Login and logout: outside /admin, which therefore has no exceptions. */
export function createSessionRouter(store: AccessStore) {
  const router = express.Router();

  // Only application/json is parsed: another site cannot send it without a preflight.
  router.post('/', express.json({ limit: BODY_LIMIT }), async (request, response) => {
    const { username, password } = (request.body ?? {}) as Record<string, unknown>;
    if (!isValidUsername(username) || !isValidPassword(password)) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    setSessionCookie(response, await login(store, username, password));
    response.status(204).end();
  });

  router.delete('/', async (request, response) => {
    try {
      await logout(store, readSessionToken(request));
    } finally {
      // Also when the database fails: the browser must not keep the session.
      clearSessionCookie(response);
    }
    response.status(204).end();
  });

  return router;
}
