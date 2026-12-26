import { randomBytes } from 'node:crypto';

// No I, L and O, read as 1 and 0, and no U, so that no rude word comes out. 32 symbols: 5 bits each.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LENGTH = 12;

/** The one format of a code, everywhere: it can also be typed by hand. */
export const BOOKING_CODE_PATTERN = /^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){2}$/;

/** As good as a ticket: random, so that one code tells nothing about another, and never to be logged. */
export function newBookingCode(random: (size: number) => Buffer = randomBytes): string {
  // 256 is a multiple of 32: the remainder favours no symbol.
  const symbols = Array.from(random(LENGTH), (byte) => ALPHABET[byte % ALPHABET.length]).join('');
  return `${symbols.slice(0, 4)}-${symbols.slice(4, 8)}-${symbols.slice(8)}`;
}
