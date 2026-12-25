import { Admin } from '../domain/access';
import { InvalidGroupLimits } from '../domain/groupLimits';
import { INITIAL_PRICES_AND_LIMITS } from '../domain/pricesAndLimits';
import type { PricesAndLimitsStore } from '../ports/pricesAndLimitsStore';
import { getPricesAndLimits } from './getPricesAndLimits';
import { savePricesAndLimits } from './savePricesAndLimits';

const admin = Admin.from({ username: 'anna', role: 'admin' });

function fakeStore(): jest.Mocked<PricesAndLimitsStore> {
  return { get: jest.fn().mockResolvedValue(INITIAL_PRICES_AND_LIMITS), save: jest.fn() };
}

describe('getPricesAndLimits', () => {
  it('returns what the store has', async () => {
    await expect(getPricesAndLimits(admin, fakeStore())).resolves.toBe(INITIAL_PRICES_AND_LIMITS);
  });
});

describe('savePricesAndLimits', () => {
  it('saves a valid configuration', async () => {
    const store = fakeStore();
    const configuration = { ...INITIAL_PRICES_AND_LIMITS, maxSimultaneousVisits: 2 };

    await savePricesAndLimits(admin, store, configuration);

    expect(store.save).toHaveBeenCalledWith(configuration);
  });

  it('saves nothing when the minimum is higher than the maximum', async () => {
    const store = fakeStore();
    const configuration = { ...INITIAL_PRICES_AND_LIMITS, groupLimits: { min: 10, max: 8 } };

    await expect(savePricesAndLimits(admin, store, configuration)).rejects.toThrow(InvalidGroupLimits);

    expect(store.save).not.toHaveBeenCalled();
  });
});
