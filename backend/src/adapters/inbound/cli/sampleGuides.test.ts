import { INITIAL_CALENDAR } from '../../../domain/calendar';
import { LANGUAGES } from '../../../domain/guides';
import { parseGuideDetails } from '../http/guideInput';
import { missingFrom, SAMPLE_GUIDES } from './sampleGuides';

describe('the sample guides', () => {
  it.each(SAMPLE_GUIDES.map((guide) => [guide.lastName, guide] as const))(
    'has data for %s that the API would accept',
    (_name, { active, ...details }) => {
      expect(typeof active).toBe('boolean');
      expect(parseGuideDetails(details)).toEqual(details);
    },
  );

  it('has an active guide for each language', () => {
    const spoken = SAMPLE_GUIDES.filter(({ active }) => active).flatMap(({ languages }) => languages);

    expect(new Set(spoken)).toEqual(new Set(LANGUAGES));
  });

  it('has only starts of the museum timetable', () => {
    const starts = INITIAL_CALENDAR.periods.flatMap(({ slotStarts }) => slotStarts);
    const used = SAMPLE_GUIDES.flatMap(({ availability }) => availability.map(({ start }) => start));

    expect(starts).toEqual(expect.arrayContaining(used));
  });

  it.each(SAMPLE_GUIDES.map(({ lastName, email, phone }) => [lastName, email, phone] as const))(
    'has no contact of a real person for %s',
    (_name, email, phone) => {
      expect(email).toMatch(/^$|@example\.com$/);
      expect(phone).toMatch(/^$|^\+39 000 /);
    },
  );
});

describe('missingFrom', () => {
  it('gives all of them when there is no guide', () => {
    expect(missingFrom([])).toEqual(SAMPLE_GUIDES);
  });

  it('leaves out the ones that are already there, so that the command can run again', () => {
    const [first, ...others] = SAMPLE_GUIDES;

    expect(missingFrom([{ firstName: first.firstName, lastName: first.lastName }])).toEqual(others);
    expect(missingFrom(SAMPLE_GUIDES)).toEqual([]);
  });
});
