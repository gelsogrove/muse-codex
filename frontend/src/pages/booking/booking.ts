// The calculations and checks of a booking, with no interface.
import { isEmail } from '../../../../backend/src/shared/emailAddress';
import type { Contact } from '../../api/bookings';
import type { Language } from '../../api/guides';
import type { Tariff, TariffPrice } from '../../api/tariffs';

export type Participants = Partial<Record<Tariff, number>>;

export interface PriceSummary {
  people: number;
  /** Those who pay a ticket. */
  payingPeople: number;
  ticketsCents: number;
  /** Those who pay the guide. */
  guidedPeople: number;
  /** The guide fee of one person. */
  guideFee: number;
  guideCents: number;
  totalCents: number;
}

/** The guide fee of one person, the same for all who pay it. */
export function guideFeeOf(tariffs: Pick<TariffPrice, 'guideFee'>[]): number {
  return Math.max(0, ...tariffs.map(({ guideFee }) => guideFee));
}

/** Without a guide only the tickets are paid. */
export function priceSummary<T extends string>(
  participants: Partial<Record<NoInfer<T>, number>>,
  // Any tariff: the administration area books the one of the schools too.
  tariffs: (Omit<TariffPrice, 'tariff'> & { tariff: T })[],
  withGuide = true,
): PriceSummary {
  const summary = { people: 0, payingPeople: 0, ticketsCents: 0, guidedPeople: 0, guideFee: 0, guideCents: 0 };
  for (const { tariff, ticketPrice, guideFee: fee } of tariffs) {
    const guideFee = withGuide ? fee : 0;
    const count = participants[tariff] ?? 0;
    summary.people += count;
    summary.payingPeople += ticketPrice > 0 ? count : 0;
    summary.ticketsCents += count * ticketPrice;
    summary.guidedPeople += guideFee > 0 ? count : 0;
    summary.guideCents += count * guideFee;
  }
  summary.guideFee = withGuide ? guideFeeOf(tariffs) : 0;
  return { ...summary, totalCents: summary.ticketsCents + summary.guideCents };
}

/** What a request says of the guide and of the people: guide and language together or not at all. */
export function visitChoice<T extends string>(
  guide: { id: number; language: Language } | null,
  participants: Partial<Record<T, number>>,
) {
  return {
    ...(guide && { guideId: guide.id, language: guide.language }),
    // No tariff without people.
    participants: Object.fromEntries(
      Object.entries<number | undefined>(participants).filter(([, count]) => (count ?? 0) > 0),
    ) as Partial<Record<T, number>>,
  };
}

/** What is typed in a number field: digits only, at most three. */
export function parseCount(text: string): number {
  return Math.min(Number(text.replace(/\D/g, '')), 999);
}

export type ContactField = keyof Contact;

/** A name or a number copied from an address book can bring characters that nobody sees and the server refuses. */
export function withoutHidden(text: string): string {
  // With them the soft hyphen, the zero width space, the word joiner and the byte order mark.
  return text.replace(/[\p{Cc}\p{Surrogate}\p{Bidi_Control}\u00ad\u200b\u2060\ufeff]/gu, '');
}

// The same rules of the server, for texts without hidden characters.
const CHECKS: Record<ContactField, (value: string) => boolean> = {
  name: (name) => name.trim().length > 0 && name.length <= 100,
  email: isEmail,
  phone: (phone) => /^(?=.*\d)\+?[\d ]{6,20}$/.test(phone),
};

/** In the order of the form. */
export function invalidContactFields(contact: Contact): ContactField[] {
  return (['name', 'email', 'phone'] as const).filter((field) => !CHECKS[field](contact[field]));
}

type RandomSource = Pick<Crypto, 'getRandomValues'> & Partial<Pick<Crypto, 'randomUUID'>>;

export function newRequestId(source: RandomSource = crypto): string {
  if (source.randomUUID) {
    return source.randomUUID();
  }
  // randomUUID exists only in secure contexts, getRandomValues everywhere.
  const bytes = source.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export interface SentRequest {
  content: string;
  id: string;
  /** No certain answer: the booking may have been made. */
  pending: boolean;
  /** Something has changed since a request that may have made the booking. */
  changed: boolean;
}

/** A new id only for a different booking, and only when the last one certainly does not exist. */
export function nextRequest(last: SentRequest | null, booking: object, make = newRequestId): SentRequest {
  const content = JSON.stringify(booking);
  const differs = last?.content !== content;
  return {
    content,
    id: !last || (!last.pending && differs) ? make() : last.id,
    pending: true,
    changed: Boolean(last?.pending && (last.changed || differs)),
  };
}
