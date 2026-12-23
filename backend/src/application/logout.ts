import { hashToken } from '../domain/access';
import type { AccessStore } from '../ports/accessStore';

export async function logout(store: AccessStore, token: string | undefined): Promise<void> {
  if (token) {
    await store.deleteSession(hashToken(token));
  }
}
