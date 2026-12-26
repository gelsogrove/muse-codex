import type { BookingSummary } from '../domain/bookings';
import type { createEmailLimits } from '../domain/emailLimits';
import type { BookingStore } from '../ports/bookingStore';
import type { InTransaction } from '../ports/inTransaction';
import { type Mailer, MailNotSent } from '../ports/mailer';
import type { Language } from '../shared/translate';
import { confirmationEmail } from './confirmationEmail';
import { type BookingRequest, type BookingResult, createBooking } from './createBooking';

export interface Mail {
  mailer: Mailer;
  allow: ReturnType<typeof createEmailLimits>;
}

/** Never fails: the booking is made, with or without its email. It is not sent again. */
async function sendConfirmation(mailer: Mailer, language: Language, booking: BookingSummary, to: string) {
  try {
    await mailer.send(confirmationEmail(language, booking, to));
  } catch (error) {
    // Any other message could quote the address or the code.
    const reason = error instanceof MailNotSent ? error.message : 'unexpected error';
    console.error('Confirmation email not sent:', reason);
  }
}

/**
 * A visitor books, and a booking made now is confirmed by email too.
 * The sending starts once the transaction has ended, and nobody waits for it.
 */
export async function bookAsVisitor(
  inTransaction: InTransaction,
  madeBookings: BookingStore,
  request: BookingRequest,
  pageLanguage: Language,
  /** Undefined without a mail service. */
  mail: Mail | undefined,
  clock: () => Date = () => new Date(),
): Promise<BookingResult> {
  const result = await createBooking(inTransaction, madeBookings, request, clock);
  if (result.created && mail) {
    const { email } = request.contact;
    // Counted before sending, so that requests arriving together cannot pass the limits.
    if (mail.allow(email, clock().getTime())) {
      void sendConfirmation(mail.mailer, pageLanguage, result.booking, email);
    } else {
      console.error('Confirmation email not sent: refused by the limits');
    }
  }
  return result;
}
