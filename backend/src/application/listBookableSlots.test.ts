import { INITIAL_CALENDAR } from '../domain/calendar';
import type { Guide } from '../domain/guides';
import type { CalendarDayChoice, CalendarStore } from '../ports/calendarStore';
import type { GuideStore } from '../ports/guideStore';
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
  return { calendar, guideStore };
}

async function slotsOf(day: string, { calendar, guideStore } = stores(), language: 'it' | 'es' = 'it', now = NOW) {
  const days = await listBookableSlots(calendar, guideStore, language, now);
  return days.find((entry) => entry.day === day)?.slots;
}

describe('listBookableSlots', () => {
  it('returns every day from today to three months later', async () => {
    const { calendar, guideStore } = stores();

    const days = await listBookableSlots(calendar, guideStore, 'it', NOW);

    expect(days[0].day).toBe('2027-01-12');
    expect(days.at(-1)?.day).toBe('2027-04-12');
    expect(days).toHaveLength(91);
    expect(calendar.findDays).toHaveBeenCalledWith('2027-01-12', '2027-04-12');
  });

  it('returns the starts of an open day that a guide can lead', async () => {
    await expect(slotsOf('2027-01-13')).resolves.toEqual(['10:00', '11:30', '15:00']);
  });

  it('keeps only the starts in which some guide is available', async () => {
    const some = stores([{ ...guide, availability: [{ weekday: 3, start: '11:30' }] }]);

    await expect(slotsOf('2027-01-13', some)).resolves.toEqual(['11:30']);
  });

  it('does not add a time of a guide that is not a start of the calendar', async () => {
    const noon = stores([{ ...guide, availability: [{ weekday: 3, start: '12:00' }] }]);

    await expect(slotsOf('2027-01-13', noon)).resolves.toEqual([]);
  });

  it('puts together the availability of several guides, without repeating a time', async () => {
    const two = stores([
      { ...guide, availability: [{ weekday: 3, start: '15:00' }] },
      { ...guide, id: 2, availability: [{ weekday: 3, start: '10:00' }, { weekday: 3, start: '15:00' }] },
    ]);

    await expect(slotsOf('2027-01-13', two)).resolves.toEqual(['10:00', '15:00']);
  });

  it('has no slots on a closing day', async () => {
    await expect(slotsOf('2027-01-18')).resolves.toEqual([]);
  });

  it('follows the days closed and opened by hand', async () => {
    const chosen = stores(
      [guide],
      [
        { day: '2027-01-13', open: false },
        { day: '2027-01-18', open: true },
      ],
    );

    await expect(slotsOf('2027-01-13', chosen)).resolves.toEqual([]);
    await expect(slotsOf('2027-01-18', chosen)).resolves.toEqual(['10:00', '11:30', '15:00']);
  });

  it.each<[string, Partial<Guide>]>([
    ['deactivated', { active: false }],
    ['speaking another language', { languages: ['en'] }],
    ['absent', { absences: [{ from: '2027-01-13', to: '2027-01-13' }] }],
  ])('has no slots when the only guide is %s', async (_case, change) => {
    await expect(slotsOf('2027-01-13', stores([{ ...guide, ...change }]))).resolves.toEqual([]);
  });

  it('has no slots in a language nobody speaks', async () => {
    await expect(slotsOf('2027-01-13', stores(), 'es')).resolves.toEqual([]);
  });

  it.each([
    ['2027-01-12T08:59:59Z', ['10:00', '11:30', '15:00']], // 09:59
    ['2027-01-12T09:00:00Z', ['11:30', '15:00']], // 10:00: that visit has begun
    ['2027-01-12T14:00:00Z', []], // 15:00
  ])('leaves out, at %s, the visits of today already begun', async (instant, expected) => {
    await expect(slotsOf('2027-01-12', stores(), 'it', new Date(instant))).resolves.toEqual(expected);
  });

  it('keeps the early times of the following days', async () => {
    await expect(slotsOf('2027-01-13', stores(), 'it', new Date('2027-01-12T22:00:00Z'))).resolves.toContain('10:00');
  });
});
