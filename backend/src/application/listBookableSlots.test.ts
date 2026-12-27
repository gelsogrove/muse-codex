import { INITIAL_CALENDAR } from '../domain/calendar';
import type { Guide } from '../domain/guides';
import { INITIAL_PRICES_AND_LIMITS } from '../domain/pricesAndLimits';
import type { BookingStore } from '../ports/bookingStore';
import type { CalendarDayChoice, CalendarStore } from '../ports/calendarStore';
import type { GuideStore } from '../ports/guideStore';
import type { PricesAndLimitsStore } from '../ports/pricesAndLimitsStore';
import { listBookableSlots } from './listBookableSlots';

/** Tuesday 12 January 2027, 09:00 in Rossano. */
const NOW = new Date('2027-01-12T08:00:00Z');

const EVERY_START = ['10:00', '11:30', '15:00', '16:00', '17:30'];

const guide: Guide = {
  id: 1,
  active: true,
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '',
  email: '',
  languages: ['it'],
  availability: [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) => EVERY_START.map((start) => ({ weekday, start }))),
  absences: [],
};

function stores(guides: Guide[] = [guide], choices: CalendarDayChoice[] = []) {
  const calendar: jest.Mocked<CalendarStore> = {
    getSettings: jest.fn().mockResolvedValue(INITIAL_CALENDAR),
    saveSettings: jest.fn(),
    findDays: jest.fn().mockResolvedValue(choices),
    saveDay: jest.fn(),
    deleteDay: jest.fn(),
  };
  const guideStore: jest.Mocked<GuideStore> = {
    findAll: jest.fn().mockResolvedValue(guides),
    create: jest.fn(),
    update: jest.fn(),
    setActive: jest.fn(),
  };
  const bookings: jest.Mocked<BookingStore> = {
    findByRequestId: jest.fn(),
    findConfirmed: jest.fn().mockResolvedValue([]),
    create: jest.fn(),
  };
  const pricesAndLimits: jest.Mocked<PricesAndLimitsStore> = {
    get: jest.fn().mockResolvedValue(INITIAL_PRICES_AND_LIMITS),
    save: jest.fn(),
  };
  return { calendar, guides: guideStore, bookings, pricesAndLimits };
}

async function slotsOf(day: string, data = stores(), now = NOW) {
  const days = await listBookableSlots(data, now);
  return days.find((entry) => entry.day === day)?.slots;
}

async function startsOf(day: string, data = stores(), now = NOW) {
  return (await slotsOf(day, data, now))?.map(({ start }) => start);
}

/** The numbers of the free guides, start by start. */
async function freeOn(day: string, data = stores()) {
  return Object.fromEntries((await slotsOf(day, data))!.map(({ start, guides }) => [start, guides.map(({ id }) => id)]));
}

const NOBODY = { '10:00': [], '11:30': [], '15:00': [] };

