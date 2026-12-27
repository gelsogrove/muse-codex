import { Admin } from '../domain/access';
import { type BookedVisit, DaysWithBookings } from '../domain/bookings';
import { type CalendarSettings, INITIAL_CALENDAR, InvalidOpeningHours } from '../domain/calendar';
import type { BookingStore } from '../ports/bookingStore';
import type { CalendarStore } from '../ports/calendarStore';
import type { ChangeStores, InTransaction } from '../ports/inTransaction';
import { changeCalendar } from './changeCalendar';
import { saveCalendarSettings } from './saveCalendarSettings';
import { setCalendarDay } from './setCalendarDay';

/** Tuesday 12 January 2027, 10:00 in Rossano. */
const NOW = () => new Date('2027-01-12T09:00:00Z');
const admin = Admin.from({ username: 'anna', role: 'admin' });

const visit = (day: string, start = '10:00', guideId: number | null = 7): BookedVisit => ({
  day,
  start,
  guideId,
  people: 3,
});

interface Data {
  /** The confirmed bookings, as the store gives them: the cancelled ones are not among them. */
  booked?: BookedVisit[];
  settings?: CalendarSettings;
  chosen?: [string, boolean][];
}

/** Stores in memory, reachable only inside the transaction: nothing is read or written outside it. */
function setup({ booked = [], settings: initial = INITIAL_CALENDAR, chosen = [] }: Data = {}) {
  let settings = initial;
  const days = new Map(chosen);
  const calendar: CalendarStore = {
    getSettings: async () => settings,
    saveSettings: async (saved) => void (settings = saved),
    findDays: async (from, to) =>
      [...days].filter(([day]) => day >= from && day <= to).map(([day, open]) => ({ day, open })),
    saveDay: async (day, open) => void days.set(day, open),
    deleteDay: async (day) => void days.delete(day),
  };
  const bookings = {
    findConfirmed: jest.fn(async (from: string, to: string) =>
      booked.filter(({ day }) => day >= from && day <= to),
    ),
  } as unknown as BookingStore;
  const getSettings = jest.spyOn(calendar, 'getSettings');
  const findDays = jest.spyOn(calendar, 'findDays');
  // What the change has thrown would undo it: the transaction reports whether it went through.
  const outcome = jest.fn();
  const inTransaction: InTransaction<ChangeStores> = async (work) => {
    const result = await work({ bookings, calendar } as unknown as ChangeStores);
    outcome('committed');
    return result;
  };
  const change = (apply: (store: CalendarStore) => Promise<void>) =>
    changeCalendar(admin, inTransaction, apply, NOW);
  return {
    bookings,
    days,
    outcome,
    getSettings,
    findDays,
    saveOnly: (apply: () => void) => change(async () => apply()),
    closeDay: (day: string) => change((store) => setCalendarDay(admin, store, day, false)),
    save: (saved: CalendarSettings) => change((store) => saveCalendarSettings(admin, store, saved)),
  };
}

const [winter, winterHolidays, summer] = INITIAL_CALENDAR.periods;
const withPeriods = (...periods: CalendarSettings['periods']) => ({ ...INITIAL_CALENDAR, periods });

async function daysRefused(change: Promise<void>): Promise<string[]> {
  const error = await change.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(DaysWithBookings);
  return (error as DaysWithBookings).details.days;
}

