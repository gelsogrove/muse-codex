import type { PricesAndLimits } from '../../../api/pricesAndLimits';
import { toConfiguration, toForm } from './priceForm';

const configuration: PricesAndLimits = {
  prices: { full: 750, reduced: 500, youth: 400, school: 300, guideFee: 0 },
  groupLimits: { min: 4, max: 16 },
  maxSimultaneousVisits: null,
};

describe('price form', () => {
  it('writes the values as the fields show them, with no limit as an empty field', () => {
    expect(toForm(configuration)).toEqual({
      full: '7,50',
      reduced: '5',
      youth: '4',
      school: '3',
      guideFee: '0',
      min: '4',
      max: '16',
      visits: '',
    });
  });

  it.each([null, 3])('reads back the configuration with a limit of %s visits', (maxSimultaneousVisits) => {
    const saved = { ...configuration, maxSimultaneousVisits };

    expect(toConfiguration(toForm(saved))).toEqual(saved);
  });

  it.each([
    ['full', 'x'],
    ['reduced', ''],
    ['youth', '101'],
    ['school', '-1'],
    ['guideFee', '1,234'],
    ['min', ''],
    ['max', '0'],
    ['visits', '0'],
  ])('gives nothing when %s is «%s»', (field, value) => {
    expect(toConfiguration({ ...toForm(configuration), [field]: value })).toBeUndefined();
  });
});
