import { Admin, hashToken, Unauthenticated } from '../domain/access';
import type { AccessStore } from '../ports/accessStore';

export async function authenticateAdmin(store: AccessStore, token: string | undefined, now = new Date()): Promise<Admin> {
  const session = token ? await store.findSession(hashToken(token)) : undefined;
  if (!session || session.expiresAt <= now) {
    throw new Unauthenticated();
  }
  return Admin.from(session);
}
