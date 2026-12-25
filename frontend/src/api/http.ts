// Calls shared by the APIs of the administration area.

/** 'expired': the session is over, or it is not an administrator's. */
export type Failure = 'expired' | 'unavailable';

export type Loaded<T> = { status: 'ok'; data: T } | { status: Failure };

/** After this time an API that does not answer counts as unavailable. */
const TIMEOUT_MS = 5000;

export function failureOf(status: number): Failure {
  return status === 401 || status === 403 ? 'expired' : 'unavailable';
}

export function send(method: 'POST' | 'PUT', path: string, body: unknown): Promise<Response> {
  return fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

export async function read<T>(path: string, isExpected: (body: T) => boolean): Promise<Loaded<T>> {
  try {
    const response = await fetch(path, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      return { status: failureOf(response.status) };
    }
    const data = (await response.json()) as T;
    return isExpected(data) ? { status: 'ok', data } : { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}
