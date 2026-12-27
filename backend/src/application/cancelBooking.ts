import type { Admin } from '../domain/access';
import { BookingNotFound, hasStarted, VisitAlreadyStarted } from '../domain/bookings';
import { museumTime } from '../domain/museumTime';
import type { ChangeStores, InTransaction } from '../ports/inTransaction';

/**
 * Cancels a booking whose visit has not begun: its guide and its seats are free again. A cancelled booking
 * stays cancelled, and asking again changes nothing. No email is sent.
 * True when this call cancelled it, once the transaction has succeeded.
 */
export async function cancelBooking(
  admin: Admin,
  inTransaction: InTransaction<ChangeStores>,
  id: number,
  clock: () => Date = () => new Date(),
): Promise<boolean> {
  return inTransaction(async ({ changes }) => {
    const booking = await changes.findById(id);
    if (!booking) {
      throw new BookingNotFound();
    }
    if (booking.cancelled) {
      return false;
    }
    // Read now, after any wait for other bookings.
    if (hasStarted(booking, museumTime(clock()))) {
      throw new VisitAlreadyStarted();
    }
    await changes.cancel(id);
    return true;
  });
}
