import { fetchSession, login, logout } from './access';

function respondWith(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => body });
}

function fail() {
  global.fetch = jest.fn().mockRejectedValue(new Error('network error'));
}

describe('login', () => {
  it('sends the credentials as JSON in the body, never in the URL', async () => {
    respondWith(204);

    await expect(login('mario', 'fake-password')).resolves.toBe('ok');
    expect(global.fetch).toHaveBeenCalledWith('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'mario', password: 'fake-password' }),
      signal: expect.any(AbortSignal),
    });
  });

  it.each([
    [401, 'invalid'],
    [429, 'blocked'],
    [400, 'unavailable'],
    [500, 'unavailable'],
    [502, 'unavailable'],
  ])('reads status %i as %s', async (status, expected) => {
    respondWith(status);

    await expect(login('mario', 'fake-password')).resolves.toBe(expected);
  });

  it('returns unavailable when the API cannot be reached', async () => {
    fail();

    await expect(login('mario', 'fake-password')).resolves.toBe('unavailable');
  });
});

describe('fetchSession', () => {
  it('returns the administrator of the current session', async () => {
    respondWith(200, { username: 'mario' });

    await expect(fetchSession()).resolves.toEqual({ status: 'authenticated', username: 'mario' });
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/me', { signal: expect.any(AbortSignal) });
  });

  it.each([401, 403])('returns anonymous on status %i', async (status) => {
    respondWith(status);

    await expect(fetchSession()).resolves.toEqual({ status: 'anonymous' });
  });

  it.each([404, 500])('returns unavailable on status %i', async (status) => {
    respondWith(status);

    await expect(fetchSession()).resolves.toEqual({ status: 'unavailable' });
  });

  it('returns unavailable when the answer has no user name', async () => {
    respondWith(200, {});

    await expect(fetchSession()).resolves.toEqual({ status: 'unavailable' });
  });

  it('returns unavailable when the API cannot be reached', async () => {
    fail();

    await expect(fetchSession()).resolves.toEqual({ status: 'unavailable' });
  });
});

describe('time limit', () => {
  it.each([
    ['login', () => login('mario', 'fake-password')],
    ['fetchSession', () => fetchSession()],
    ['logout', () => logout()],
  ])('stops %s after 5 seconds', async (_name, call) => {
    const timeout = jest.spyOn(AbortSignal, 'timeout');
    respondWith(204);

    await call();

    expect(timeout).toHaveBeenCalledWith(5000);
    expect(global.fetch).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ signal: timeout.mock.results[0].value }));
    timeout.mockRestore();
  });
});

describe('logout', () => {
  it('deletes the session', async () => {
    respondWith(204);

    await expect(logout()).resolves.toBe(true);
    expect(global.fetch).toHaveBeenCalledWith('/api/session', { method: 'DELETE', signal: expect.any(AbortSignal) });
  });

  it('reports a failure on a server error', async () => {
    respondWith(500);

    await expect(logout()).resolves.toBe(false);
  });

  it('reports a failure when the API cannot be reached', async () => {
    fail();

    await expect(logout()).resolves.toBe(false);
  });
});
