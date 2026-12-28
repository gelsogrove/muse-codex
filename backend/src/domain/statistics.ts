import { countParticipants } from './bookings';
import { type Language, LANGUAGES } from './guides';
import type { BookingLine, Tariff } from './pricing';

export interface StatisticsGuide {
  id: number;
  firstName: string;
  lastName: string;
}

/** What the statistics need of a confirmed booking: nothing of who booked. */
export interface StatisticsBooking {
  /** 'YYYY-MM' of the visit. */
  month: string;
  /** Null without a guide, like the guide. */
  language: Language | null;
  guide: StatisticsGuide | null;
  lines: Pick<BookingLine, 'tariff' | 'participants'>[];
  total: number;
}

// The free tariffs come out together: how many people have a disability is not told.
const TARIFF_GROUPS = [
  { tariff: 'full', tariffs: ['full'] },
  { tariff: 'reduced', tariffs: ['reduced'] },
  { tariff: 'youth', tariffs: ['youth'] },
  { tariff: 'school', tariffs: ['school'] },
  { tariff: 'free', tariffs: ['childUnder7', 'disability'] },
] as const satisfies { tariff: string; tariffs: Tariff[] }[];

export interface Statistics {
  visitors: number;
  bookings: number;
  /** Euro cents. */
  revenue: number;
  months: { month: string; visitors: number }[];
  languages: { language: Language; visits: number }[];
  tariffs: { tariff: (typeof TARIFF_GROUPS)[number]['tariff']; people: number }[];
  guides: (StatisticsGuide & { visits: number })[];
}

/** Every month touched by the period, in order. */
function monthsBetween(from: string, to: string): string[] {
  const indexOf = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
  const first = indexOf(from);
  return Array.from({ length: indexOf(to) - first + 1 }, (_, offset) => {
    const index = first + offset;
    return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
  });
}

const peopleIn = (bookings: StatisticsBooking[]) => countParticipants(bookings.flatMap(({ lines }) => lines));

/** The guides with a visit, the busiest first; then by number, as two can have the same name. */
function visitsByGuide(bookings: StatisticsBooking[]): Statistics['guides'] {
  const guides = new Map<number, StatisticsGuide & { visits: number }>();
  for (const { guide } of bookings) {
    if (guide) {
      guides.set(guide.id, { ...guide, visits: (guides.get(guide.id)?.visits ?? 0) + 1 });
    }
  }
  return [...guides.values()].sort((a, b) => b.visits - a.visits || a.id - b.id);
}

export function summarize(bookings: StatisticsBooking[], from: string, to: string): Statistics {
  const lines = bookings.flatMap((booking) => booking.lines);
  return {
    visitors: peopleIn(bookings),
    bookings: bookings.length,
    revenue: bookings.reduce((sum, { total }) => sum + total, 0),
    months: monthsBetween(from, to).map((month) => ({
      month,
      visitors: peopleIn(bookings.filter((booking) => booking.month === month)),
    })),
    languages: LANGUAGES.map((language) => ({
      language,
      visits: bookings.filter((booking) => booking.language === language).length,
    })),
    tariffs: TARIFF_GROUPS.map(({ tariff, tariffs }) => ({
      tariff,
      people: countParticipants(lines.filter((line) => (tariffs as readonly Tariff[]).includes(line.tariff))),
    })),
    guides: visitsByGuide(bookings),
  };
}