describe('listBookableSlots', () => {
  it('returns every day from today to three months later', async () => {
    const data = stores();

    const days = await listBookableSlots(data, NOW);

    expect(days[0].day).toBe('2027-01-12');
    expect(days.at(-1)?.day).toBe('2027-04-12');
    expect(days).toHaveLength(91);
    expect(data.calendar.findDays).toHaveBeenCalledWith('2027-01-12', '2027-04-12');
  });

  it('returns every start of an open day, with the guides who can lead it', async () => {
    await expect(freeOn('2027-01-13')).resolves.toEqual({ '10:00': [1], '11:30': [1], '15:00': [1] });
  });

  it('lists a guide only in the starts in which they are available, and keeps the others', async () => {
    const some = stores([{ ...guide, availability: [{ weekday: 3, start: '11:30' }] }]);

    await expect(freeOn('2027-01-13', some)).resolves.toEqual({ ...NOBODY, '11:30': [1] });
  });

  it('does not add a time of a guide that is not a start of the calendar', async () => {
    const noon = stores([{ ...guide, availability: [{ weekday: 3, start: '12:00' }] }]);

    await expect(freeOn('2027-01-13', noon)).resolves.toEqual(NOBODY);
  });

  it('puts together the availability of several guides, without repeating a time', async () => {
    const two = stores([
      { ...guide, availability: [{ weekday: 3, start: '15:00' }] },
      { ...guide, id: 2, availability: [{ weekday: 3, start: '10:00' }, { weekday: 3, start: '15:00' }] },
    ]);

    await expect(freeOn('2027-01-13', two)).resolves.toEqual({ '10:00': [2], '11:30': [], '15:00': [1, 2] });
  });

  it('keeps the starts of an open day when there is no guide at all', async () => {
    await expect(freeOn('2027-01-13', stores([]))).resolves.toEqual(NOBODY);
  });

  it('has no slots on a closing day', async () => {
    await expect(startsOf('2027-01-18')).resolves.toEqual([]);
  });

  it('follows the days closed and opened by hand', async () => {
    const chosen = stores(
      [guide],
      [
        { day: '2027-01-13', open: false },
        { day: '2027-01-18', open: true },
      ],
    );

    await expect(startsOf('2027-01-13', chosen)).resolves.toEqual([]);
    await expect(startsOf('2027-01-18', chosen)).resolves.toEqual(['10:00', '11:30', '15:00']);
  });

  it.each<[string, Partial<Guide>]>([
    ['deactivated', { active: false }],
    ['absent', { absences: [{ from: '2027-01-13', to: '2027-01-13' }] }],
  ])('has no free guide when the only one is %s', async (_case, change) => {
    await expect(freeOn('2027-01-13', stores([{ ...guide, ...change }]))).resolves.toEqual(NOBODY);
  });

  /** Guides of Wednesday 13 at 10:00 only. */
  const speaking = (id: number, firstName: string, languages: Guide['languages']): Guide => ({
    ...guide,
    id,
    firstName,
    languages,
    availability: [{ weekday: 3, start: '10:00' }],
  });
  const luisa = speaking(7, 'Luisa', ['en', 'it']);
  const paola = speaking(9, 'Paola', ['it']);

  it('lists a guide once per language, with the first name only, by language and then by number', async () => {
    const data = stores([paola, luisa]);

    const [first] = (await slotsOf('2027-01-13', data))!;

    expect(first).toStrictEqual({
      start: '10:00',
      guides: [
        { id: 7, name: 'Luisa', language: 'it' },
        { id: 9, name: 'Paola', language: 'it' },
        { id: 7, name: 'Luisa', language: 'en' },
      ],
    });
  });

  it('drops in every language the guide who has a group, and keeps the others', async () => {
    const data = stores([luisa, paola]);
    data.bookings.findConfirmed.mockResolvedValue([{ day: '2027-01-13', start: '10:00', guideId: 7, people: 4 }]);

    await expect(freeOn('2027-01-13', data)).resolves.toEqual({ ...NOBODY, '10:00': [9] });
  });

  it('keeps the start without guides once every one has a group', async () => {
    const data = stores([luisa, paola]);
    data.bookings.findConfirmed.mockResolvedValue([
      { day: '2027-01-13', start: '10:00', guideId: 7, people: 4 },
      { day: '2027-01-13', start: '10:00', guideId: 9, people: 4 },
    ]);

    await expect(freeOn('2027-01-13', data)).resolves.toEqual(NOBODY);
  });

  it.each([
    ['2027-01-12T08:59:59Z', ['10:00', '11:30', '15:00']], // 09:59
    ['2027-01-12T09:00:00Z', ['11:30', '15:00']], // 10:00: that visit has begun
    ['2027-01-12T14:00:00Z', []], // 15:00
  ])('leaves out, at %s, the visits of today already begun', async (instant, expected) => {
    await expect(startsOf('2027-01-12', stores(), new Date(instant))).resolves.toEqual(expected);
  });

  it('keeps the early times of the following days', async () => {
    await expect(startsOf('2027-01-13', stores(), new Date('2027-01-12T22:00:00Z'))).resolves.toContain('10:00');
  });

  it('reads the bookings of the whole window at once', async () => {
    const data = stores();

    await listBookableSlots(data, NOW);

    expect(data.bookings.findConfirmed.mock.calls).toEqual([['2027-01-12', '2027-04-12']]);
  });

  it('has no free guide in the start in which the only one has already a group', async () => {
    const data = stores();
    data.bookings.findConfirmed.mockResolvedValue([{ day: '2027-01-13', start: '11:30', guideId: 1, people: 4 }]);

    await expect(freeOn('2027-01-13', data)).resolves.toEqual({ '10:00': [1], '11:30': [], '15:00': [1] });
  });

  it('has no free guide in a start that has used up the simultaneous visits, although one is free', async () => {
    const data = stores([guide, { ...guide, id: 2 }]);
    data.bookings.findConfirmed.mockResolvedValue([{ day: '2027-01-13', start: '11:30', guideId: 1, people: 4 }]);
    data.pricesAndLimits.get.mockResolvedValue({ ...INITIAL_PRICES_AND_LIMITS, maxSimultaneousVisits: 1 });

    await expect(freeOn('2027-01-13', data)).resolves.toEqual({ '10:00': [1, 2], '11:30': [], '15:00': [1, 2] });
  });
});

describe('the seats of the bookable slots', () => {
  const at = { day: '2027-01-13', start: '10:00' };

  /** The slot of 10:00 with so many people booked, half with a guide. */
  const booked = (people: number) => {
    const data = stores();
    data.bookings.findConfirmed.mockResolvedValue([
      { ...at, guideId: 1, people: Math.ceil(people / 2) },
      { ...at, guideId: null, people: Math.floor(people / 2) },
    ]);
    return data;
  };

  it('leaves out a full slot, counting the visits with and without a guide', async () => {
    await expect(startsOf(at.day, booked(50))).resolves.toEqual(['11:30', '15:00']);
  });

  it('does not say the seats left while a group of the largest size fits', async () => {
    const [first] = (await slotsOf(at.day, booked(34)))!;

    expect(first).not.toHaveProperty('seatsLeft');
  });

  it('says the seats left once they are fewer than the largest group', async () => {
    const [first] = (await slotsOf(at.day, booked(35)))!;

    expect(first).toHaveProperty('seatsLeft', 15);
  });
});
