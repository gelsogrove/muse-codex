import { checkGroupSize, INITIAL_GROUP_LIMITS } from './groupLimits';

const limits = { min: 4, max: 16 };

describe('group size limits', () => {
  it('start from 1 to 16 people, until the administrator changes them', () => {
    expect(INITIAL_GROUP_LIMITS).toEqual({ min: 1, max: 16 });
  });

  it.each([1, 3, 16])('accepts a group of %i people with the initial limits', (full) => {
    expect(checkGroupSize({ full }, INITIAL_GROUP_LIMITS)).toBeNull();
  });

  it('rejects a group of 17 people with the initial limits', () => {
    expect(checkGroupSize({ full: 17 }, INITIAL_GROUP_LIMITS)).toBe('GROUP_SIZE_OUT_OF_LIMITS');
  });

  it.each([4, 16])('accepts a group of %i people with a minimum of 4 and a maximum of 16', (full) => {
    expect(checkGroupSize({ full }, limits)).toBeNull();
  });

  it.each([3, 17])('rejects a group of %i people with a minimum of 4 and a maximum of 16', (full) => {
    expect(checkGroupSize({ full }, limits)).toBe('GROUP_SIZE_OUT_OF_LIMITS');
  });

  it('rejects a number of people that is not a number', () => {
    expect(checkGroupSize({ full: Number.NaN }, limits)).toBe('GROUP_SIZE_OUT_OF_LIMITS');
  });

  it('applies the limits it receives', () => {
    expect(checkGroupSize({ full: 4 }, { min: 5, max: 10 })).toBe('GROUP_SIZE_OUT_OF_LIMITS');
  });

  it('counts the people of the free tariffs', () => {
    const group = { full: 2, childUnder7: 1, disability: 1 };

    expect(checkGroupSize(group, limits)).toBeNull();
  });

  it.each([3, 17])('accepts a group of %i people confirmed by the administrator', (full) => {
    expect(checkGroupSize({ full }, limits, true)).toBeNull();
  });
});
