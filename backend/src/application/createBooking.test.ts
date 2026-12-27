import { BOOKING_CODE_PATTERN } from '../domain/bookingCode';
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

/** 3 full and 1 reduced with a guide, at the initial prices: 3 × 12 + 1 × 10 euro. */
const request: BookingRequest = {
  requestId: '0b9f4c2e-6a1d-4f3b-9c8e-2d5a7b1e4f60',
  day: '2027-01-13',
  start: '10:00',
  guideId: 7,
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
      .mockResolvedValue(booked.map((guideId) => ({ day: request.day, start: request.start, guideId, people: 4 }))),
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
    // A change can take away the guide or the language of the request, never one of the two only.
    createBooking(inTransaction, bookings, { ...request, ...change } as BookingRequest, clock);
  return { book, transaction, bookings };
}

/** Random at every booking: only its format can be foretold. */
const anyCode = expect.stringMatching(BOOKING_CODE_PATTERN);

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
      code: anyCode,
    });
  });

  it('returns the code it has saved, a different one for every booking', async () => {
    const { book, bookings } = setup();

    const first = await book();
    const second = await book();

    expect(bookings.create.mock.calls.map(([saved]) => saved.code)).toEqual([first.booking.code, second.booking.code]);
    expect(second.booking.code).not.toBe(first.booking.code);
  });

  it('says it has created the booking, with only the first name of the guide and nothing of the contact', async () => {
    await expect(setup().book()).resolves.toStrictEqual({
      created: true,
      booking: {
        day: '2027-01-13',
        start: '10:00',
        language: 'it',
        participants: 4,
        total: 4600,
        guideName: 'Maria',
        code: anyCode,
      },
    });
  });

  it('gives the visit to the guide chosen, although another one is free', async () => {
    const { book, bookings } = setup({ guides: [guide, { ...guide, id: 8 }] });

    await book({ guideId: 8 });

    expect(bookings.create).toHaveBeenCalledWith(expect.objectContaining({ guideId: 8 }));
  });

  it.each<[string, Partial<BookingRequest>, Data]>([
    ['a day already passed', { day: '2027-01-11' }, {}],
    ['a day beyond three months', { day: '2027-04-13' }, {}],
    ['a closing day', { day: '2027-01-18' }, {}],
    ['a day closed by hand', {}, { closedByHand: true }],
    ['a time that is not a start of the calendar', { start: '12:00' }, {}],
  ])('refuses %s and saves nothing', async (_case, change, data) => {
    const { book, bookings } = setup(data);

    await expect(book(change)).rejects.toThrow(SlotNotAvailable);
    expect(bookings.create).not.toHaveBeenCalled();
  });

  const oneAtATime = { ...INITIAL_PRICES_AND_LIMITS, maxSimultaneousVisits: 1 };

  it.each<[string, Partial<BookingRequest>, Data]>([
    ['who has already a group at that time', {}, { guides: [guide, { ...guide, id: 8 }], booked: [7] }],
    ['who does not speak the language asked', { language: 'es' }, {}],
    ['who does not exist', { guideId: 99 }, {}],
    ['who has been deactivated', {}, { guides: [{ ...guide, active: false }] }],
    ['who is absent', {}, { guides: [{ ...guide, absences: [{ from: '2027-01-13', to: '2027-01-13' }] }] }],
    [
      'once the simultaneous visits are used up',
      {},
      { guides: [guide, { ...guide, id: 8 }], booked: [8], configuration: oneAtATime },
    ],
  ])('refuses a guide %s and saves nothing', async (_case, change, data) => {
    const { book, bookings } = setup(data);

    await expect(book(change)).rejects.toThrow(GuideNotAvailable);
    expect(bookings.create).not.toHaveBeenCalled();
  });

  /** The same visit without a guide: the tickets only, 3 × 7 + 5 euro. */
  const unguided = { guideId: undefined, language: undefined, total: 2600 };

  it('books without a guide: no guide, no language and no guide fee', async () => {
    const { book, bookings } = setup();

    await expect(book(unguided)).resolves.toStrictEqual({
      created: true,
      booking: {
        day: '2027-01-13',
        start: '10:00',
        language: null,
        participants: 4,
        total: 2600,
        guideName: null,
        code: anyCode,
      },
    });
    expect(bookings.create).toHaveBeenCalledWith(
      expect.objectContaining({ guideId: null, language: null, total: 2600 }),
    );
  });

  it.each<[string, Data]>([
    ['every guide is taken', { booked: [7] }],
    ['there is no guide at all', { guides: [] }],
    ['the simultaneous visits are used up', { booked: [8], configuration: oneAtATime }],
  ])('books without a guide although %s', async (_case, data) => {
    await expect(setup(data).book(unguided)).resolves.toHaveProperty('created', true);
  });

  it('asks no minimum of a group without a guide', async () => {
    const configuration = { ...INITIAL_PRICES_AND_LIMITS, groupLimits: { min: 4, max: 16 } };

    await expect(
      setup({ configuration }).book({ ...unguided, participants: { full: 2 }, total: 1400 }),
    ).resolves.toHaveProperty('booking.participants', 2);
  });

  it('keeps the maximum for a group without a guide', async () => {
    await expect(setup().book({ ...unguided, participants: { full: 17 } })).rejects.toThrow(GroupSizeOutOfLimits);
  });

  it('refuses without a guide a total that includes the guide fee', async () => {
    await expect(setup().book({ ...unguided, total: 4600 })).rejects.toThrow(TotalChanged);
  });

  it('returns the booking without a guide already made by the same request, although a guide is now asked', async () => {
    const { book, bookings } = setup();
    bookings.findByRequestId.mockResolvedValue({ ...saved, language: null, guideName: null, total: 2600 });

    await expect(book()).resolves.toStrictEqual({
      created: false,
      booking: {
        day: '2027-01-13',
        start: '10:00',
        language: null,
        participants: 4,
        total: 2600,
        guideName: null,
        code: saved.code,
      },
    });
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
    const configuration = { ...INITIAL_PRICES_AND_LIMITS, groupLimits: { min: 4, max: 16 } };
    const { book, bookings } = setup({ configuration });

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
    code: '7K3M-9QXT-2BFW',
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
      booking: {
        day,
        start: '10:00',
        language: 'it',
        participants: 4,
        total: 4300,
        guideName: 'Luca',
        code: saved.code,
      },
    });
    expect(bookings.findByRequestId).toHaveBeenCalledWith(request.requestId);
    expect(bookings.create).not.toHaveBeenCalled();
  });

  /** People already booked in the slot, without a guide: the initial capacity is 50. */
  const taken = (people: number, data: Data = {}) => {
    const context = setup(data);
    context.bookings.findConfirmed.mockResolvedValue([
      { day: request.day, start: request.start, guideId: null, people },
    ]);
    return context;
  };

  it('books the last seats of the slot', async () => {
    await expect(taken(46).book()).resolves.toHaveProperty('created', true);
  });

  it.each<[string, Partial<BookingRequest>]>([
    ['with a guide', {}],
    ['without a guide', unguided],
    // 2 full and 1 child: who pays nothing takes a seat too.
    ['with someone free', { ...unguided, participants: { full: 2, childUnder7: 1 }, total: 1400 }],
  ])('refuses more people than the seats left, %s, and saves nothing', async (_case, change) => {
    const { book, bookings } = taken(48);

    await expect(book(change)).rejects.toThrow(NotEnoughSeats);
    expect(bookings.create).not.toHaveBeenCalled();
  });

  it('refuses a slot already over a capacity lowered afterwards', async () => {
    const configuration = { ...INITIAL_PRICES_AND_LIMITS, slotCapacity: 10 };

    await expect(taken(20, { configuration }).book(unguided)).rejects.toThrow(NotEnoughSeats);
  });

  it('says the group is too large before looking at the seats', async () => {
    await expect(taken(48).book({ ...unguided, participants: { full: 17 } })).rejects.toThrow(GroupSizeOutOfLimits);
  });

  it('returns the booking already made by the same request, although the slot is full', async () => {
    const { book, bookings } = taken(50);
    bookings.findByRequestId.mockResolvedValue(saved);

    await expect(book()).resolves.toHaveProperty('created', false);
    expect(bookings.create).not.toHaveBeenCalled();
  });
});
