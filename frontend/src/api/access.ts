export type LoginResult = 'ok' | 'invalid' | 'blocked' | 'unavailable';

export type Session =
  | { status: 'authenticated'; username: string }
  | { status: 'anonymous' }
  | { status: 'unavailable' };

interface MeResponse {
  username?: unknown;
}

/** The two areas of the staff: each has its own API to say who is logged in. */
export type Area = 'admin' | 'operator';

/** After this time an API that does not answer counts as unavailable. */
const TIMEOUT_MS = 5000;

export async function login(username: string, password: string): Promise<LoginResult> {
  try {
    const response = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) {
      return 'ok';
    }
    if (response.status === 401) {
      return 'invalid';
    }
    return response.status === 429 ? 'blocked' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export async function fetchSession(area: Area = 'admin'): Promise<Session> {
  try {
    const response = await fetch(`/api/${area}/me`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    // 403: a session of someone with the other role.
    if (response.status === 401 || response.status === 403) {
      return { status: 'anonymous' };
    }
    if (!response.ok) {
      return { status: 'unavailable' };
    }
    const { username } = (await response.json()) as MeResponse;
    return typeof username === 'string' ? { status: 'authenticated', username } : { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

/** False when the server did not confirm: the session may still be open. */
export async function logout(): Promise<boolean> {
  try {
    const response = await fetch('/api/session', { method: 'DELETE', signal: AbortSignal.timeout(TIMEOUT_MS) });
    return response.ok;
  } catch {
    return false;
  }
}
