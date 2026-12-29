import { contactsErasedBefore } from '../domain/museumTime';
import type { ContactEraser } from '../ports/contactEraser';

/** Run by the system, not by a user. Answers how many bookings lost their contacts. */
export function eraseOldContacts(eraser: ContactEraser, now: Date): Promise<number> {
  return eraser.eraseBefore(contactsErasedBefore(now));
}
