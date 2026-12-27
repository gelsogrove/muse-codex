import { Admin } from '../domain/access';
import { INITIAL_PRICES, priceBooking } from '../domain/pricing';
import type { BookingDetail, BookingReader, BookingRow } from '../ports/bookingReader';
import { getBooking } from './getBooking';
import { listBookingsOfDay } from './listBookingsOfDay';

const admin = Admin.from({ username: 'anna', role: 'admin' });

const row: BookingRow = {
  id: 41,
  start: '10:00',
  contactName: 'Anna Prova',
  language: null,
  guide: null,
  lines: priceBooking({ full: 2 }, INITIAL_PRICES),
  total: 1400,
};

const detail: BookingDetail = {
  ...row,
  guide: null,
  day: '2027-01-12',
  contact: { name: 'Anna Prova', email: '', phone: '+39 000 0000000' },
  code: '7K3M-9QXT-2BFW',
  paidOn: '2026-12-26',
};

function readerOf(cancelled: boolean): jest.Mocked<BookingReader> {
  return {
    findByDay: jest.fn().mockResolvedValue([{ ...row, cancelled }]),
    findById: jest.fn().mockResolvedValue({ ...detail, cancelled }),
    findIdByRequestId: jest.fn(),
  };
}

describe('a cancelled booking, as the administrator reads it', () => {
  it('is marked in the list of its day and in its detail', async () => {
    const reader = readerOf(true);

    const [listed] = await listBookingsOfDay(admin, reader, '2027-01-12');
    const booking = await getBooking(admin, reader, 41);

    expect(listed.cancelled).toBe(true);
    expect(booking.cancelled).toBe(true);
    expect(booking.payment.total).toBe(1400);
  });

  it('leaves no mark on a confirmed one', async () => {
    const reader = readerOf(false);

    const [listed] = await listBookingsOfDay(admin, reader, '2027-01-12');
    const booking = await getBooking(admin, reader, 41);

    expect(listed).not.toHaveProperty('cancelled');
    expect(booking).not.toHaveProperty('cancelled');
  });
});
