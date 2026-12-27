import type { Admin } from '../domain/access';
import { freeGuidesByLanguage, seatsLeft, startsStillToCome } from '../domain/bookings';
import type { GroupLimits } from '../domain/groupLimits';
import type { Language } from '../domain/guides';
import { canBeBooked, museumTime } from '../domain/museumTime';
import { priceBooking, type Tariff } from '../domain/pricing';
import type { Stores } from '../ports/inTransaction';
import type { GuideName } from '../ports/bookingReader';

export interface BookingOptions {
  /** The starts not yet begun, each with the guides free then, once per language, and its seats: 0 when full. */
  slots: { start: string; guides: (GuideName & { id: number; language: Language })[]; seatsLeft: number }[];
  tariffs: { tariff: Tariff; ticketPrice: number; guideFee: number }[];
  groupLimits: GroupLimits;
}

/** What the administrator can choose from to book in a day. */
export async function getBookingOptions(
  admin: Admin,
  { calendar, guides, bookings, pricesAndLimits }: Stores,
  day: string,
  now = new Date(),
): Promise<BookingOptions> {
  const today = museumTime(now);
  const [settings, [choice], allGuides, booked, configuration] = await Promise.all([
    calendar.getSettings(),
    calendar.findDays(day, day),
    guides.findAll(),
    bookings.findConfirmed(day, day),
    pricesAndLimits.get(),
  ]);
  const { prices, groupLimits, maxSimultaneousVisits, slotCapacity } = configuration;
  // The starts of a day gone by would all count as still to come.
  const starts = canBeBooked(day, today.day, true) ? startsStillToCome(day, today, settings, choice?.open) : [];

  return {
    slots: starts.map((start) => ({
      start,
      guides: freeGuidesByLanguage({ day, start }, allGuides, booked, maxSimultaneousVisits).map(
        ({ guide: { id, firstName, lastName }, language }) => ({ id, firstName, lastName, language }),
      ),
      seatsLeft: seatsLeft({ day, start }, booked, slotCapacity),
    })),
    tariffs: priceBooking({}, prices).map(({ tariff, ticketPrice, guideFee }) => ({ tariff, ticketPrice, guideFee })),
    groupLimits: { min: groupLimits.min, max: groupLimits.max },
  };
}