describe('changeCalendar', () => {
  it.each([
    ['with a guide', visit('2027-01-13')],
    ['without a guide', visit('2027-01-13', '10:00', null)],
    ['more than three months ahead', visit('2027-09-15')],
    ['later today', visit('2027-01-12', '11:30')],
  ])('refuses to close a day with a booking %s', async (_case, booking) => {
    const { closeDay, outcome } = setup({ booked: [booking] });

    await expect(daysRefused(closeDay(booking.day))).resolves.toEqual([booking.day]);

    expect(outcome).not.toHaveBeenCalled();
  });

  it.each([
    ['no booking, the cancelled ones being left out', [], '2027-01-13'],
    ['a booking of a day gone by', [visit('2027-01-08')], '2027-01-08'],
    ['only visits already begun', [visit('2027-01-12')], '2027-01-12'],
    ['bookings of another day only', [visit('2027-01-14')], '2027-01-13'],
  ])('closes a day with %s', async (_case, booked, day) => {
    const { closeDay, days, outcome } = setup({ booked });

    await closeDay(day);

    expect([...days]).toEqual([[day, false]]);
    expect(outcome).toHaveBeenCalledWith('committed');
  });

  it('asks for the bookings from today on, without an end', async () => {
    const { bookings, closeDay } = setup();

    await closeDay('2027-01-13');

    expect(bookings.findConfirmed).toHaveBeenCalledWith('2027-01-12', '9999-12-31');
  });

  it('makes the change without reading the calendar when no visit is booked', async () => {
    const { saveOnly, getSettings, findDays, outcome } = setup({ booked: [visit('2027-01-12')] });
    const applied = jest.fn();

    await saveOnly(applied);

    expect(applied).toHaveBeenCalled();
    expect(getSettings).not.toHaveBeenCalled();
    expect(findDays).not.toHaveBeenCalled();
    expect(outcome).toHaveBeenCalledWith('committed');
  });

  it('reads the days chosen by hand up to the last booked visit, before and after the change', async () => {
    const booked = [visit('2027-03-10'), visit('2027-09-15'), visit('2027-01-13')];
    const { saveOnly, findDays } = setup({ booked });

    await saveOnly(() => {});

    expect(findDays.mock.calls).toEqual([
      ['2027-01-12', '2027-09-15'],
      ['2027-01-12', '2027-09-15'],
    ]);
  });

  it.each([
    [
      'takes away a start',
      visit('2027-01-13', '11:30'),
      INITIAL_CALENDAR,
      withPeriods({ ...winter, slotStarts: ['10:00', '15:00'] }, winterHolidays, summer),
    ],
    [
      'closes a weekday',
      visit('2027-01-13'),
      INITIAL_CALENDAR,
      withPeriods({ ...winter, closedWeekday: 3 }, winterHolidays, summer),
    ],
    ['adds a special closure', visit('2027-01-13'), INITIAL_CALENDAR, { ...INITIAL_CALENDAR, specialClosures: ['01-13'] }],
    ['closes Easter', visit('2027-03-28'), { ...INITIAL_CALENDAR, specialClosures: [] }, INITIAL_CALENDAR],
    [
      'moves the dates of a period',
      visit('2027-06-16', '15:00'),
      INITIAL_CALENDAR,
      withPeriods({ ...winter, endsOn: '06-15' }, winterHolidays, { ...summer, startsOn: '06-16' }),
    ],
    [
      'takes away a start of the holidays',
      visit('2027-04-25', '16:00'),
      INITIAL_CALENDAR,
      withPeriods(winter, { ...winterHolidays, slotStarts: ['10:00'] }, summer),
    ],
  ])('refuses settings that %s of a booked visit', async (_case, booking, before, after) => {
    const { save, outcome } = setup({ booked: [booking], settings: before });

    await expect(daysRefused(save(after))).resolves.toEqual([booking.day]);

    expect(outcome).not.toHaveBeenCalled();
  });

  it('lists every day left out once, in order', async () => {
    const booked = [visit('2027-01-20'), visit('2027-01-13', '11:30'), visit('2027-01-13', '10:00', null)];
    const { save } = setup({ booked });

    const refused = daysRefused(save(withPeriods({ ...winter, closedWeekday: 3 }, winterHolidays, summer)));

    await expect(refused).resolves.toEqual(['2027-01-13', '2027-01-20']);
  });

  it('saves settings that keep the starts of the booked visits', async () => {
    const { save, outcome } = setup({ booked: [visit('2027-01-13')] });

    await save(withPeriods({ ...winter, slotStarts: ['10:00'] }, winterHolidays, summer));

    expect(outcome).toHaveBeenCalledWith('committed');
  });

  it('saves a closure of the date of a booked day that was opened by hand, which stays open', async () => {
    const { save, outcome } = setup({ booked: [visit('2027-01-11')], chosen: [['2027-01-11', true]] });

    await save({ ...INITIAL_CALENDAR, specialClosures: ['01-11'] });

    expect(outcome).toHaveBeenCalledWith('committed');
  });

  it('is not held back by a booking that the calendar already did not offer', async () => {
    const { closeDay, outcome } = setup({ booked: [visit('2027-01-18')] });

    await closeDay('2027-01-20');

    expect(outcome).toHaveBeenCalledWith('committed');
  });

  it('lets the errors of the change through', async () => {
    const { save, outcome } = setup();

    const saving = save(withPeriods({ ...winter, slotStarts: ['08:00'] }, winterHolidays, summer));

    await expect(saving).rejects.toThrow(InvalidOpeningHours);
    expect(outcome).not.toHaveBeenCalled();
  });
});
