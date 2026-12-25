import { fetchSlots } from './slots';

const days = [{ day: '2027-01-12', slots: ['10:00'] }];

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

describe('fetchSlots', () => {
  it('reads the days that can be booked in a language', async () => {
    respondWith(200, days);

    await expect(fetchSlots('de')).resolves.toEqual({ status: 'ok', data: days });
    expect(global.fetch).toHaveBeenCalledWith('/api/slots?language=de', { signal: expect.any(AbortSignal) });
  });

  it.each([400, 401, 403, 500])('is unavailable on status %i', async (status) => {
    respondWith(status);

    await expect(fetchSlots('it')).resolves.toEqual({ status: 'unavailable' });
  });

  it.each([{}, [], [{ day: '2027-01-12' }]])('is unavailable when the answer is %j', async (body) => {
    respondWith(200, body);

    await expect(fetchSlots('it')).resolves.toEqual({ status: 'unavailable' });
  });

  it('is unavailable when the API cannot be reached', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    await expect(fetchSlots('it')).resolves.toEqual({ status: 'unavailable' });
  });
});
