import { checkGroupLimits, InvalidGroupLimits } from './groupLimits';
import { INITIAL_PRICES_AND_LIMITS } from './pricesAndLimits';

describe('initial prices and limits', () => {
  it('are those of the glossary, with no limit to the simultaneous visits', () => {
    expect(INITIAL_PRICES_AND_LIMITS).toEqual({
      prices: { full: 700, reduced: 500, youth: 400, school: 300, guideFee: 500 },
      groupLimits: { min: 1, max: 16 },
      maxSimultaneousVisits: null,
      slotCapacity: 50,
    });
  });
});

describe('checkGroupLimits', () => {
  it.each([
    [4, 16],
    [8, 8],
  ])('accepts a minimum of %i and a maximum of %i', (min, max) => {
    expect(() => checkGroupLimits({ min, max })).not.toThrow();
  });

  it('refuses a minimum higher than the maximum', () => {
    expect(() => checkGroupLimits({ min: 10, max: 8 })).toThrow(InvalidGroupLimits);
  });
});
