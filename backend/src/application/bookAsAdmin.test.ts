import { Admin } from '../domain/access';
import { BOOKING_CODE_PATTERN } from '../domain/bookingCode';
import { INITIAL_CALENDAR } from '../domain/calendar';
import { createEmailLimits } from '../domain/emailLimits';
import { INITIAL_PRICES_AND_LIMITS } from '../domain/pricesAndLimits';
import type { BookingReader } from '../ports/bookingReader';
import type { BookingStore, SavedBooking } from '../ports/bookingStore';
import type { InTransaction } from '../ports/inTransaction';
import { type Mailer, MailNotSent } from '../ports/mailer';
import { bookAsAdmin } from './bookAsAdmin';
import type { BookingRequest } from './createBooking';

/** Tuesday 12 January 2027, 09:00 in Rossano. */
const NOW = () => new Date('2027-01-12T08:00:00Z');
const admin = Admin.from({ username: 'anna', role: 'admin' });

const request: BookingRequest = {
  requestId: '0b9f4c2e-6a1d-4f3b-9c8e-2d5a7b1e4f60',
  day: '2027-01-13',
  start: '10:00',
  participants: { school: 20 },
  contact: { name: 'Secretname', email: 'secret.school@example.com', phone: '333 7654321' },
  total: 6000,
};

const saved: SavedBooking = {
  day: request.day,
  start: request.start,
  language: null,
  lines: [{ tariff: 'school', participants: 20, ticketPrice: 300, guideFee: 500 }],
  total: 6000,
  guideName: null,
  code: '7K3M-9QXT-2BFW',
};

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => log.mockRestore());

const settle = () => new Promise((resolve) => setImmediate(resolve));
const logged = () => log.mock.calls.flat().map(String).join(' ');

function setup(send: Mailer['send'] = async () => {}) {
  const bookings: jest.Mocked<BookingStore> = {
    findByRequestId: jest.fn().mockResolvedValue(undefined),
    findConfirmed: jest.fn().mockResolvedValue([]),
    create: jest.fn(),
  };
  const reader: jest.Mocked<BookingReader> = {
    findByDay: jest.fn(),
    findById: jest.fn(),
    findIdByRequestId: jest.fn().mockResolvedValue(43),
  };
  const repositories = {
    bookings,
    calendar: { getSettings: async () => INITIAL_CALENDAR, findDays: async () => [] },
    guides: { findAll: async () => [] },
    pricesAndLimits: { get: async () => INITIAL_PRICES_AND_LIMITS },
  };
  const inTransaction: InTransaction = (work) => work(repositories as unknown as Parameters<typeof work>[0]);
  const mailer = { send: jest.fn(send) };
  const mail = { mailer, allow: createEmailLimits() };
  const book = (change: Partial<BookingRequest> = {}, sizeConfirmed = true) =>
    bookAsAdmin(
      admin,
      inTransaction,
      bookings,
      reader,
      { ...request, ...change } as BookingRequest,
      sizeConfirmed,
      mail,
      NOW,
    );
  return { book, bookings, reader, mailer, mail };
}

const sentBy = (mailer: { send: jest.Mock }) => mailer.send.mock.calls.map(([email]) => email);

describe('bookAsAdmin', () => {
  it('books, and answers with the number of the booking only', async () => {
    const { book, reader } = setup();

    await expect(book()).resolves.toStrictEqual({ id: 43, created: true });
    expect(reader.findIdByRequestId).toHaveBeenCalledWith(request.requestId);
  });

  it('sends the email of the visitors, in Italian, with the code saved', async () => {
    const { book, bookings, mailer } = setup();

    await book();
    await settle();

    const [email] = sentBy(mailer);
    const [booking] = bookings.create.mock.calls[0];
    expect(booking.code).toMatch(BOOKING_CODE_PATTERN);
    expect(email.to).toBe('secret.school@example.com');
    expect(email.subject).toBe('Prenotazione confermata · Museo del Codex');
    expect(email.text).toContain(booking.code);
  });

  it('sends nothing, and logs nothing, without an address', async () => {
    const { book, bookings, mailer } = setup();

    await book({ contact: { ...request.contact, email: '' } });
    await settle();

    expect(bookings.create).toHaveBeenCalledWith(expect.objectContaining({ contact: expect.objectContaining({ email: '' }) }));
    expect(mailer.send).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });

  it('gives the number of a request already made, without a second email', async () => {
    const { book, bookings, mailer } = setup();
    bookings.findByRequestId.mockResolvedValue(saved);

    await expect(book()).resolves.toStrictEqual({ id: 43, created: false });
    await settle();
    expect(mailer.send).not.toHaveBeenCalled();
  });

  it('sends five emails a day to an address, then refuses', async () => {
    const { book, mailer } = setup();

    for (const count of [1, 2, 3, 4, 5, 6]) {
      await book({ requestId: `request-${count}` });
    }
    await settle();

    expect(mailer.send).toHaveBeenCalledTimes(5);
    expect(logged()).toBe('Confirmation email not sent: refused by the limits');
  });

  it('keeps the booking when the email fails, and logs only the reason', async () => {
    const { book } = setup(async () => {
      throw new MailNotSent('ECONNECTION');
    });

    await expect(book()).resolves.toStrictEqual({ id: 43, created: true });
    await settle();
    expect(logged()).toBe('Confirmation email not sent: ECONNECTION');
  });

  it('sends the email even if the number cannot be read: the same request sent again sends none', async () => {
    const { book, reader, mailer } = setup();
    reader.findIdByRequestId.mockRejectedValue(new Error('connection lost'));

    await expect(book()).rejects.toThrow('connection lost');
    await settle();
    expect(mailer.send).toHaveBeenCalledTimes(1);
  });

  it('books nothing without the confirmation of the size', async () => {
    const { book, mailer } = setup();

    await expect(book({}, false)).rejects.toThrow();
    expect(mailer.send).not.toHaveBeenCalled();
  });
});
