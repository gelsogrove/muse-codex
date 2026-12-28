import type { Admin } from '../domain/access';
import { checkConfirmed, hasStarted, reassignmentsFor, type SeenReassignment } from '../domain/bookings';
import { museumTime } from '../domain/museumTime';
import type { GuideStore } from '../ports/guideStore';
import type { ChangeStores, InTransaction } from '../ports/inTransaction';

/** Later than any booking: the administrator has no limit of months ahead. */
const LAST_DAY = '9999-12-31';

/** A visit passed from one guide to another, by their numbers: nothing of who booked. */
export interface MovedVisit {
  bookingId: number;
  from: number;
  to: number;
}

/**
 * Changes a guide in the same transaction of the bookings, so that no booking is made meanwhile. The visits to
 * come that the guide cannot lead any more pass to other guides, only if the administrator has seen the moves:
 * otherwise, or when one slot has no other guide, the change is refused and nothing of it stays.
 */
export async function changeGuide(
  admin: Admin,
  inTransaction: InTransaction<ChangeStores>,
  id: number,
  change: (guides: GuideStore) => Promise<void>,
  seen: SeenReassignment[],
  clock: () => Date = () => new Date(),
): Promise<MovedVisit[]> {
  return inTransaction(async ({ bookings, guides, reassignments }) => {
    // Read now, after any wait for other bookings.
    const now = museumTime(clock());
    const confirmed = await reassignments.findByGuide(id, now.day);
    const visits = confirmed.filter((visit) => !hasStarted(visit, now));
    const before = visits.length > 0 ? (await guides.findAll()).find((guide) => guide.id === id) : undefined;

    await change(guides);

    // No visit to move, and nothing else is read while the bookings wait. A guide that does not exist has no
    // visit, and the change has already refused it.
    if (!before) {
      return [];
    }
    const booked = await bookings.findConfirmed(now.day, LAST_DAY);
    const moves = reassignmentsFor(visits, before, await guides.findAll(), booked);
    // Undoes the change, like the refusal above.
    checkConfirmed(moves, seen);
    // One after the other: a transaction has one connection.
    for (const { bookingId, guide } of moves) {
      await reassignments.setGuide(bookingId, guide.id);
    }
    return moves.map(({ bookingId, guide }) => ({ bookingId, from: id, to: guide.id }));
  });
}
