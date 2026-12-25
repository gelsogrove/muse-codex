import { GroupSizeOutOfLimits, SlotNotAvailable, TotalChanged } from '../domain/bookings';
import { INITIAL_CALENDAR } from '../domain/calendar';
import type { Guide } from '../domain/guides';
import { INITIAL_PRICES_AND_LIMITS, type PricesAndLimits } from '../domain/pricesAndLimits';
import type { BookingStore, SavedBooking } from '../ports/bookingStore';
import type { CalendarStore } from '../ports/calendarStore';
import type { GuideStore } from '../ports/guideStore';
import type { InTransaction } from '../ports/inTransaction';
import type { PricesAndLimitsStore } from '../ports/pricesAndLimitsStore';
import { type BookingRequest, createBooking } from './createBooking';

/** Tuesday 12 January 2027, 09:00 in Rossano. */
const NOW = () => new Date('2027-01-12T08:00:00Z');

const guide: Guide = {
  id: 7,
  active: true,
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '',
  email: '',
  languages: ['it'],
  availability: [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) => [
    { weekday, start: '10:00' },
    { weekday, start: '12:00' },
  ]),
  absences: [],
};

/** 3 full and 1 reduced, at the initial prices: 3 × 12 + 1 × 10 euro. */
const request: BookingRequest = {
  requestId: '0b9f4c2e-6a1d-4f3b-9c8e-2d5a7b1e4f60',
  day: '2027-01-13',
  start: '10:00',
  language: 'it',
  participants: { full: 3, reduced: 1 },
  contact: { name: 'Anna Prova', email: 'anna@example.com', phone: '333 1234567' },
  total: 4600,
};

interface Data {
  guides?: Guide[];
  booked?: number[];
  configuration?: PricesAndLimits;
  closedByHand?: boolean;
}

function setup({ guides = [guide], booked = [], configuration = INITIAL_PRICES_AND_LIMITS, closedByHand }: Data = {}) {
  const bookings: jest.Mocked<BookingStore> = {
    findByRequestId: jest.fn().mockResolvedValue(undefined),
    findConfirmed: jest
      .fn()
      .mockResolvedValue(booked.map((guideId) => ({ day: request.day, start: request.start, guideId }))),
    create: jest.fn(),
  };
  const calendar: jest.Mocked<CalendarStore> = {
    getSettings: jest.fn().mockResolvedValue(INITIAL_CALENDAR),
    saveSettings: jest.fn(),
    findDays: jest.fn().mockResolvedValue(closedByHand ? [{ day: request.day, open: false }] : []),
    saveDay: jest.fn(),
    deleteDay: jest.fn(),
  };
  const guideStore: jest.Mocked<GuideStore> = {
    findAll: jest.fn().mockResolvedValue(guides),
    create: jest.fn(),
    update: jest.fn(),
    setActive: jest.fn(),
  };
  const pricesAndLimits: jest.Mocked<PricesAndLimitsStore> = {
    get: jest.fn().mockResolvedValue(configuration),
    save: jest.fn(),
  };
  const transaction = jest.fn();
  const inTransaction: InTransaction = (work) => {
    transaction();
    return work({ bookings, calendar, guides: guideStore, pricesAndLimits });
  };
  const book = (change: Partial<BookingRequest> = {}, clock = NOW) =>
    createBooking(inTransaction, bookings, { ...request, ...change }, clock);
  return { book, transaction, bookings };
}

