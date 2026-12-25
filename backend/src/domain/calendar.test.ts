import {
  type CalendarSettings,
  checkCalendar,
  INITIAL_CALENDAR,
  InvalidOpeningHours,
  InvalidPeriods,
  type Period,
  slotsOn,
} from './calendar';

const WINTER = ['10:00', '11:30', '15:00'];
const WINTER_HOLIDAY = ['10:00', '16:00'];
const SUMMER = ['10:00', '11:30', '16:00', '17:30'];

const slots = (day: string) => slotsOn(day, INITIAL_CALENDAR);

// Written out from docs/prd/flussi.md and from the design of the change.
describe('the initial calendar', () => {
  it('has the periods and the special closures of the museum', () => {
    expect(INITIAL_CALENDAR).toEqual({
      periods: [
        {
          name: 'Inverno',
          startsOn: '09-08',
          endsOn: '06-30',
          holidaysOnly: false,
          morning: { from: '09:30', to: '12:30' },
          afternoon: { from: '15:00', to: '18:00' },
          slotStarts: ['10:00', '11:30', '15:00'],
          closedWeekday: 1,
          closedWeekdayExceptMonth: null,
        },
        {
          name: "Festivi d'inverno",
          startsOn: '09-08',
          endsOn: '06-30',
          holidaysOnly: true,
          morning: { from: '10:00', to: '12:00' },
          afternoon: { from: '16:00', to: '18:00' },
          slotStarts: ['10:00', '16:00'],
          closedWeekday: 1,
          closedWeekdayExceptMonth: null,
        },
        {
          name: 'Estate',
          startsOn: '07-01',
          endsOn: '09-07',
          holidaysOnly: false,
          morning: { from: '09:30', to: '13:00' },
          afternoon: { from: '16:00', to: '20:00' },
          slotStarts: ['10:00', '11:30', '16:00', '17:30'],
          closedWeekday: 1,
          closedWeekdayExceptMonth: 8,
        },
      ],
      specialClosures: ['01-01', 'easter', '12-25'],
    });
  });
});

describe('slots of an opening day, with the initial calendar', () => {
  it('has the winter slots on Tuesday 12 January 2027', () => {
    expect(slots('2027-01-12')).toEqual(WINTER);
  });

  it('has the winter holiday slots on 6 January 2027', () => {
    expect(slots('2027-01-06')).toEqual(WINTER_HOLIDAY);
  });

  it('has the summer slots on Tuesday 6 July 2027', () => {
    expect(slots('2027-07-06')).toEqual(SUMMER);
  });

  it('keeps the summer slots on a summer holiday, 15 August 2027', () => {
    expect(slots('2027-08-15')).toEqual(SUMMER);
  });

  it.each([
    ['2027-06-30', WINTER],
    ['2027-07-01', SUMMER],
    ['2027-09-07', SUMMER],
    ['2027-09-08', WINTER],
  ])('includes both ends of a period: %s', (day, expected) => {
    expect(slots(day)).toEqual(expected);
  });

  // Winter goes from 8 September to 30 June of the following year.
  it.each(['2027-12-31', '2028-01-04', '2028-02-29'])('stays in winter across the new year: %s', (day) => {
    expect(slots(day)).toEqual(WINTER);
  });

  it('has the same slots on a Sunday as on a weekday', () => {
    expect(slots('2027-01-10')).toEqual(WINTER);
  });

  it('has no slots on Easter Monday, 29 March 2027', () => {
    expect(slots('2027-03-29')).toEqual([]);
  });

  it('gives the slots in time order, however they were written', () => {
    const periods = INITIAL_CALENDAR.periods.map((period) => ({
      ...period,
      slotStarts: [...period.slotStarts].reverse(),
    }));

    expect(slotsOn('2027-07-06', { ...INITIAL_CALENDAR, periods })).toEqual(SUMMER);
  });
});

const HOLIDAYS_PERIOD = "Festivi d'inverno";

function withPeriod(name: string, change: Partial<Period>): CalendarSettings {
  const periods = INITIAL_CALENDAR.periods.map((period) => (period.name === name ? { ...period, ...change } : period));
  return { ...INITIAL_CALENDAR, periods };
}

describe('closing days', () => {
  it.each(['2027-01-11', '2027-07-05'])('has no slots on the weekly closing Monday %s', (day) => {
    expect(slots(day)).toEqual([]);
  });

  it('opens on the Mondays of August', () => {
    expect(slots('2027-08-02')).toEqual(SUMMER);
  });

  it.each(['2027-01-01', '2027-12-25', '2027-03-28', '2028-04-16'])('has no slots on the special closure %s', (day) => {
    expect(slots(day)).toEqual([]);
  });

  it('closes a special closure written as a fixed date', () => {
    const settings = { ...INITIAL_CALENDAR, specialClosures: ['07-06'] };

    expect(slotsOn('2027-07-06', settings)).toEqual([]);
    expect(slotsOn('2028-07-06', settings)).toEqual([]);
  });

  it('opens on Easter Monday when the holiday period has no closing day', () => {
    const settings = withPeriod(HOLIDAYS_PERIOD, { closedWeekday: null });

    expect(slotsOn('2027-03-29', settings)).toEqual(WINTER_HOLIDAY);
  });

  it('closes on Easter Monday when the holiday period closes on Mondays', () => {
    const settings = withPeriod(HOLIDAYS_PERIOD, { closedWeekday: 1 });

    expect(slotsOn('2027-03-29', settings)).toEqual([]);
  });
});

