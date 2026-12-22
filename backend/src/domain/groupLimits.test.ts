import { checkGroupSize, INITIAL_GROUP_LIMITS } from './groupLimits';

describe('group size limits', () => {
  it.each([4, 16])('accepts a group of %i people with the initial limits', (full) => {
    expect(checkGroupSize({ full }, INITIAL_GROUP_LIMITS)).toBeNull();
  });

  it.each([3, 17])('rejects a group of %i people with the initial limits', (full) => {
    expect(checkGroupSize({ full }, INITIAL_GROUP_LIMITS)).toBe('GROUP_SIZE_OUT_OF_LIMITS');
  });

  it('rejects a number of people that is not a number', () => {
    expect(checkGroupSize({ full: Number.NaN }, INITIAL_GROUP_LIMITS)).toBe('GROUP_SIZE_OUT_OF_LIMITS');
  });

  it('applies the limits it receives', () => {
    expect(checkGroupSize({ full: 4 }, { min: 5, max: 10 })).toBe('GROUP_SIZE_OUT_OF_LIMITS');
  });

  it('counts the people of the free tariffs', () => {
    const group = { full: 2, childUnder7: 1, disability: 1 };

    expect(checkGroupSize(group, INITIAL_GROUP_LIMITS)).toBeNull();
  });

  it.each([3, 17])('accepts a group of %i people confirmed by the administrator', (full) => {
    expect(checkGroupSize({ full }, INITIAL_GROUP_LIMITS, true)).toBeNull();
  });
});
