import { chooseGuide, countParticipants, freeGuides, startsStillToCome } from './bookings';
import { INITIAL_CALENDAR } from './calendar';
import type { Guide } from './guides';

/** Wednesday. */
const slot = { day: '2027-01-13', start: '10:00' };

const guide: Guide = {
  id: 1,
  active: true,
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '',
  email: '',
  languages: ['it'],
  availability: [{ weekday: 3, start: '10:00' }],
  absences: [],
};
const second: Guide = { ...guide, id: 2 };

const ids = (guides: Guide[]) => guides.map(({ id }) => id);

describe('freeGuides', () => {
  it('returns the guides who can lead the slot and have no group in it', () => {
    const free = freeGuides(slot, 'it', [guide, second], [{ ...slot, guideId: 1 }], null);

    expect(ids(free)).toEqual([2]);
  });

  it('leaves out a guide who cannot lead the visit', () => {
    const others: Guide[] = [
      { ...guide, active: false },
      { ...guide, languages: ['en'] },
      { ...guide, availability: [] },
      { ...guide, absences: [{ from: slot.day, to: slot.day }] },
    ];

    expect(freeGuides(slot, 'it', others, [], null)).toEqual([]);
  });

  it('ignores the bookings of other days and times', () => {
    const elsewhere = [
      { day: '2027-01-20', start: '10:00', guideId: 1 },
      { day: slot.day, start: '11:30', guideId: 1 },
    ];

    expect(ids(freeGuides(slot, 'it', [guide], elsewhere, 1))).toEqual([1]);
  });

  it.each([
    [1, []],
    [2, [2]],
    [null, [2]],
  ])('with a limit of %s simultaneous visits and one booked, the free guides are %j', (limit, expected) => {
    const booked = [{ ...slot, guideId: 1 }];

    expect(ids(freeGuides(slot, 'it', [guide, second], booked, limit))).toEqual(expected);
  });

  it('has nobody when the limit was lowered below the visits already booked', () => {
    const booked = [
      { ...slot, guideId: 3 },
      { ...slot, guideId: 4 },
    ];

    expect(freeGuides(slot, 'it', [guide, second], booked, 1)).toEqual([]);
  });
});

describe('chooseGuide', () => {
  it('takes the guide who speaks the fewest languages', () => {
    const polyglot: Guide = { ...guide, languages: ['it', 'en', 'de'] };

    expect(chooseGuide([polyglot, second])?.id).toBe(2);
  });

  it('takes the oldest guide among those who speak as many', () => {
    expect(chooseGuide([second, guide])?.id).toBe(1);
  });

  it('takes nobody when nobody is free', () => {
    expect(chooseGuide([])).toBeUndefined();
  });
});

describe('startsStillToCome', () => {
  const now = { day: '2027-01-13', time: '10:00' };

  it('leaves out the visits of today already begun, this minute included', () => {
    expect(startsStillToCome('2027-01-13', now, INITIAL_CALENDAR)).toEqual(['11:30', '15:00']);
  });

  it('keeps every visit of a following day', () => {
    expect(startsStillToCome('2027-01-14', now, INITIAL_CALENDAR)).toEqual(['10:00', '11:30', '15:00']);
  });

  it('has none on a closed day, and follows the choice made by hand', () => {
    expect(startsStillToCome('2027-01-18', now, INITIAL_CALENDAR)).toEqual([]);
    expect(startsStillToCome('2027-01-18', now, INITIAL_CALENDAR, true)).toEqual(['10:00', '11:30', '15:00']);
  });
});

describe('countParticipants', () => {
  it('adds the people of every tariff', () => {
    expect(countParticipants([{ participants: 3 }, { participants: 0 }, { participants: 1 }])).toBe(4);
  });
});
