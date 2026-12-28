import type { Operator } from '../domain/access';
import { checkAdmission } from '../domain/entrance';
import { museumTime } from '../domain/museumTime';
import type { EntranceStore } from '../ports/entranceStore';

/**
 * Records the entrance of the group of a code, once: every check is made again, whatever was checked before.
 * Returns the number of the booking.
 */
export async function registerEntrance(
  operator: Operator,
  entrances: EntranceStore,
  code: string,
  clock: () => Date = () => new Date(),
): Promise<number> {
  const at = clock();
  const now = museumTime(at);
  const booking = await entrances.findByCode(code);
  checkAdmission(booking, now);
  if (await entrances.register(booking, at)) {
    return booking.id;
  }
  // Someone came first, another entrance or a change of the booking: read again to tell why.
  checkAdmission(await entrances.findByCode(code), now);
  throw new Error('Entrance not recorded');
}
