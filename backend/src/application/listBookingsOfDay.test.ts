import { Admin } from '../domain/access';
import { INITIAL_PRICES, priceBooking } from '../domain/pricing';
import type { BookingReader, BookingRow } from '../ports/bookingReader';
import { listBookingsOfDay } from './listBookingsOfDay';

const admin = Admin.from({ username: 'anna', role: 'admin' });

function readerOf(rows: BookingRow[]): jest.Mocked<BookingReader> {
  return { findByDay: jest.fn().mockResolvedValue(rows), findById: jest.fn(), findIdByRequestId: jest.fn() };
}

const guided: BookingRow = {
  id: 41,
  start: '10:00',
  contactName: 'Anna Prova',
  language: 'it',
  guide: { firstName: 'Maria', lastName: 'Rossi' },
  lines: priceBooking({ full: 3, disability: 1 }, INITIAL_PRICES),
  total: 4100,
};

describe('list of the bookings of a day', () => {
  it('asks for the day and counts the people of each booking', async () => {
    const reader = readerOf([guided, { ...guided, id: 42, start: '11:30', guide: null, language: null }]);

    const bookings = await listBookingsOfDay(admin, reader, '2027-01-12');

    expect(reader.findByDay).toHaveBeenCalledWith('2027-01-12');
    expect(bookings).toEqual([
      {
        id: 41,
        start: '10:00',
        contactName: 'Anna Prova',
        participants: 4,
        guide: { firstName: 'Maria', lastName: 'Rossi' },
        language: 'it',
        total: 4100,
      },
      { id: 42, start: '11:30', contactName: 'Anna Prova', participants: 4, guide: null, language: null, total: 4100 },
    ]);
  });

  it('passes on no email, phone, tariff or code, even if the reader gives them', async () => {
    const row = { ...guided, code: '7K3M-9QXT-2BFW', contact: { email: 'anna@example.com', phone: '333 1234567' } };

    const [booking] = await listBookingsOfDay(admin, readerOf([row]), '2027-01-12');

    expect(Object.keys(booking).sort()).toEqual(
      ['contactName', 'guide', 'id', 'language', 'participants', 'start', 'total'].sort(),
    );
  });

  it('marks only the bookings of the groups already in', async () => {
    const rows = [{ ...guided, entered: true }, { ...guided, id: 42, entered: false }, { ...guided, id: 43 }];

    const [inside, notIn, unknown] = await listBookingsOfDay(admin, readerOf(rows), '2027-01-12');

    expect(inside.entered).toBe(true);
    expect(notIn).not.toHaveProperty('entered');
    expect(unknown).not.toHaveProperty('entered');
  });
});
