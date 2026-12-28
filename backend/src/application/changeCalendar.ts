import type { Admin } from '../domain/access';
import { DaysWithBookings, daysLeftOut, hasStarted, type OfferedCalendar } from '../domain/bookings';
import { museumTime } from '../domain/museumTime';
import type { CalendarStore } from '../ports/calendarStore';
import type { ChangeStores, InTransaction } from '../ports/inTransaction';

/** Later than any booking: the administrator has no limit of months ahead. */
const LAST_DAY = '9999-12-31';

async function readCalendar(calendar: CalendarStore, from: string, to: string): Promise<OfferedCalendar> {
  // One after the other: a transaction has one connection, which runs one query at a time.
  const settings = await calendar.getSettings();
  const choices = await calendar.findDays(from, to);
  return { settings, chosen: new Map(choices.map(({ day, open }) => [day, open])) };
}

/**
 * Changes the calendar in the same transaction of the bookings, so that no booking is made meanwhile. A change
 * that leaves out a visit booked and not yet begun is refused, and nothing of it stays.
 */
export async function changeCalendar(
  admin: Admin,
  inTransaction: InTransaction<ChangeStores>,
  change: (calendar: CalendarStore) => Promise<void>,
  clock: () => Date = () => new Date(),
): Promise<void> {
  await inTransaction(async ({ bookings, calendar }) => {
    // Read now, after any wait for other bookings.
    const now = museumTime(clock());
    const booked = await bookings.findConfirmed(now.day, LAST_DAY);
    const visits = booked.filter((visit) => !hasStarted(visit, now));
    // Nothing can be left out: the calendar is not read while the bookings wait.
    if (visits.length === 0) {
      await change(calendar);
      return;
    }
    // The days chosen by hand after the last visit cannot matter.
    const lastVisit = visits.map(({ day }) => day).sort()[visits.length - 1];
    const before = await readCalendar(calendar, now.day, lastVisit);

    await change(calendar);

    const days = daysLeftOut(visits, before, await readCalendar(calendar, now.day, lastVisit));
    if (days.length > 0) {
      // Undoes the change.
      throw new DaysWithBookings(days);
    }
  });
}
