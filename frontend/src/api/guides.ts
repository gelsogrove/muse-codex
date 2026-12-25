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

const PATH = '/api/admin/guides';

export function fetchGuides(): Promise<Loaded<Guide[]>> {
  return read<Guide[]>(PATH, Array.isArray);
}

async function write(method: 'POST' | 'PUT', path: string, body: unknown): Promise<WriteResult> {
  try {
    const response = await send(method, path, body);
    if (response.ok) {
      return 'ok';
    }
    if (failureOf(response.status) === 'expired') {
      return 'expired';
    }
    return response.status < 500 ? 'rejected' : 'unconfirmed';
  } catch {
    return 'unconfirmed';
  }
}

export function createGuide(details: GuideDetails): Promise<WriteResult> {
  return write('POST', PATH, details);
}

export function updateGuide(id: number, details: GuideDetails): Promise<WriteResult> {
  return write('PUT', `${PATH}/${id}`, details);
}

export function setGuideActive(id: number, active: boolean): Promise<WriteResult> {
  return write('PUT', `${PATH}/${id}/active`, { active });
}
