import type { BookingSummary } from '../domain/bookings';
import type { createEmailLimits } from '../domain/emailLimits';
import { type Mailer, MailNotSent } from '../ports/mailer';
import type { Language } from '../shared/translate';
import { confirmationEmail } from './confirmationEmail';

export interface Mail {
  mailer: Mailer;
  /** The same for every booking, whoever makes it: the limits are on the address and on all the emails. */
  allow: ReturnType<typeof createEmailLimits>;
}

/** Never fails: the booking is made, with or without its email. It is not sent again. */
async function send(mailer: Mailer, language: Language, booking: BookingSummary, to: string) {
  try {
    await mailer.send(confirmationEmail(language, booking, to));
  } catch (error) {
    // Any other message could quote the address or the code.
    const reason = error instanceof MailNotSent ? error.message : 'unexpected error';
    console.error('Confirmation email not sent:', reason);
  }
}

/** Confirms a booking made now, once its transaction has ended. Nobody waits for the sending. */
export function confirmByEmail(
  /** Undefined without a mail service. */
  mail: Mail | undefined,
  language: Language,
  booking: BookingSummary,
  to: string,
  clock: () => Date,
): void {
  if (!mail) {
    return;
  }
  // Counted before sending, so that requests arriving together cannot pass the limits.
  if (mail.allow(to, clock().getTime())) {
    void send(mail.mailer, language, booking, to);
  } else {
    console.error('Confirmation email not sent: refused by the limits');
  }
}
