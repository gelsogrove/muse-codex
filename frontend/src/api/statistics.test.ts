import { fetchStatistics, type Statistics } from './statistics';

const statistics: Statistics = {
  visitors: 16,
  bookings: 2,
  revenue: 14200,
  months: [{ month: '2027-01', visitors: 16 }],
  languages: [{ language: 'it', visits: 1 }],
  tariffs: [{ tariff: 'free', people: 0 }],
  guides: [{ id: 7, firstName: 'Maria', lastName: 'Rossi', visits: 1 }],
};

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

describe('fetchStatistics', () => {
  it('reads the statistics of a period', async () => {
    respondWith(200, statistics);

    await expect(fetchStatistics('2027-01-01', '2027-01-31')).resolves.toEqual({ status: 'ok', data: statistics });
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/statistics?from=2027-01-01&to=2027-01-31', {
      signal: expect.any(AbortSignal),
    });
  });

  it.each([
    [200, 'unavailable'],
    [400, 'unavailable'],
    [401, 'expired'],
    [403, 'expired'],
    [500, 'unavailable'],
  ])('reads status %i without statistics as %s', async (status, expected) => {
    respondWith(status);

    await expect(fetchStatistics('2027-01-01', '2027-01-31')).resolves.toEqual({ status: expected });
  });

  it('is unavailable when the API cannot be reached', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    await expect(fetchStatistics('2027-01-01', '2027-01-31')).resolves.toEqual({ status: 'unavailable' });
  });
});
