import { Operator } from '../domain/access';
import type { AccessStore } from '../ports/accessStore';
import { findValidSession } from './findValidSession';

export async function authenticateOperator(
  store: AccessStore,
  token: string | undefined,
  now = new Date(),
): Promise<Operator> {
  return Operator.from(await findValidSession(store, token, now));
}
