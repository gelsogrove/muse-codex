import type { Health } from '../domain/health';
import type { DatabasePing } from '../ports/databasePing';

export async function checkHealth(database: DatabasePing): Promise<Health> {
  try {
    await database.ping();
    return { status: 'ok' };
  } catch {
    return { status: 'unavailable' };
  }
}
