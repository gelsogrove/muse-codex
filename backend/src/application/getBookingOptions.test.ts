import { Admin } from '../domain/access';
import { INITIAL_CALENDAR } from '../domain/calendar';
import type { Guide } from '../domain/guides';
import { INITIAL_PRICES_AND_LIMITS } from '../domain/pricesAndLimits';
import type { Stores } from '../ports/inTransaction';
import { getBookingOptions } from './getBookingOptions';

/** Tuesday 12 January 2027, 10:30 in Rossano. */
const NOW = new Date('2027-01-12T09:30:00Z');
const admin = Admin.from({ username: 'anna', role: 'admin' });

const guide: Guide = {
  id: 7,
  active: true,
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '333 0000000',
  email: 'maria@example.com',
  languages: ['en', 'it'],
  availability: [2, 3].map((weekday) => ({ weekday, start: '11:30' })),
  absences: [],
};

function setup(closed = false) {
  return {
    calendar: {
      getSettings: jest.fn(async () => INITIAL_CALENDAR),
      findDays: jest.fn(async (day: string) => (closed ? [{ day, open: false }] : [])),
    },
    guides: { findAll: jest.fn(async () => [guide]) },
    bookings: { findConfirmed: jest.fn(async () => []) },
    pricesAndLimits: { get: jest.fn(async () => INITIAL_PRICES_AND_LIMITS) },
  } as unknown as Stores;
}

const startsOf = async (day: string, stores = setup()) =>
  (await getBookingOptions(admin, stores, day, NOW)).slots.map(({ start }) => start);

describe('what the administrator can book in a day', () => {
  it('offers the starts not yet begun, with the free guides, full name, once per language', async () => {
    const { slots } = await getBookingOptions(admin, setup(), '2027-01-12', NOW);

    expect(slots[0]).toStrictEqual({
      start: '11:30',
      seatsLeft: 50,
      guides: [
        { id: 7, firstName: 'Maria', lastName: 'Rossi', language: 'it' },
        { id: 7, firstName: 'Maria', lastName: 'Rossi', language: 'en' },
      ],
    });
    expect(slots.map(({ start }) => start)).not.toContain('10:00');
  });

  it('offers a day beyond the three months of the visitors', async () => {
    await expect(startsOf('2027-09-07')).resolves.not.toEqual([]);
  });

  it('offers nothing on a day gone by', async () => {
    await expect(startsOf('2027-01-05')).resolves.toEqual([]);
  });

  it('offers nothing on a closed day', async () => {
    await expect(startsOf('2027-01-13', setup(true))).resolves.toEqual([]);
  });

  it('gives the six tariffs, schools included, and the group limits', async () => {
    const { tariffs, groupLimits } = await getBookingOptions(admin, setup(), '2027-01-05', NOW);

    expect(tariffs).toStrictEqual([
      { tariff: 'full', ticketPrice: 700, guideFee: 500 },
      { tariff: 'reduced', ticketPrice: 500, guideFee: 500 },
      { tariff: 'youth', ticketPrice: 400, guideFee: 500 },
      { tariff: 'school', ticketPrice: 300, guideFee: 500 },
      { tariff: 'childUnder7', ticketPrice: 0, guideFee: 0 },
      { tariff: 'disability', ticketPrice: 0, guideFee: 500 },
    ]);
    expect(groupLimits).toStrictEqual({ min: 1, max: 16 });
  });
});

describe('the seats the administrator sees', () => {
  it.each([
    [46, 4],
    [50, 0],
    [60, 0],
  ])('keeps the slot and says, with %i people booked, %i seats left', async (people, expected) => {
    const stores = setup();
    jest
      .mocked(stores.bookings.findConfirmed)
      .mockResolvedValue([{ day: '2027-01-12', start: '11:30', guideId: null, people }]);

    const { slots } = await getBookingOptions(admin, stores, '2027-01-12', NOW);

    expect(slots[0]).toMatchObject({ start: '11:30', seatsLeft: expected });
  });
});
