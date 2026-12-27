import { openApiDocument } from '../adapters/inbound/http/openapi';
import { Admin } from '../domain/access';
import { BookingCancelled } from '../domain/bookings';
import { INITIAL_PRICES, priceBooking } from '../domain/pricing';
import type { BookingReader } from '../ports/bookingReader';
import type { BookingStore, SavedBooking } from '../ports/bookingStore';
import type { InTransaction } from '../ports/inTransaction';
import { bookAsAdmin } from './bookAsAdmin';
import { bookAsVisitor } from './bookAsVisitor';
import type { BookingRequest } from './createBooking';

/** Tuesday 12 January 2027, 09:00 in Rossano. */
const NOW = () => new Date('2027-01-12T08:00:00Z');
const admin = Admin.from({ username: 'anna', role: 'admin' });

const request: BookingRequest = {
  requestId: '0b9f4c2e-6a1d-4f3b-9c8e-2d5a7b1e4f60',
  day: '2027-01-13',
  start: '10:00',
  participants: { full: 2 },
  contact: { name: 'Anna Prova', email: 'anna@example.com', phone: '+39 000 0000000' },
  total: 1400,
};

const cancelled: SavedBooking = {
  day: '2027-01-13',
  start: '10:00',
  language: null,
  lines: priceBooking({ full: 2 }, INITIAL_PRICES),
  total: 1400,
  guideName: null,
  code: '7K3M-9QXT-2BFW',
  cancelled: true,
};

/** A request already made, whose booking the administrator has cancelled. */
function setup() {
  const bookings: jest.Mocked<BookingStore> = {
    findByRequestId: jest.fn().mockResolvedValue(cancelled),
    findConfirmed: jest.fn(),
    create: jest.fn(),
  };
  const inTransaction: InTransaction = (work) => work({ bookings } as unknown as Parameters<typeof work>[0]);
  const mail = { mailer: { send: jest.fn(async () => {}) }, allow: jest.fn(() => true) };
  return { bookings, inTransaction, mail };
}

describe('a request sent again after its booking has been cancelled', () => {
  it.each([
    ['inside the three months', request],
    ['outside them', { ...request, day: '2027-01-11' }],
  ])('tells the visitor, %s, and saves and sends nothing', async (_case, sent) => {
    const { bookings, inTransaction, mail } = setup();

    await expect(bookAsVisitor(inTransaction, bookings, sent, 'it', mail, NOW)).rejects.toThrow(BookingCancelled);
    expect(bookings.create).not.toHaveBeenCalled();
    expect(mail.mailer.send).not.toHaveBeenCalled();
  });

  it('gives the administrator its number, as for any request already made', async () => {
    const { bookings, inTransaction, mail } = setup();
    const reader = { findIdByRequestId: jest.fn().mockResolvedValue(41) } as unknown as BookingReader;

    const result = await bookAsAdmin(admin, inTransaction, bookings, reader, request, false, mail, NOW);

    expect(result).toEqual({ id: 41, created: false });
    expect(mail.mailer.send).not.toHaveBeenCalled();
  });

  it('is documented among the conflicts of the visitors', () => {
    const { schema } = openApiDocument.paths['/bookings'].post.responses['409'].content['application/json'];

    expect(schema.properties.code.enum).toContain('BOOKING_CANCELLED');
  });
});
