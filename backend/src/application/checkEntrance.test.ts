import { Operator } from '../domain/access';
import { BookingNotFound } from '../domain/bookings';
import { OtherTime } from '../domain/entrance';
import type { EntranceBooking, EntranceStore } from '../ports/entranceStore';
import { checkEntrance } from './checkEntrance';

/** Tuesday 12 January 2027, 10:00 in Rossano. */
const NOW = () => new Date('2027-01-12T09:00:00Z');
const operator = Operator.from({ username: 'oscar', role: 'operator' });
const CODE = '7K3M-9QXT-2BFW';

const booking: EntranceBooking = {
  id: 41,
  day: '2027-01-12',
  start: '10:00',
  cancelled: false,
  enteredAt: null,
  contactName: 'Anna Verdi',
  lines: [{ participants: 4 }, { participants: 2 }],
  guide: { firstName: 'Luca', lastName: 'Toscano' },
};

function setup(found?: EntranceBooking) {
  const store: jest.Mocked<EntranceStore> = {
    findByCode: jest.fn().mockResolvedValue(found),
    register: jest.fn(),
  };
  return { store, check: () => checkEntrance(operator, store, CODE, NOW) };
}

describe('checking an entrance', () => {
  it('tells who can get in, with the people counted and nothing else of the booking', async () => {
    const { store, check } = setup(booking);

    await expect(check()).resolves.toStrictEqual({
      start: '10:00',
      contactName: 'Anna Verdi',
      participants: 6,
      guide: { firstName: 'Luca', lastName: 'Toscano' },
    });
    expect(store.findByCode).toHaveBeenCalledWith(CODE);
    expect(store.register).not.toHaveBeenCalled();
  });

  it.each([
    ['that does not exist', undefined, BookingNotFound],
    ['of another time', { ...booking, start: '15:00' }, OtherTime],
  ])('refuses a booking %s', async (_case, found, refusal) => {
    const { check } = setup(found);

    await expect(check()).rejects.toThrow(refusal);
  });
});
