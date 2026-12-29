import { contactsErasedBefore } from './museumTime';

// The contacts of a visit are erased when its day comes before the one returned.
function erased(visit: string, now: string): boolean {
  return visit < contactsErasedBefore(new Date(now));
}

describe('when the contacts of a visit are erased, 12 months after it', () => {
  it.each([
    ['2027-03-10', '2028-03-09T12:00:00Z', false], // the day before the anniversary
    ['2027-03-10', '2028-03-10T12:00:00Z', false], // the anniversary
    ['2027-03-10', '2028-03-11T12:00:00Z', true], // the day after
    ['2027-02-28', '2028-02-28T12:00:00Z', false],
    ['2027-02-28', '2028-02-29T12:00:00Z', true],
    ['2027-03-01', '2028-02-29T12:00:00Z', false],
    ['2027-03-01', '2028-03-01T12:00:00Z', false],
    ['2027-03-01', '2028-03-02T12:00:00Z', true],
    ['2028-02-29', '2029-02-28T12:00:00Z', false],
    ['2028-02-29', '2029-03-01T12:00:00Z', true],
  ])('visit of %s, at %s: erased %s', (visit, now, expected) => {
    expect(erased(visit, now)).toBe(expected);
  });

  it.each([
    ['2027-03-10', '2028-03-10T22:59:59Z', false], // winter: 23:59 in Rossano
    ['2027-03-10', '2028-03-10T23:00:00Z', true], // midnight in Rossano
    ['2027-07-10', '2028-07-10T21:59:59Z', false], // summer time
    ['2027-07-10', '2028-07-10T22:00:00Z', true],
  ])('changes day at the midnight of the museum: visit of %s, at %s: erased %s', (visit, now, expected) => {
    expect(erased(visit, now)).toBe(expected);
  });
});
