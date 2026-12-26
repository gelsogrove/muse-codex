import type { BookingSummary } from '../domain/bookings';
import type { Email } from '../ports/mailer';
import { bookingPdf } from '../shared/bookingPdf';
import { EMAIL, PHONES } from '../shared/museumContacts';
import { type Language, translate } from '../shared/translate';
import { bookingDetails } from '../shared/visitDetails';

/**
 * Plain text, with nothing written by who books, and no total or rates: they could tell of a disability.
 */
export function confirmationEmail(language: Language, booking: BookingSummary, to: string): Email {
  // French puts a narrow space before a colon.
  const colon = language === 'fr' ? '\u202f:' : ':';
  const line = (name: string, value: string) => `${name}${colon} ${value}`;
  const museum = translate(language, 'museum.name');
  const title = translate(language, 'confirmation.title');
  const text = [
    `${museum}, ${translate(language, 'museum.city')}`,
    title,
    '',
    ...bookingDetails(language, booking).map(([name, value]) => line(name, value)),
    line(translate(language, 'email.code'), booking.code),
    '',
    translate(language, 'email.attachment'),
    '',
    translate(language, 'confirmation.changes'),
    line(translate(language, 'contacts.phone'), PHONES.map((phone) => phone.text).join(', ')),
    line(translate(language, 'contacts.email'), EMAIL),
    '',
    translate(language, 'email.notYou'),
  ].join('\n');
  return { to, subject: `${title} · ${museum}`, text, attachment: bookingPdf(language, booking) };
}
