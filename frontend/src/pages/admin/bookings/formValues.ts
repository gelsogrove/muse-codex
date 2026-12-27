// The values of the form of a new booking and their checks, with no interface.
import type { AdminBookingRequest, AnyTariff, BookingOptions, OptionGuide } from '../../../api/adminBookings';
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

/** The time, full too, and the guide no longer offered are cleared: the people and the contact stay. */
export function keepOffered(values: FormValues, slots: BookingOptions['slots']): FormValues {
  const slot = slots.find(({ start, seatsLeft }) => start === values.start && seatsLeft > 0);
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
