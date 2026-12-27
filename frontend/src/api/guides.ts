import { failureOf, read, send, type Loaded } from './http';

export type Language = 'it' | 'en' | 'es' | 'fr' | 'de';

export interface AvailableStart {
  /** 0 is Sunday, 1 Monday. */
  weekday: number;
  /** 'HH:MM'. */
  start: string;
}

/** Whole days, 'YYYY-MM-DD', both included. */
export interface Absence {
  from: string;
  to: string;
}

export interface GuideDetails {
  firstName: string;
  lastName: string;
  /** Empty when missing, like the email. */
  phone: string;
  email: string;
  languages: Language[];
  availability: AvailableStart[];
  absences: Absence[];
}

export interface Guide extends GuideDetails {
  id: number;
  active: boolean;
}

/** 'rejected': nothing changed. 'unconfirmed': the change may have been made anyway. */
export type WriteResult = 'ok' | 'expired' | 'rejected' | 'unconfirmed';

/** The time of a visit: 'YYYY-MM-DD' and 'HH:MM'. */
export interface VisitSlot {
  day: string;
  start: string;
}

/** A booking that passes to another guide. */
export interface Reassignment extends VisitSlot {
  bookingId: number;
  contactName: string;
  guide: { id: number; firstName: string; lastName: string };
}

/** A move that the administrator has seen and confirmed. */
export interface SeenReassignment extends VisitSlot {
  bookingId: number;
  guideId: number;
}

/** Nothing changed: visits of the guide are booked. */
export type Refusal =
  | { status: 'no-other-guide'; slots: VisitSlot[] }
  | { status: 'to-confirm'; reassignments: Reassignment[] };

export type ChangeResult = WriteResult | Refusal;

const PATH = '/api/admin/guides';

export function fetchGuides(): Promise<Loaded<Guide[]>> {
  return read<Guide[]>(PATH, Array.isArray);
}

function refusalOf(answer: unknown): Refusal | undefined {
  const { code, slots, reassignments } = answer as { code?: string; slots?: unknown; reassignments?: unknown };
  if (code === 'NO_OTHER_GUIDE' && Array.isArray(slots)) {
    return { status: 'no-other-guide', slots: slots as VisitSlot[] };
  }
  if (code === 'REASSIGNMENTS_NOT_CONFIRMED' && Array.isArray(reassignments)) {
    return { status: 'to-confirm', reassignments: reassignments as Reassignment[] };
  }
  return undefined;
}

/** `detailed` reads the refusals that come with a list of what stands in the way. */
async function write<D = never>(
  method: 'POST' | 'PUT',
  path: string,
  body: unknown,
  detailed: (answer: unknown) => D | undefined = () => undefined,
): Promise<WriteResult | D> {
  try {
    const response = await send(method, path, body);
    if (response.ok) {
      return 'ok';
    }
    if (failureOf(response.status) === 'expired') {
      return 'expired';
    }
    if (response.status === 409) {
      // A 409 has saved nothing, also when its answer cannot be read.
      const refusal = detailed(await response.json().catch(() => ({})));
      if (refusal) {
        return refusal;
      }
    }
    return response.status < 500 ? 'rejected' : 'unconfirmed';
  } catch {
    return 'unconfirmed';
  }
}

export function createGuide(details: GuideDetails): Promise<WriteResult> {
  return write('POST', PATH, details);
}

/** `seen`: the moves confirmed by the administrator. */
export function updateGuide(id: number, details: GuideDetails, seen?: SeenReassignment[]): Promise<ChangeResult> {
  return write('PUT', `${PATH}/${id}`, { ...details, reassignments: seen }, refusalOf);
}

export function setGuideActive(id: number, active: boolean, seen?: SeenReassignment[]): Promise<ChangeResult> {
  return write('PUT', `${PATH}/${id}/active`, { active, reassignments: seen }, refusalOf);
}
