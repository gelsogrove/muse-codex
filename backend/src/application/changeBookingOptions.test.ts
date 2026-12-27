import { Admin } from '../domain/access';
import { BookingNotFound } from '../domain/bookings';
import { INITIAL_CALENDAR } from '../domain/calendar';
import type { Guide } from '../domain/guides';
import { INITIAL_PRICES_AND_LIMITS } from '../domain/pricesAndLimits';
import { priceBooking } from '../domain/pricing';
import type { BookingDetail, BookingReader } from '../ports/bookingReader';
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
  phone: '',
  email: '',
  languages: ['it'],
  availability: [{ weekday: 2, start: '11:30' }],
  absences: [],
};

const slot = { day: '2027-01-12', start: '11:30' };

/** Saved at prices of its own, two full tickets with the guide. */
const saved: BookingDetail = {
  id: 41,
  ...slot,
  guide: { id: 7, firstName: 'Maria', lastName: 'Rossi' },
  language: 'it',
  lines: priceBooking({ full: 2 }, { full: 100, reduced: 90, youth: 80, school: 70, guideFee: 60 }),
  total: 320,
  contact: { name: 'Anna Prova', email: '', phone: '+39 000 0000000' },
  code: '7K3M-9QXT-2BFW',
  paidOn: null,
};

const stores = {
  calendar: { getSettings: async () => INITIAL_CALENDAR, findDays: async () => [] },
  guides: { findAll: async () => [guide] },
  bookings: {
    findConfirmed: async () => [
      { ...slot, guideId: 7, people: 2 },
      { ...slot, guideId: null, people: 10 },
    ],
  },
  pricesAndLimits: { get: async () => INITIAL_PRICES_AND_LIMITS },
} as unknown as Stores;

function optionsFor(booking: BookingDetail | undefined) {
  const reader = { findById: jest.fn().mockResolvedValue(booking) } as unknown as BookingReader;
  return getBookingOptions(admin, stores, slot.day, NOW, { reader, id: 41 });
}

describe('what the administrator can choose when changing a booking', () => {
  it('leaves the booking out of seats and guides, and gives its prices', async () => {
    const { slots, tariffs } = await optionsFor(saved);

    expect(slots[0]).toMatchObject({ start: '11:30', seatsLeft: 40, guides: [{ id: 7, language: 'it' }] });
    expect(tariffs[0]).toStrictEqual({ tariff: 'full', ticketPrice: 100, guideFee: 60 });
  });

  it('subtracts nothing for a cancelled booking, which takes no seat', async () => {
    const { slots } = await optionsFor({ ...saved, cancelled: true });

    expect(slots[0]).toMatchObject({ seatsLeft: 38, guides: [] });
  });

  // The contact of a visit gone by can still be corrected, with its total at the saved prices.
  it('gives the saved prices and no time for a day gone by', async () => {
    const reader = { findById: jest.fn().mockResolvedValue(saved) } as unknown as BookingReader;

    const { slots, tariffs } = await getBookingOptions(admin, stores, '2027-01-11', NOW, { reader, id: 41 });

    expect(slots).toEqual([]);
    expect(tariffs[0]).toStrictEqual({ tariff: 'full', ticketPrice: 100, guideFee: 60 });
  });

  it('refuses a number that no booking has', async () => {
    await expect(optionsFor(undefined)).rejects.toThrow(BookingNotFound);
  });
});
