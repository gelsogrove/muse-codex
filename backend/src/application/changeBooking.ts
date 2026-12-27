import type { Admin } from '../domain/access';
import { BookingCancelled, BookingNotFound, type Contact, countParticipants, TotalChanged } from '../domain/bookings';
import { bookingTotal, TARIFFS, withParticipants } from '../domain/pricing';
import type { EditableBooking } from '../ports/bookingChanges';
import type { ChangeStores, InTransaction } from '../ports/inTransaction';
import { checkVisit, type VisitRequest } from './checkVisit';

/** All the data of a booking, as they must be after the change. */
export type BookingAmendment = VisitRequest & { contact: Contact };

/** In cents, what was paid before the change and what is paid after it. */
export interface ChangedTotals {
  previousTotal: number;
  total: number;
}

/** Day, time, guide, language and people as they are saved. */
function isSameVisit(saved: EditableBooking, amendment: BookingAmendment): boolean {
  return (
    amendment.day === saved.day &&
    amendment.start === saved.start &&
    (amendment.guideId ?? null) === saved.guideId &&
    (amendment.language ?? null) === saved.language &&
    TARIFFS.every(
      (tariff) =>
        (amendment.participants[tariff] ?? 0) ===
        (saved.lines.find((line) => line.tariff === tariff)?.participants ?? 0),
    )
  );
}

/**
 * The administrator changes a booking, at the prices saved in it: code, request and payment stay, and no email
 * is sent. A change of the contact only is always saved; any other follows the rules of a new booking, without
 * counting the booking against itself. Whoever saves last wins.
 */
export async function changeBooking(
  admin: Admin,
  inTransaction: InTransaction<ChangeStores>,
  id: number,
  amendment: BookingAmendment,
  sizeConfirmed: boolean,
  clock: () => Date = () => new Date(),
): Promise<ChangedTotals> {
  return inTransaction(async (stores) => {
    const saved = await stores.edits.findById(id);
    if (!saved) {
      throw new BookingNotFound();
    }
    if (saved.cancelled) {
      throw new BookingCancelled();
    }
    const lines = withParticipants(saved.lines, amendment.participants);
    const total = bookingTotal(lines, amendment.guideId !== undefined);

    if (isSameVisit(saved, amendment)) {
      if (total !== amendment.total) {
        throw new TotalChanged();
      }
    } else {
      const { day, start, guideId } = saved;
      await checkVisit(stores, amendment, {
        price: () => lines,
        clock,
        byAdmin: { admin, sizeConfirmed },
        own: { day, start, guideId, people: countParticipants(saved.lines) },
      });
    }

    await stores.edits.update(id, {
      day: amendment.day,
      start: amendment.start,
      language: amendment.language ?? null,
      guideId: amendment.guideId ?? null,
      contact: amendment.contact,
      lines,
      total,
    });
    // The saved total: it is always the one of the saved lines, with the fee when there is a guide.
    return { previousTotal: bookingTotal(saved.lines, saved.guideId !== null), total };
  });
}
