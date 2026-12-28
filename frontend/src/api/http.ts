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

/**
 * A save whose refusals are told apart by the code in the answer.
 * `detailed` reads the refusals that come with a list of what stands in the way.
 */
export async function save<T extends string, D = never>(
  path: string,
  body: unknown,
  errors: Readonly<Record<string, T>>,
  detailed: Readonly<Record<string, (answer: unknown) => D | undefined>> = {},
): Promise<'ok' | T | D | Failure> {
  try {
    const response = await send('PUT', path, body);
    if (response.ok) {
      return 'ok';
    }
    const failure = failureOf(response.status);
    if (failure === 'expired') {
      return failure;
    }
    const answer = (await response.json()) as { code?: string };
    const { code = '' } = answer;
    return detailed[code]?.(answer) ?? errors[code] ?? failure;
  } catch {
    return 'unavailable';
  }
}

/** `refusals` names the statuses that the caller tells apart from the failures. */
export async function read<T, R extends string = never>(
  path: string,
  isExpected: (body: T) => boolean,
  refusals: Readonly<Record<number, R>> = {},
): Promise<Loaded<T> | { status: R }> {
  try {
    const response = await fetch(path, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      return { status: refusals[response.status] ?? failureOf(response.status) };
    }
    const data = (await response.json()) as T;
    return isExpected(data) ? { status: 'ok', data } : { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}
