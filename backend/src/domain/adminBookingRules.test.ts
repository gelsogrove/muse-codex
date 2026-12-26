import { freeGuidesByLanguage } from './bookings';
import type { Guide } from './guides';
import { canBeBooked } from './museumTime';

describe('the days that can be booked', () => {
  it.each([
    ['today', '2027-01-12'],
    ['three months ahead', '2027-04-12'],
  ])('lets anyone book %s', (_case, day) => {
    expect(canBeBooked(day, '2027-01-12', false)).toBe(true);
    expect(canBeBooked(day, '2027-01-12', true)).toBe(true);
  });

  it.each(['2027-04-13', '2028-09-01'])('lets only the administrator book %s', (day) => {
    expect(canBeBooked(day, '2027-01-12', false)).toBe(false);
    expect(canBeBooked(day, '2027-01-12', true)).toBe(true);
  });

  it('lets nobody book a day gone by', () => {
    expect(canBeBooked('2027-01-11', '2027-01-12', false)).toBe(false);
    expect(canBeBooked('2027-01-11', '2027-01-12', true)).toBe(false);
  });
});

/** Free on Tuesdays at 10:00. */
const guide = (id: number, languages: Guide['languages']): Guide => ({
  id,
  active: true,
  firstName: `Guide ${id}`,
  lastName: 'Prova',
  phone: '',
  email: '',
  languages,
  availability: [{ weekday: 2, start: '10:00' }],
  absences: [],
});

describe('the free guides of a visit', () => {
  const slot = { day: '2027-01-12', start: '10:00' };

  it('lists a guide once per language, by language and then number', () => {
    const free = freeGuidesByLanguage(slot, [guide(9, ['de', 'it']), guide(3, ['de'])], [], null);

    expect(free.map(({ guide: { id }, language }) => [id, language])).toEqual([
      [9, 'it'],
      [3, 'de'],
      [9, 'de'],
    ]);
  });

  it('has none once the simultaneous visits are used up', () => {
    const booked = [{ ...slot, guideId: 3 }];

    expect(freeGuidesByLanguage(slot, [guide(9, ['it'])], booked, 1)).toEqual([]);
  });
});