describe('createBooking', () => {
  it('saves a confirmed and paid booking, with a guide, the six tariffs and their prices', async () => {
    const { book, transaction, bookings } = setup();

    await book();

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(bookings.create).toHaveBeenCalledWith({
      requestId: request.requestId,
      day: '2027-01-13',
      start: '10:00',
      language: 'it',
      guideId: 7,
      contact: request.contact,
      lines: [
        { tariff: 'full', participants: 3, ticketPrice: 700, guideFee: 500 },
        { tariff: 'reduced', participants: 1, ticketPrice: 500, guideFee: 500 },
        { tariff: 'youth', participants: 0, ticketPrice: 400, guideFee: 500 },
        { tariff: 'school', participants: 0, ticketPrice: 300, guideFee: 500 },
        { tariff: 'childUnder7', participants: 0, ticketPrice: 0, guideFee: 0 },
        { tariff: 'disability', participants: 0, ticketPrice: 0, guideFee: 500 },
      ],
      total: 4600,
      status: 'confirmed',
      paymentStatus: 'paid',
    });
  });

  it('says it has created the booking, with only the first name of the guide and nothing of the contact', async () => {
    await expect(setup().book()).resolves.toStrictEqual({
      created: true,
      booking: { day: '2027-01-13', start: '10:00', language: 'it', participants: 4, total: 4600, guideName: 'Maria' },
    });
  });

  it('gives the visit to the free guide', async () => {
    const { book, bookings } = setup({ guides: [guide, { ...guide, id: 8 }], booked: [7] });

    await book();

    expect(bookings.create).toHaveBeenCalledWith(expect.objectContaining({ guideId: 8 }));
  });

  it.each<[string, Partial<BookingRequest>, Data]>([
    ['a day already passed', { day: '2027-01-11' }, {}],
    ['a day beyond three months', { day: '2027-04-13' }, {}],
    ['a closing day', { day: '2027-01-18' }, {}],
    ['a day closed by hand', {}, { closedByHand: true }],
    ['a time that is not a start of the calendar', { start: '12:00' }, {}],
    ['a slot whose only guide is taken', {}, { booked: [7] }],
    ['a language nobody speaks', { language: 'es' }, {}],
    [
      'a slot with all the simultaneous visits used up',
      {},
      { guides: [guide, { ...guide, id: 8 }], booked: [7], configuration: { ...INITIAL_PRICES_AND_LIMITS, maxSimultaneousVisits: 1 } },
    ],
  ])('refuses %s and saves nothing', async (_case, change, data) => {
    const { book, bookings } = setup(data);

    await expect(book(change)).rejects.toThrow(SlotNotAvailable);
    expect(bookings.create).not.toHaveBeenCalled();
  });

  it.each(['2027-01-11', '2027-04-13'])('does not open a transaction for %s, outside the window', async (day) => {
    const { book, transaction, bookings } = setup();

    await expect(book({ day })).rejects.toThrow(SlotNotAvailable);
    expect(bookings.findByRequestId).toHaveBeenCalledWith(request.requestId);
    expect(transaction).not.toHaveBeenCalled();
  });

  it('accepts the last day of the three months', async () => {
    // A day later, so that the last day of the window is a Tuesday: the 12th of April is a closing day.
    const later = () => new Date('2027-01-13T08:00:00Z');

    await expect(setup().book({ day: '2027-04-13' }, later)).resolves.toHaveProperty('booking.day', '2027-04-13');
  });

  it('reads the clock again once the transaction has started, so who waited cannot book a begun visit', async () => {
    const { book, transaction } = setup();
    // 09:59 in Rossano before the wait, 10:00 after it.
    const clock = () => new Date(transaction.mock.calls.length ? '2027-01-12T09:00:00Z' : '2027-01-12T08:59:00Z');

    await expect(book({ day: '2027-01-12' }, clock)).rejects.toThrow(SlotNotAvailable);
    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['below the minimum', { full: 3 }],
    ['above the maximum', { full: 17 }],
    ['of an enormous size', { full: 1e300 }],
  ])('refuses a group %s', async (_case, participants) => {
    const { book, bookings } = setup();

    await expect(book({ participants })).rejects.toThrow(GroupSizeOutOfLimits);
    expect(bookings.create).not.toHaveBeenCalled();
  });

  it('applies the limits saved by the administrator', async () => {
    const configuration = { ...INITIAL_PRICES_AND_LIMITS, groupLimits: { min: 5, max: 16 } };

    await expect(setup({ configuration }).book()).rejects.toThrow(GroupSizeOutOfLimits);
  });

  it('refuses a total that is not the one of the prices of this moment, and saves nothing', async () => {
    const configuration = {
      ...INITIAL_PRICES_AND_LIMITS,
      prices: { ...INITIAL_PRICES_AND_LIMITS.prices, full: 800 },
    };
    const { book, bookings } = setup({ configuration });

    await expect(book()).rejects.toThrow(TotalChanged);
    expect(bookings.create).not.toHaveBeenCalled();
  });

  const saved: SavedBooking = {
    day: '2027-01-13',
    start: '10:00',
    language: 'it',
    lines: [
      { tariff: 'full', participants: 3, ticketPrice: 600, guideFee: 500 },
      { tariff: 'reduced', participants: 1, ticketPrice: 500, guideFee: 500 },
    ],
    total: 4300,
    guideName: 'Luca',
  };

  it.each([
    ['inside the window', '2027-01-13'],
    ['that has left the window', '2027-01-11'],
  ])('returns, for a day %s, the booking already made by the same request', async (_case, day) => {
    // The guide is taken and the prices are not those of the booking.
    const { book, bookings } = setup({ booked: [7] });
    bookings.findByRequestId.mockResolvedValue({ ...saved, day });

    await expect(book({ day, participants: { full: 1 } })).resolves.toStrictEqual({
      created: false,
      booking: { day, start: '10:00', language: 'it', participants: 4, total: 4300, guideName: 'Luca' },
    });
    expect(bookings.findByRequestId).toHaveBeenCalledWith(request.requestId);
    expect(bookings.create).not.toHaveBeenCalled();
  });
});
