// The values of the form of a booking, new or being changed, and their checks, with no interface.
import type {
  AdminBookingRequest,
  AnyTariff,
  BookingDetail,
  BookingOptions,
  OptionGuide,
} from '../../../api/adminBookings';
import type { Contact } from '../../../api/bookings';
import { invalidContactFields, priceSummary, visitChoice } from '../../booking/booking';

export interface FormValues {
  day: string;
  /** Empty until a time is chosen. */
  start: string;
  /** Guide and language as given by `guideKey`, empty without a guide. */
  guide: string;
  participants: Partial<Record<AnyTariff, number>>;
  contact: Contact;
}

export type FormField = 'start' | keyof Contact | 'people';

export function emptyForm(day: string): FormValues {
  return { day, start: '', guide: '', participants: {}, contact: { name: '', email: '', phone: '' } };
}

export function startingDay(listDay: string, today: string): string {
  return listDay < today ? today : listDay;
}

export function guideKey({ id, language }: Pick<OptionGuide, 'id' | 'language'>): string {
  return `${id}:${language}`;
}

/** The booking being changed, as it is saved. */
export interface Current {
  values: FormValues;
  guide: OptionGuide | null;
}

export function currentOf({ day, start, guide, language, payment, contact }: BookingDetail): Current {
  const guided = guide && language ? { ...guide, language } : null;
  const participants = Object.fromEntries(payment.tickets.map(({ tariff, people }) => [tariff, people]));
  return {
    values: { day, start, guide: guided ? guideKey(guided) : '', participants, contact },
    guide: guided,
  };
}

/** A time to choose from. The one of the booking being changed can be chosen even if full or not offered. */
export type OfferedSlot = Omit<BookingOptions['slots'][number], 'seatsLeft'> & { seatsLeft?: number; own?: true };

function samePeople(one: FormValues['participants'], other: FormValues['participants']): boolean {
  const tariffs = Object.keys({ ...one, ...other }) as AnyTariff[];
  return tariffs.every((tariff) => (one[tariff] ?? 0) === (other[tariff] ?? 0));
}

/**
 * The times and guides of the day, with those of the booking being changed: who corrects only the contact
 * must be able to save it as it is. The guide no longer free stays only while time and people do not change.
 */
export function offeredSlots(slots: OfferedSlot[], values: FormValues, current: Current | undefined): OfferedSlot[] {
  if (!current || values.day !== current.values.day) {
    return slots;
  }
  const { start, participants } = current.values;
  const found = slots.find((slot) => slot.start === start);
  let guides = found?.guides ?? [];
  const guide = values.start === start && samePeople(values.participants, participants) ? current.guide : null;
  if (guide && !guides.some((offered) => guideKey(offered) === guideKey(guide))) {
    guides = [...guides, guide];
  }
  const own: OfferedSlot = { ...found, start, guides, own: true };
  return [...slots.filter((slot) => slot !== found), own].sort((one, other) => one.start.localeCompare(other.start));
}

/** The time, full too, and the guide no longer offered are cleared: the people and the contact stay. */
export function keepOffered(values: FormValues, slots: OfferedSlot[]): FormValues {
  const slot = slots.find(({ start, seatsLeft, own }) => start === values.start && (own || seatsLeft !== 0));
  const guide = slot?.guides.some((offered) => guideKey(offered) === values.guide) ? values.guide : '';
  return { ...values, start: slot ? values.start : '', guide };
}

/** The choice taken away from the administrator: a time takes its guide with it. */
export function lostChoice(before: FormValues, after: FormValues): 'start' | 'guide' | null {
  if (before.start && !after.start) {
    return 'start';
  }
  return before.guide && !after.guide ? 'guide' : null;
}

/** The day alone, proposed by the screen, is nothing to lose. */
export function isWritten({ start, participants, contact }: FormValues): boolean {
  return start !== '' || Object.values(participants).some(Boolean) || Object.values(contact).some(Boolean);
}

/** For a booking being changed: what differs from what is saved. */
export function hasChanges(before: FormValues, after: FormValues): boolean {
  const { day, start, guide, participants, contact } = after;
  return (
    day !== before.day ||
    start !== before.start ||
    guide !== before.guide ||
    !samePeople(before.participants, participants) ||
    (['name', 'email', 'phone'] as const).some((field) => contact[field] !== before.contact[field])
  );
}

/** In the order of the form. */
export function formErrors({ start, participants, contact }: FormValues): FormField[] {
  const wrong = invalidContactFields(contact);
  const errors: [FormField, boolean][] = [
    ['start', !start],
    ['name', wrong.includes('name')],
    ['phone', wrong.includes('phone')],
    // The email can be missing when the administrator books.
    ['email', contact.email !== '' && wrong.includes('email')],
    ['people', !Object.values(participants).some(Boolean)],
  ];
  return errors.filter(([, isWrong]) => isWrong).map(([field]) => field);
}

export function toRequest(
  { day, start, guide, participants, contact }: FormValues,
  tariffs: BookingOptions['tariffs'],
): Omit<AdminBookingRequest, 'requestId' | 'confirmed'> {
  const [guideId, language] = guide.split(':');
  return {
    day,
    start,
    ...visitChoice(guide ? { id: Number(guideId), language: language as OptionGuide['language'] } : null, participants),
    contact,
    total: priceSummary(participants, tariffs, guide !== '').totalCents,
  };
}
