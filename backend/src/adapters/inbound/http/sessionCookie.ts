import type { Request, Response } from 'express';
import { SESSION_DURATION_MS } from '../../../domain/access';

const NAME = 'session';
// Not readable by JavaScript, only over HTTPS (and localhost), never sent by other sites.
const ATTRIBUTES = { httpOnly: true, secure: true, sameSite: 'strict', path: '/' } as const;

export function readSessionToken(request: Request): string | undefined {
  const cookies = request.headers.cookie?.split(';').map((cookie) => cookie.trim()) ?? [];
  return cookies.find((cookie) => cookie.startsWith(`${NAME}=`))?.slice(NAME.length + 1);
}

export function setSessionCookie(response: Response, token: string): void {
  response.cookie(NAME, token, { ...ATTRIBUTES, maxAge: SESSION_DURATION_MS });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(NAME, ATTRIBUTES);
}
