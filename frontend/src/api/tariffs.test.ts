import { fetchTariffs } from './tariffs';

const list = { tariffs: [{ tariff: 'full', ticketPrice: 700, guideFee: 500 }], groupLimits: { min: 4, max: 16 } };

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

describe('fetchTariffs', () => {
  it('reads the prices and the limits of a group', async () => {
    respondWith(200, list);

    await expect(fetchTariffs()).resolves.toEqual({ status: 'ok', data: list });
    expect(global.fetch).toHaveBeenCalledWith('/api/tariffs', { signal: expect.any(AbortSignal) });
  });

  it.each([400, 401, 500])('is unavailable on status %i', async (status) => {
    respondWith(status);

    await expect(fetchTariffs()).resolves.toEqual({ status: 'unavailable' });
  });

  it.each([null, {}, { tariffs: [], groupLimits: { min: 4, max: 16 } }, { tariffs: list.tariffs }])(
    'is unavailable when the answer is %j',
    async (body) => {
      respondWith(200, body);

      await expect(fetchTariffs()).resolves.toEqual({ status: 'unavailable' });
    },
  );
});
