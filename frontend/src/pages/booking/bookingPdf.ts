import type { Booking } from '../../api/bookings';
import { type Language, translate } from '../../i18n/translate';
import { capitalize } from '../../month';
import { EMAIL, PHONES } from './museumContacts';
import { pdf, type PdfRect, type PdfText } from './pdf';
import { qrModules } from './qrModules';
import { visitDetails } from './visitDetails';
import { fullDay } from './visitText';

/** No total, rates or data of who books: the file is passed around, and they could tell of a disability. */
type PrintedBooking = Pick<Booking, 'day' | 'start' | 'language' | 'participants' | 'guideName' | 'code'>;

// Sizes in points.
const LEFT = 56;
const MODULE = 7;
const QR_TOP = 150;
const VALUE_LEFT = LEFT + 130;
const DETAILS_TOP = 420;
const LINE = 24;

/** What the visitor takes to the entrance. */
export function bookingPdf(language: Language, booking: PrintedBooking) {
  const { day, start, guideName, language: visitLanguage, participants, code } = booking;
  const details = visitDetails(language, { day, start, guideName, visitLanguage, people: participants });
  // With the year, unlike on the screen: the file is kept, and bookings run from one year into the next.
  details[0][1] = capitalize(fullDay(language, day));
  const { size, runs } = qrModules(code);
  // The margin of the QR code is moved to the left of the texts, so that its modules line up with them.
  const qrLeft = LEFT - 4 * MODULE;
  const rects = runs.map(
    ([x, y, length]): PdfRect => [qrLeft + x * MODULE, QR_TOP + y * MODULE, length * MODULE, MODULE],
  );
  const codeTop = QR_TOP + size * MODULE;
  const showTop = DETAILS_TOP + (details.length + 1) * LINE;
  const contactsTop = showTop + 2 * LINE;
  const contacts: [name: string, value: string][] = [
    ...PHONES.map(({ text }, index): [string, string] => [index ? '' : translate(language, 'contacts.phone'), text]),
    [translate(language, 'contacts.email'), EMAIL],
  ];
  /** Names and values, one pair on each line: an empty name is not written. */
  const rows = (pairs: [name: string, value: string][], top: number) =>
    pairs.flatMap(([name, value], index): PdfText[] => {
      const y = top + index * LINE;
      const written: PdfText = { x: VALUE_LEFT, y, size: 13, font: 'bold', text: value };
      return name ? [{ x: LEFT, y, size: 13, font: 'regular', text: name }, written] : [written];
    });

  const texts: PdfText[] = [
    { x: LEFT, y: 72, size: 20, font: 'bold', text: translate(language, 'museum.name') },
    { x: LEFT, y: 90, size: 12, font: 'regular', text: translate(language, 'museum.city') },
    { x: LEFT, y: 138, size: 18, font: 'bold', text: translate(language, 'confirmation.title') },
    { x: LEFT, y: codeTop, size: 20, font: 'code', text: code },
    ...rows(details, DETAILS_TOP),
    { x: LEFT, y: showTop, size: 13, font: 'regular', text: translate(language, 'confirmation.show') },
    { x: LEFT, y: contactsTop, size: 13, font: 'bold', text: translate(language, 'confirmation.changes') },
    ...rows(contacts, contactsTop + LINE),
  ];
  return { fileName: `museo-codex-${day}.pdf`, content: pdf(texts, rects) };
}
