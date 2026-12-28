import type { Language } from './guides';
import type { Participants } from './pricing';
import { type StatisticsBooking, summarize } from './statistics';

const maria = { id: 7, firstName: 'Maria', lastName: 'Rossi' };
const luca = { id: 9, firstName: 'Luca', lastName: 'Toscano' };

const booking = (
  participants: Participants,
  total: number,
  guide: StatisticsBooking['guide'] = maria,
  language: Language | null = 'it',
  month = '2027-01',
): StatisticsBooking => ({
  month,
  language,
  guide,
  lines: Object.entries(participants).map(([tariff, people]) => ({
    tariff: tariff as StatisticsBooking['lines'][number]['tariff'],
    participants: people,
  })),
  total,
});

const january = (bookings: StatisticsBooking[]) => summarize(bookings, '2027-01-01', '2027-01-31');

describe('statistics of a period', () => {
  it('adds up the two bookings of the example', () => {
    const bookings = [
      booking({ full: 3, reduced: 1 }, 4600),
      booking({ school: 12 }, 9600, luca, 'en'),
    ];

    expect(january(bookings)).toEqual({
      visitors: 16,
      bookings: 2,
      revenue: 14200,
      months: [{ month: '2027-01', visitors: 16 }],
      languages: [
        { language: 'it', visits: 1 },
        { language: 'en', visits: 1 },
        { language: 'es', visits: 0 },
        { language: 'fr', visits: 0 },
        { language: 'de', visits: 0 },
      ],
      tariffs: [
        { tariff: 'full', people: 3 },
        { tariff: 'reduced', people: 1 },
        { tariff: 'youth', people: 0 },
        { tariff: 'school', people: 12 },
        { tariff: 'free', people: 0 },
      ],
      guides: [
        { ...maria, visits: 1 },
        { ...luca, visits: 1 },
      ],
    });
  });

  it('counts a booking without a guide in the people and the money, not in languages and guides', () => {
    const statistics = january([booking({ youth: 2 }, 800, null, null)]);

    expect(statistics).toMatchObject({ visitors: 2, bookings: 1, revenue: 800, guides: [] });
    expect(statistics.tariffs).toContainEqual({ tariff: 'youth', people: 2 });
    expect(statistics.languages.every(({ visits }) => visits === 0)).toBe(true);
  });

  it('joins the two free tariffs in one item', () => {
    const { tariffs } = january([booking({ childUnder7: 2, disability: 1 }, 0)]);

    expect(tariffs.map(({ tariff }) => tariff)).toEqual(['full', 'reduced', 'youth', 'school', 'free']);
    expect(tariffs).toContainEqual({ tariff: 'free', people: 3 });
  });

  it('takes the saved total, whatever the lines say', () => {
    const saved = { ...booking({ full: 2 }, 1234), lines: [{ tariff: 'full' as const, participants: 2, ticketPrice: 700 }] };

    expect(january([saved]).revenue).toBe(1234);
  });

  it('gives every month of the period in order, the empty ones too, over the new year', () => {
    const bookings = [
      booking({ full: 2 }, 1400, maria, 'it', '2027-02'),
      booking({ full: 1 }, 700, maria, 'it', '2026-11'),
      booking({ full: 3 }, 2100, maria, 'it', '2027-02'),
    ];

    expect(summarize(bookings, '2026-11-15', '2027-02-01').months).toEqual([
      { month: '2026-11', visitors: 1 },
      { month: '2026-12', visitors: 0 },
      { month: '2027-01', visitors: 0 },
      { month: '2027-02', visitors: 5 },
    ]);
  });

  it('gives all zeros and no guide for a period without bookings', () => {
    const statistics = january([]);

    expect(statistics).toMatchObject({ visitors: 0, bookings: 0, revenue: 0, guides: [] });
    expect(statistics.months).toEqual([{ month: '2027-01', visitors: 0 }]);
    expect(statistics.languages).toHaveLength(5);
    expect(statistics.tariffs).toHaveLength(5);
    expect(statistics.tariffs.every(({ people }) => people === 0)).toBe(true);
  });

  it('lists the guides by visits, then by number, keeping apart two with the same name', () => {
    const namesake = { ...maria, id: 3 };
    const bookings = [
      booking({ full: 1 }, 700, luca),
      booking({ full: 1 }, 700, maria),
      booking({ full: 1 }, 700, namesake),
      booking({ full: 1 }, 700, luca),
    ];

    expect(january(bookings).guides).toEqual([
      { ...luca, visits: 2 },
      { ...namesake, visits: 1 },
      { ...maria, visits: 1 },
    ]);
  });
});
