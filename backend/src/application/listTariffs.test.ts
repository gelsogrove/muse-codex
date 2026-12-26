import { INITIAL_PRICES_AND_LIMITS } from '../domain/pricesAndLimits';
import { listTariffs } from './listTariffs';

describe('listTariffs', () => {
  it('returns the tariffs of the visitors in order, without the school one, and the group limits, never the limit of simultaneous visits', async () => {
    const store = {
      get: jest.fn().mockResolvedValue({ ...INITIAL_PRICES_AND_LIMITS, maxSimultaneousVisits: 2 }),
      save: jest.fn(),
    };

    await expect(listTariffs(store)).resolves.toStrictEqual({
      tariffs: [
        { tariff: 'full', ticketPrice: 700, guideFee: 500 },
        { tariff: 'reduced', ticketPrice: 500, guideFee: 500 },
        { tariff: 'youth', ticketPrice: 400, guideFee: 500 },
        { tariff: 'childUnder7', ticketPrice: 0, guideFee: 0 },
        { tariff: 'disability', ticketPrice: 0, guideFee: 500 },
      ],
      groupLimits: { min: 1, max: 16 },
    });
  });
});
