import { SlotNotAvailable } from '../domain/bookings';
import { INITIAL_CALENDAR } from '../domain/calendar';
import { createEmailLimits } from '../domain/emailLimits';
import { INITIAL_PRICES_AND_LIMITS } from '../domain/pricesAndLimits';
import type { BookingStore, SavedBooking } from '../ports/bookingStore';
import type { InTransaction } from '../ports/inTransaction';
import { type Mailer, MailNotSent } from '../ports/mailer';
import { bookAsVisitor } from './bookAsVisitor';
import type { BookingRequest } from './createBooking';

/** Tuesday 12 January 2027, 09:00 in Rossano. */
const NOW = () => new Date('2027-01-12T08:00:00Z');

/** Without a guide: the three full tickets alone. */
const request: BookingRequest = {
  requestId: '0b9f4c2e-6a1d-4f3b-9c8e-2d5a7b1e4f60',
  day: '2027-01-13',
  start: '10:00',
  participants: { full: 3 },
  contact: { name: 'Secretname', email: 'secret.visitor@example.com', phone: '333 7654321' },
  total: 2100,
};

const saved: SavedBooking = {
  day: '2027-01-13',
  start: '10:00',
  language: null,
  lines: [{ tariff: 'full', participants: 3, ticketPrice: 700, guideFee: 500 }],
  total: 2100,
  guideName: null,
  code: '7K3M-9QXT-2BFW',
};

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  log.mockRestore();
});

/** Lets the sending, which nobody waits for, run to its end. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

const logged = () => log.mock.calls.flat().map(String).join(' ');

function setup(send: Mailer['send'] = async () => {}) {
  const events: string[] = [];
  const bookings: jest.Mocked<BookingStore> = {
    findByRequestId: jest.fn().mockResolvedValue(undefined),
    findConfirmed: jest.fn().mockResolvedValue([]),
    create: jest.fn(),
  };
  const repositories = {
    bookings,
    calendar: { getSettings: async () => INITIAL_CALENDAR, findDays: async () => [] },
    guides: { findAll: async () => [] },
    pricesAndLimits: { get: async () => INITIAL_PRICES_AND_LIMITS },
  };
  const inTransaction: InTransaction = async (work) => {
    const result = await work(repositories as unknown as Parameters<typeof work>[0]);
    events.push('committed');
    return result;
  };
  const mailer = {
    send: jest.fn((email: Parameters<Mailer['send']>[0]) => {
      events.push('sent');
      return send(email);
    }),
  };
  const mail = { mailer, allow: createEmailLimits() };
  const book = (change: Partial<BookingRequest> = {}) =>
    bookAsVisitor(inTransaction, bookings, { ...request, ...change } as BookingRequest, 'de', mail, NOW);
  return { book, bookings, mailer, events };
}

describe('bookAsVisitor', () => {
  it('sends one email, in the language of the page, after the transaction has ended', async () => {
    const { book, mailer, events } = setup();

    const { booking, created } = await book();
    await settle();

    expect(created).toBe(true);
    expect(events).toEqual(['committed', 'sent']);
    expect(mailer.send).toHaveBeenCalledTimes(1);
    expect(mailer.send.mock.calls[0][0]).toMatchObject({
      to: 'secret.visitor@example.com',
      subject: 'Buchung bestätigt · Museo del Codex',
    });
    expect(mailer.send.mock.calls[0][0].text).toContain(booking.code);
  });

  it('sends nothing for a booking already made', async () => {
    const { book, bookings, mailer } = setup();
    bookings.findByRequestId.mockResolvedValue(saved);

    await expect(book()).resolves.toHaveProperty('created', false);
    await settle();

    expect(mailer.send).not.toHaveBeenCalled();
  });

  it('sends nothing for a booking refused', async () => {
    const { book, mailer } = setup();

    await expect(book({ day: '2027-01-11' })).rejects.toThrow(SlotNotAvailable);
    await settle();

    expect(mailer.send).not.toHaveBeenCalled();
  });

  it('does not wait for the mail service', async () => {
    const { book } = setup(() => new Promise(() => {}));

    await expect(book()).resolves.toHaveProperty('created', true);
  });

  it.each<[string, Mailer['send'], string]>([
    ['the mail service refuses it', () => Promise.reject(new MailNotSent('EENVELOPE 550')), 'EENVELOPE 550'],
    ['anything else fails', () => Promise.reject(new Error('secret.visitor@example.com is wrong')), 'unexpected'],
    [
      'the mailer throws at once',
      () => {
        throw new Error('secret.visitor@example.com is wrong');
      },
      'unexpected',
    ],
  ])('keeps the booking and logs no personal data when %s', async (_case, send, reason) => {
    const { book } = setup(send);

    const { booking } = await book();
    await settle();

    expect(logged()).toContain(reason);
    ['secret', 'Secretname', '7654321', booking.code].forEach((value) => expect(logged()).not.toContain(value));
  });

  it('stops at the limit of an address, counting before sending, and books all the same', async () => {
    const { book, mailer } = setup(() => new Promise(() => {}));

    const results = await Promise.all(Array.from({ length: 8 }, () => book()));
    await settle();

    expect(results.map(({ created }) => created)).toEqual(Array(8).fill(true));
    expect(mailer.send).toHaveBeenCalledTimes(5);
    expect(logged()).toContain('limit');
    expect(logged()).not.toContain('secret');
  });
});