describe('a day opened or closed by hand', () => {
  it('has no slots when it is closed', () => {
    expect(slotsOn('2027-07-06', INITIAL_CALENDAR, false)).toEqual([]);
  });

  it('has the summer slots on a Monday that is opened', () => {
    expect(slotsOn('2027-07-05', INITIAL_CALENDAR, true)).toEqual(SUMMER);
  });

  it('has the winter holiday slots when 25 December is opened', () => {
    expect(slotsOn('2027-12-25', INITIAL_CALENDAR, true)).toEqual(WINTER_HOLIDAY);
  });
});

const [winter, winterHolidays, summer] = INITIAL_CALENDAR.periods;

function withPeriods(...periods: Period[]): CalendarSettings {
  return { ...INITIAL_CALENDAR, periods };
}

describe('checkCalendar: every day has one normal period', () => {
  it('accepts the initial calendar', () => {
    expect(() => checkCalendar(INITIAL_CALENDAR)).not.toThrow();
  });

  it.each([
    ['a day without a period', withPeriod('Estate', { startsOn: '07-02' })],
    ['a day with two periods', withPeriod('Estate', { startsOn: '06-30' })],
    ['29 February without a period', withPeriods({ ...winter, endsOn: '02-28' }, { ...summer, startsOn: '03-01' })],
    [
      '29 February with two periods',
      withPeriods(winter, winterHolidays, summer, { ...summer, startsOn: '02-29', endsOn: '02-29' }),
    ],
    ['only holiday periods', withPeriods(winterHolidays)],
    ['no periods', withPeriods()],
    ['two holiday periods over the same days', withPeriods(winter, summer, winterHolidays, winterHolidays)],
  ])('rejects %s', (_case, settings) => {
    expect(() => checkCalendar(settings)).toThrow(InvalidPeriods);
  });

  it('accepts 29 February in a period of its own', () => {
    const settings = withPeriods(
      { ...winter, endsOn: '02-28' },
      { ...winter, startsOn: '02-29', endsOn: '02-29' },
      { ...winter, startsOn: '03-01', endsOn: '06-30' },
      summer,
    );

    expect(() => checkCalendar(settings)).not.toThrow();
  });

  it('accepts holiday periods that follow one another', () => {
    const settings = withPeriods(winter, summer, winterHolidays, {
      ...winterHolidays,
      startsOn: '07-01',
      endsOn: '09-07',
    });

    expect(() => checkCalendar(settings)).not.toThrow();
  });
});

describe('checkCalendar: opening hours and visit starts', () => {
  const winterWith = (change: Partial<Period>) => withPeriod('Inverno', change);

  it.each([
    ['ends after the morning closes', { slotStarts: ['11:31'] }],
    ['starts before the morning opens', { slotStarts: ['09:29'] }],
    ['is between morning and afternoon', { slotStarts: ['13:00'] }],
    ['ends after the afternoon closes', { slotStarts: ['17:01'] }],
  ])('rejects a visit that %s', (_case, change) => {
    expect(() => checkCalendar(winterWith(change))).toThrow(InvalidOpeningHours);
  });

  it('accepts visits that fill the opening hours exactly, one after the other', () => {
    const settings = winterWith({ slotStarts: ['09:30', '10:30', '11:30', '15:00', '17:00'] });

    expect(() => checkCalendar(settings)).not.toThrow();
  });

  it('accepts visits far enough apart, written out of order', () => {
    expect(() => checkCalendar(winterWith({ slotStarts: ['15:00', '10:00', '11:30'] }))).not.toThrow();
  });

  it.each([
    ['59 minutes apart', ['10:00', '10:59']],
    ['written twice', ['10:00', '10:00']],
    ['too close and not in order', ['11:00', '15:00', '10:30']],
  ])('rejects two visits %s', (_case, slotStarts) => {
    expect(() => checkCalendar(winterWith({ slotStarts }))).toThrow(InvalidOpeningHours);
  });

  it.each([
    ['a morning that ends before it starts', { morning: { from: '12:30', to: '09:30' } }],
    ['an afternoon that ends before it starts', { afternoon: { from: '18:00', to: '15:00' } }],
    ['an empty morning', { morning: { from: '09:30', to: '09:30' } }],
    ['an afternoon that starts before the morning ends', { afternoon: { from: '12:29', to: '18:00' } }],
  ])('rejects %s', (_case, change) => {
    // No visits, so that only the order of the times can be at fault.
    expect(() => checkCalendar(winterWith({ ...change, slotStarts: [] }))).toThrow(InvalidOpeningHours);
  });

  it('accepts an afternoon that starts when the morning ends', () => {
    expect(() => checkCalendar(winterWith({ afternoon: { from: '12:30', to: '18:00' } }))).not.toThrow();
  });
});
