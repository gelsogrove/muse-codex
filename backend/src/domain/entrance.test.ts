import { BookingCancelled, BookingNotFound } from './bookings';
import { AlreadyEntered, checkAdmission, OtherDay, OtherTime } from './entrance';

/** A visit of Tuesday 12 January 2027 at 10:00. */
const booking = { day: '2027-01-12', start: '10:00', cancelled: false, enteredAt: null };
const at = (time: string, day = '2027-01-12') => ({ day, time });
/** 11:28 in Rossano. */
const enteredAt = new Date('2027-01-12T10:28:00Z');

function refusalOf(run: () => void): Error & { details?: object } {
  try {
    run();
  } catch (error) {
    return error as Error;
  }
  throw new Error('Not refused');
}

describe('admission at the entrance', () => {
  it.each(['09:30', '10:00', '10:59'])('lets the group of 10:00 in at %s', (time) => {
    expect(() => checkAdmission(booking, at(time))).not.toThrow();
  });

  it.each(['00:00', '09:29', '11:00', '23:59'])('refuses the group of 10:00 at %s: another time', (time) => {
    const refusal = refusalOf(() => checkAdmission(booking, at(time)));

    expect(refusal).toBeInstanceOf(OtherTime);
    expect(refusal.details).toEqual({ day: '2027-01-12', start: '10:00' });
  });

  it('refuses at 10:00 a visit of 15:00 of the same day', () => {
    expect(() => checkAdmission({ ...booking, start: '15:00' }, at('10:00'))).toThrow(OtherTime);
  });

  it.each(['2027-01-11', '2027-01-13'])('refuses the booking on %s: another day', (day) => {
    const refusal = refusalOf(() => checkAdmission(booking, at('10:00', day)));

    expect(refusal).toBeInstanceOf(OtherDay);
    expect(refusal.details).toEqual({ day: '2027-01-12', start: '10:00' });
  });

  it('refuses a group already in, telling when in the time of the museum', () => {
    const refusal = refusalOf(() => checkAdmission({ ...booking, enteredAt }, at('10:30', '2027-01-13')));

    expect(refusal).toBeInstanceOf(AlreadyEntered);
    expect(refusal.details).toEqual({ enteredOn: '2027-01-12', enteredAt: '11:28' });
  });

  it('refuses a cancelled booking before anything else', () => {
    const cancelled = { ...booking, cancelled: true, enteredAt };

    expect(() => checkAdmission(cancelled, at('15:00', '2027-01-13'))).toThrow(BookingCancelled);
  });

  it('refuses a booking that does not exist', () => {
    expect(() => checkAdmission(undefined, at('10:00'))).toThrow(BookingNotFound);
  });
});
