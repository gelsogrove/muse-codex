import { Admin } from '../domain/access';
import { BookingNotFound, VisitAlreadyStarted } from '../domain/bookings';
import type { BookingChanges, StoredBooking } from '../ports/bookingChanges';
import type { ChangeStores, InTransaction } from '../ports/inTransaction';
import { cancelBooking } from './cancelBooking';

/** Tuesday 12 January 2027, 10:00 in Rossano. */
const NOW = () => new Date('2027-01-12T09:00:00Z');
const admin = Admin.from({ username: 'anna', role: 'admin' });

const toCome: StoredBooking = { day: '2027-01-12', start: '11:30', cancelled: false };

/** A transaction with the changes only: cancelling reads and writes nothing else. */
function setup(booking?: StoredBooking) {
  const changes: jest.Mocked<BookingChanges> = {
    findById: jest.fn().mockResolvedValue(booking),
    cancel: jest.fn().mockResolvedValue(undefined),
  };
  const inTransaction: InTransaction<ChangeStores> = (work) => work({ changes } as unknown as ChangeStores);
  return { changes, cancel: (id = 41) => cancelBooking(admin, inTransaction, id, NOW) };
}

describe('cancelling a booking', () => {
  it.each([
    ['later today', toCome],
    ['another day, at an earlier time', { ...toCome, day: '2027-01-13', start: '09:00' }],
  ])('cancels a visit of %s', async (_case, booking) => {
    const { changes, cancel } = setup(booking);

    await expect(cancel()).resolves.toBe(true);

    expect(changes.findById).toHaveBeenCalledWith(41);
    expect(changes.cancel).toHaveBeenCalledWith(41);
  });

  it.each([
    ['of a day gone by', { ...toCome, day: '2027-01-11' }],
    ['begun earlier today', { ...toCome, start: '09:00' }],
    ['beginning in this very minute', { ...toCome, start: '10:00' }],
  ])('refuses a visit %s and changes nothing', async (_case, booking) => {
    const { changes, cancel } = setup(booking);

    await expect(cancel()).rejects.toThrow(VisitAlreadyStarted);

    expect(changes.cancel).not.toHaveBeenCalled();
  });

  it.each([
    ['to come', toCome],
    ['gone by', { ...toCome, day: '2027-01-11' }],
  ])('leaves a booking already cancelled as it is, with its visit %s', async (_case, booking) => {
    const { changes, cancel } = setup({ ...booking, cancelled: true });

    await expect(cancel()).resolves.toBe(false);

    expect(changes.cancel).not.toHaveBeenCalled();
  });

  it('refuses a number that no booking has', async () => {
    const { changes, cancel } = setup();

    await expect(cancel(999)).rejects.toThrow(BookingNotFound);

    expect(changes.cancel).not.toHaveBeenCalled();
  });
});
