import { hashToken, Unauthenticated } from '../domain/access';
import type { AccessStore, SessionOwner } from '../ports/accessStore';

/** Who owns the session, whatever their role: an unknown or expired one is refused. */
export async function findValidSession(store: AccessStore, token: string | undefined, now: Date): Promise<SessionOwner> {
  const session = token ? await store.findSession(hashToken(token)) : undefined;
  if (!session || session.expiresAt <= now) {
    throw new Unauthenticated();
  }
  return session;
}
