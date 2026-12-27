import { Admin } from '../domain/access';
import { BookingNotFound } from '../domain/bookings';
import { INITIAL_PRICES, priceBooking } from '../domain/pricing';
import type { BookingDetail, BookingReader } from '../ports/bookingReader';
import { getBooking } from './getBooking';

const admin = Admin.from({ username: 'anna', role: 'admin' });

function readerOf(booking?: BookingDetail): jest.Mocked<BookingReader> {
  return { findByDay: jest.fn(), findById: jest.fn().mockResolvedValue(booking), findIdByRequestId: jest.fn() };
}

const saved: BookingDetail = {
  id: 41,
  day: '2027-01-12',
  start: '10:00',
  contact: { name: 'Anna Prova', email: 'anna@example.com', phone: '+39 000 0000000' },
  guide: { id: 7, firstName: 'Maria', lastName: 'Rossi' },
  language: 'it',
  code: '7K3M-9QXT-2BFW',
  lines: priceBooking({ full: 3, reduced: 1 }, INITIAL_PRICES),
  total: 4600,
  paidOn: '2026-12-26',
};

describe('one booking, with its payment', () => {
  it('returns the booking with the items of the payment', async () => {
    const reader = readerOf(saved);

    const booking = await getBooking(admin, reader, 41);

    expect(reader.findById).toHaveBeenCalledWith(41);
    expect(booking).toEqual({
      id: 41,
      day: '2027-01-12',
      start: '10:00',
      participants: 4,
      contact: saved.contact,
      guide: saved.guide,
      language: 'it',
      code: '7K3M-9QXT-2BFW',
      payment: {
        status: 'paid',
        paidOn: '2026-12-26',
        tickets: [
          { tariff: 'full', people: 3, price: 700, amount: 2100 },
          { tariff: 'reduced', people: 1, price: 500, amount: 500 },
        ],
        guideFee: { people: 4, price: 500, amount: 2000 },
        total: 4600,
      },
    });
  });

  it('has no guide fee without a guide, and no date if it was not recorded', async () => {
    const reader = readerOf({ ...saved, guide: null, language: null, total: 2600, paidOn: null });

    const { payment } = await getBooking(admin, reader, 41);

    expect(payment).toMatchObject({ guideFee: null, total: 2600, paidOn: null });
  });

  it('refuses a number that no booking has', async () => {
    await expect(getBooking(admin, readerOf(), 999)).rejects.toThrow(BookingNotFound);
  });
});
