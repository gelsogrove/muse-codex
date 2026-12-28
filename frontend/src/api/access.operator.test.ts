import { fetchSession } from './access';

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

describe('fetchSession of the operator area', () => {
  it('asks the operator API who is logged in', async () => {
    respondWith(200, { username: 'luisa' });

    await expect(fetchSession('operator')).resolves.toEqual({ status: 'authenticated', username: 'luisa' });
    expect(global.fetch).toHaveBeenCalledWith('/api/operator/me', { signal: expect.any(AbortSignal) });
  });

  it.each([401, 403])('returns anonymous on status %i', async (status) => {
    respondWith(status);

    await expect(fetchSession('operator')).resolves.toEqual({ status: 'anonymous' });
  });
});
