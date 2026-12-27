import type { Admin } from '../domain/access';
import {
  BookingNotFound,
  countParticipants,
  freeGuidesByLanguage,
  seatsLeft,
  startsStillToCome,
  withoutBooking,
} from '../domain/bookings';
import type { GroupLimits } from '../domain/groupLimits';
import type { Language } from '../domain/guides';
import { canBeBooked, museumTime } from '../domain/museumTime';
import { priceBooking, type Tariff } from '../domain/pricing';
import type { Stores } from '../ports/inTransaction';
import type { BookingReader, GuideName } from '../ports/bookingReader';

export interface BookingOptions {
  /** The starts not yet begun, each with the guides free then, once per language, and its seats: 0 when full. */
  slots: { start: string; guides: (GuideName & { id: number; language: Language })[]; seatsLeft: number }[];
  tariffs: { tariff: Tariff; ticketPrice: number; guideFee: number }[];
  groupLimits: GroupLimits;
}

/**
 * What the administrator can choose from to book in a day, or to change a booking: then its seats and its guide
 * count as free, and the prices are those saved in it.
 */
export async function getBookingOptions(
  admin: Admin,
  { calendar, guides, bookings, pricesAndLimits }: Stores,
  day: string,
  now = new Date(),
  changing?: { reader: BookingReader; id: number },
): Promise<BookingOptions> {
  const own = changing && (await changing.reader.findById(changing.id));
  if (changing && !own) {
    throw new BookingNotFound();
  }
  const today = museumTime(now);
  const [settings, [choice], allGuides, confirmed, configuration] = await Promise.all([
    calendar.getSettings(),
    calendar.findDays(day, day),
    guides.findAll(),
    bookings.findConfirmed(day, day),
    pricesAndLimits.get(),
  ]);
  const { prices, groupLimits, maxSimultaneousVisits, slotCapacity } = configuration;
  // A cancelled booking takes nothing.
  const booked =
    own && !own.cancelled
      ? withoutBooking(confirmed, {
          day: own.day,
          start: own.start,
          guideId: own.guide?.id ?? null,
          people: countParticipants(own.lines),
        })
      : confirmed;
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
    tariffs: (own?.lines ?? priceBooking({}, prices)).map(({ tariff, ticketPrice, guideFee }) => ({ tariff, ticketPrice, guideFee })),
    groupLimits: { min: groupLimits.min, max: groupLimits.max },
  };
}
