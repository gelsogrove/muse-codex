import { Operator } from '../domain/access';
import { BookingCancelled } from '../domain/bookings';
import { AlreadyEntered, OtherDay } from '../domain/entrance';
import type { EntranceBooking, EntranceStore } from '../ports/entranceStore';
import { registerEntrance } from './registerEntrance';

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
  lines: [{ participants: 6 }],
  guide: null,
};

/** A store that reads these bookings, one after the other, and records the entrance or not. */
function setup(found: (EntranceBooking | undefined)[], recorded = true) {
  const store: jest.Mocked<EntranceStore> = {
    findByCode: jest.fn(),
    register: jest.fn().mockResolvedValue(recorded),
  };
  found.forEach((one) => store.findByCode.mockResolvedValueOnce(one));
  return { store, register: () => registerEntrance(operator, store, CODE, NOW) };
}

describe('registering an entrance', () => {
  it('records the moment of the entrance and tells the number of the booking', async () => {
    const { store, register } = setup([booking]);

    await expect(register()).resolves.toBe(41);

    expect(store.findByCode).toHaveBeenCalledWith(CODE);
    expect(store.register).toHaveBeenCalledWith(booking, NOW());
  });

  it.each([
    ['of another day', { ...booking, day: '2027-01-13' }, OtherDay],
    ['cancelled', { ...booking, cancelled: true }, BookingCancelled],
  ])('checks again and records nothing for a booking %s', async (_case, found, refusal) => {
    const { store, register } = setup([found]);

    await expect(register()).rejects.toThrow(refusal);

    expect(store.register).not.toHaveBeenCalled();
  });

  it.each([
    ['another entrance', { ...booking, enteredAt: NOW() }, AlreadyEntered],
    ['a cancellation', { ...booking, cancelled: true }, BookingCancelled],
    ['a change of day', { ...booking, day: '2027-01-13' }, OtherDay],
  ])('tells why when %s came first', async (_case, then, refusal) => {
    const { register } = setup([booking, then], false);

    await expect(register()).rejects.toThrow(refusal);
  });

  it('fails when nothing is recorded and nothing forbids it', async () => {
    const { register } = setup([booking, booking], false);

    await expect(register()).rejects.toThrow('Entrance not recorded');
  });
});
