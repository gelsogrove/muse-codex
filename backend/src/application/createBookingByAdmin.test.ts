import { Admin } from '../domain/access';
import {
  GroupSizeOutOfLimits,
  GuideNotAvailable,
  NotEnoughSeats,
  SlotNotAvailable,
  TotalChanged,
} from '../domain/bookings';
import { INITIAL_CALENDAR } from '../domain/calendar';
import type { Guide } from '../domain/guides';
import { INITIAL_PRICES_AND_LIMITS, type PricesAndLimits } from '../domain/pricesAndLimits';
import type { BookingStore } from '../ports/bookingStore';
import type { InTransaction } from '../ports/inTransaction';
import { type BookingRequest, createBooking } from './createBooking';

/** Tuesday 12 January 2027, 09:00 in Rossano. */
const NOW = () => new Date('2027-01-12T08:00:00Z');
const admin = Admin.from({ username: 'anna', role: 'admin' });

const guide: Guide = {
  id: 7,
  active: true,
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '',
  email: '',
  languages: ['it'],
  availability: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start: '10:00' })),
  absences: [],
};

/** 17 pupils without a guide, at the initial prices: 17 × 3 euro. The initial maximum is 16. */
const school: BookingRequest = {
  requestId: '0b9f4c2e-6a1d-4f3b-9c8e-2d5a7b1e4f60',
  day: '2027-01-13',
  start: '10:00',
  participants: { school: 17 },
  contact: { name: 'Scuola Prova', email: '', phone: '000 0000000' },
  total: 5100,
};

interface Data {
  booked?: number[];
  configuration?: PricesAndLimits;
  closed?: boolean;
}

function setup({ booked = [], configuration = INITIAL_PRICES_AND_LIMITS, closed }: Data = {}) {
  const bookings: jest.Mocked<BookingStore> = {
    findByRequestId: jest.fn().mockResolvedValue(undefined),
    findConfirmed: jest.fn().mockImplementation(async (day: string) => booked.map((guideId) => ({ day, start: '10:00', guideId, people: 4 }))),
    create: jest.fn(),
  };
  const repositories = {
    bookings,
    calendar: {
      getSettings: async () => INITIAL_CALENDAR,
      findDays: async (day: string) => (closed ? [{ day, open: false }] : []),
    },
    guides: { findAll: async () => [guide] },
    pricesAndLimits: { get: async () => configuration },
  };
  const inTransaction: InTransaction = (work) => work(repositories as unknown as Parameters<typeof work>[0]);
  const book = (change: object = {}, sizeConfirmed = true) =>
    createBooking(inTransaction, bookings, { ...school, ...change } as BookingRequest, NOW, { admin, sizeConfirmed });
  return { book, bookings, inTransaction };
}

describe('createBooking by the administrator', () => {
  it('books a school above the maximum once it is confirmed', async () => {
    const { book, bookings } = setup();

    const { created } = await book();

    expect(created).toBe(true);
    expect(bookings.create).toHaveBeenCalledWith(expect.objectContaining({ total: 5100, guideId: null }));
  });

  it('refuses the same group without the confirmation', async () => {
    const { book, bookings } = setup();

    await expect(book({}, false)).rejects.toThrow(GroupSizeOutOfLimits);
    expect(bookings.create).not.toHaveBeenCalled();
  });

  it('books a guided group below the minimum once it is confirmed', async () => {
    const configuration = { ...INITIAL_PRICES_AND_LIMITS, groupLimits: { min: 5, max: 16 } };
    const visit = { guideId: 7, language: 'it', participants: { full: 2 }, total: 2400 };

    await expect(setup({ configuration }).book(visit, false)).rejects.toThrow(GroupSizeOutOfLimits);
    await expect(setup({ configuration }).book(visit)).resolves.toMatchObject({ created: true });
  });

  it('books beyond the three months of the visitors', async () => {
    await expect(setup().book({ day: '2027-09-01' })).resolves.toMatchObject({ created: true });
  });

  it.each([
    ['a day gone by', {}, { day: '2027-01-11' }],
    ['a visit already started', {}, { day: '2027-01-12', start: '09:00' }],
    ['a closed day', { closed: true }, {}],
    ['a time without visits', {}, { start: '03:00' }],
  ])('refuses %s, even with the confirmation', async (_case, data: Data, change) => {
    const { book, bookings } = setup(data);

    await expect(book(change)).rejects.toThrow(SlotNotAvailable);
    expect(bookings.create).not.toHaveBeenCalled();
  });

  it.each([
    ['is taken', { booked: [7] }],
    ['cannot go out, the simultaneous visits being used up', {
      booked: [3],
      configuration: { ...INITIAL_PRICES_AND_LIMITS, maxSimultaneousVisits: 1 },
    }],
  ])('refuses a guide who %s, even with the confirmation', async (_case, data: Data) => {
    const { book } = setup(data);

    await expect(book({ guideId: 7, language: 'it', total: 13600 })).rejects.toThrow(GuideNotAvailable);
  });

  it('computes the total with the current prices', async () => {
    await expect(setup().book({ total: 1 })).rejects.toThrow(TotalChanged);
  });

  it('gives the visitor neither the confirmation nor the longer window', async () => {
    const { bookings, inTransaction } = setup();
    const asVisitor = (change: object) =>
      createBooking(inTransaction, bookings, { ...school, ...change } as BookingRequest, NOW);

    await expect(asVisitor({})).rejects.toThrow(GroupSizeOutOfLimits);
    await expect(asVisitor({ day: '2027-09-01' })).rejects.toThrow(SlotNotAvailable);
  });
});

describe('the seats of a slot, for the administrator', () => {
  const configuration = { ...INITIAL_PRICES_AND_LIMITS, slotCapacity: 16 };

  // 17 pupils: above the maximum of a group and above the capacity.
  it.each([
    ['confirmed', true],
    ['not confirmed: no confirmation is asked in vain', false],
  ])('are not exceeded, with the group %s', async (_case, sizeConfirmed) => {
    const { book, bookings } = setup({ configuration });

    await expect(book({}, sizeConfirmed)).rejects.toThrow(NotEnoughSeats);
    expect(bookings.create).not.toHaveBeenCalled();
  });
});
