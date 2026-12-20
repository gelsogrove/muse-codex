import { fetchHealth } from './health';

function respondWith(ok: boolean, body: unknown) {
  global.fetch = jest.fn().mockResolvedValue({ ok, json: async () => body });
}

describe('fetchHealth', () => {
  it('returns ok when the API reports ok', async () => {
    respondWith(true, { status: 'ok' });

    await expect(fetchHealth()).resolves.toBe('ok');
    // The signal stops the request when the API never answers.
    expect(global.fetch).toHaveBeenCalledWith('/api/health', { signal: expect.any(AbortSignal) });
  });

  it('returns unavailable when the API answers with an error status', async () => {
    respondWith(false, { status: 'unavailable' });

    await expect(fetchHealth()).resolves.toBe('unavailable');
  });

  it('returns unavailable when the API cannot be reached', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    await expect(fetchHealth()).resolves.toBe('unavailable');
  });
});
