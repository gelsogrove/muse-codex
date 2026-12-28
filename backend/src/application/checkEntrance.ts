import type { Operator } from '../domain/access';
import { countParticipants } from '../domain/bookings';
import { checkAdmission } from '../domain/entrance';
import { museumTime } from '../domain/museumTime';
import type { GuideName } from '../ports/bookingReader';
import type { EntranceStore } from '../ports/entranceStore';

export interface Admitted {
  start: string;
  contactName: string;
  participants: number;
  guide: GuideName | null;
}

/** Tells whether the group of a code can get in, and who it is. Changes nothing. */
export async function checkEntrance(
  operator: Operator,
  entrances: EntranceStore,
  code: string,
  clock: () => Date = () => new Date(),
): Promise<Admitted> {
  const booking = await entrances.findByCode(code);
  checkAdmission(booking, museumTime(clock()));
  // Field by field: the number of the booking and its tariffs stay here.
  const { start, contactName, lines, guide } = booking;
  return { start, contactName, participants: countParticipants(lines), guide };
}
