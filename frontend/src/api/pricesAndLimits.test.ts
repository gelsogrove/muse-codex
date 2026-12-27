import { fetchPricesAndLimits, savePricesAndLimits, type PricesAndLimits } from './pricesAndLimits';

const configuration: PricesAndLimits = {
  prices: { full: 700, reduced: 500, youth: 400, school: 300, guideFee: 500 },
  groupLimits: { min: 4, max: 16 },
  maxSimultaneousVisits: null,
  slotCapacity: 50,
};

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

function fail() {
  global.fetch = jest.fn().mockRejectedValue(new Error('network error'));
}

describe('fetchPricesAndLimits', () => {
  it('reads prices and limits', async () => {
    respondWith(200, configuration);

    await expect(fetchPricesAndLimits()).resolves.toEqual({ status: 'ok', data: configuration });
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/prices-and-limits', { signal: expect.any(AbortSignal) });
  });

  it.each([
    [200, 'unavailable'],
    [401, 'expired'],
    [403, 'expired'],
    [500, 'unavailable'],
  ])('reads status %i without a configuration as %s', async (status, expected) => {
    respondWith(status);

    await expect(fetchPricesAndLimits()).resolves.toEqual({ status: expected });
  });

  it('is unavailable when the API cannot be reached', async () => {
    fail();

    await expect(fetchPricesAndLimits()).resolves.toEqual({ status: 'unavailable' });
  });
});

describe('savePricesAndLimits', () => {
  it('replaces the whole configuration', async () => {
    respondWith(204);

    await expect(savePricesAndLimits(configuration)).resolves.toBe('ok');
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/prices-and-limits', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(configuration),
      signal: expect.any(AbortSignal),
    });
  });

  it.each([
    [400, 'INVALID_GROUP_LIMITS', 'invalid-group-limits'],
    [400, 'INVALID_REQUEST', 'invalid-request'],
    [500, 'INTERNAL_ERROR', 'unavailable'],
    [401, 'UNAUTHENTICATED', 'expired'],
    [403, 'FORBIDDEN', 'expired'],
  ])('reads status %i with code %s as %s', async (status, code, expected) => {
    respondWith(status, { code });

    await expect(savePricesAndLimits(configuration)).resolves.toBe(expected);
  });

  it('is unavailable when the API cannot be reached', async () => {
    fail();

    await expect(savePricesAndLimits(configuration)).resolves.toBe('unavailable');
  });
});

describe('the capacity of a slot', () => {
  it('is unavailable when the configuration read has none', async () => {
    respondWith(200, { ...configuration, slotCapacity: undefined });

    await expect(fetchPricesAndLimits()).resolves.toEqual({ status: 'unavailable' });
  });
});
