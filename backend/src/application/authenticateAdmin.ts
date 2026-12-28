import { Admin } from '../domain/access';
import type { AccessStore } from '../ports/accessStore';
import { findValidSession } from './findValidSession';

export async function authenticateAdmin(store: AccessStore, token: string | undefined, now = new Date()): Promise<Admin> {
  return Admin.from(await findValidSession(store, token, now));
}
