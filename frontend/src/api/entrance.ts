// The entrance desk of the operator. The code of a booking is as good as a ticket: it travels in the
// body of a request only, never in an address, and it is not logged or stored.
import type { GuideName } from './adminBookings';
import { failureOf, send, type Failure } from './http';

export interface Visit {
  start: string;
  contactName: string;
  participants: number;
  guide: GuideName | null;
}

/** Why a group cannot enter. Days are 'YYYY-MM-DD', times 'HH:MM'. */
export type Refusal =
  | { reason: 'unknown-code' | 'cancelled' }
  | { reason: 'already-entered'; day: string; time: string }
  | { reason: 'other-day' | 'other-time'; day: string; start: string };

interface Refused {
  status: 'refused';
  refusal: Refusal;
}

export type CheckResult = { status: 'ok'; visit: Visit } | Refused | { status: Failure };

/** 'unavailable': the entrance may have been registered anyway. */
export type RegisterResult = { status: 'ok' } | Refused | { status: Failure };

interface RefusalBody {
  code?: string;
  day?: string;
  start?: string;
  enteredOn?: string;
  enteredAt?: string;
}

function refusalOf({ code, day = '', start = '', enteredOn = '', enteredAt = '' }: RefusalBody): Refusal | undefined {
  switch (code) {
    case 'INVALID_REQUEST':
    case 'BOOKING_NOT_FOUND':
      return { reason: 'unknown-code' };
    case 'BOOKING_CANCELLED':
      return { reason: 'cancelled' };
    case 'ALREADY_ENTERED':
      return { reason: 'already-entered', day: enteredOn, time: enteredAt };
    case 'ENTRANCE_OTHER_DAY':
      return { reason: 'other-day', day, start };
    case 'ENTRANCE_OTHER_TIME':
      return { reason: 'other-time', day, start };
    default:
      return undefined;
  }
}

async function ask<T>(
  path: string,
  code: string,
  accept: (response: Response) => Promise<T>,
): Promise<T | Refused | { status: Failure }> {
  try {
    const response = await send('POST', path, { code });
    if (response.ok) {
      return await accept(response);
    }
    // Too long to be a code of the museum: the content of another QR code.
    if (response.status === 413) {
      return { status: 'refused', refusal: { reason: 'unknown-code' } };
    }
    const failure = failureOf(response.status);
    if (failure === 'expired') {
      return { status: failure };
    }
    const refusal = refusalOf((await response.json()) as RefusalBody);
    return refusal ? { status: 'refused', refusal } : { status: failure };
  } catch {
    return { status: 'unavailable' };
  }
}

export function checkEntrance(code: string): Promise<CheckResult> {
  return ask('/api/operator/entrance-checks', code, async (response): Promise<CheckResult> => {
    const visit = (await response.json()) as Visit;
    return typeof visit?.contactName === 'string' ? { status: 'ok', visit } : { status: 'unavailable' };
  });
}

export function registerEntrance(code: string): Promise<RegisterResult> {
  return ask('/api/operator/entrances', code, async (): Promise<RegisterResult> => ({ status: 'ok' }));
}
