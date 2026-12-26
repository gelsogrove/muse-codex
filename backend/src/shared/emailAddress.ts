/** The one rule of an email address, for the server and for the form. */

const MAX_LENGTH = 254;

// A list of what is allowed, not of what is refused: an address has countless invisible or look-alike
// characters, each a new way of writing it, past the limits of the emails. Before the '@' only ASCII;
// after it Latin letters, accented too, digits, hyphens and single dots. Each character can match in
// one place only, so the match takes linear time.
const LABEL = '[A-Za-z0-9\\u00c0-\\u00d6\\u00d8-\\u00f6\\u00f8-\\u024f-]+';
const ADDRESS = new RegExp(`^[A-Za-z0-9.!#$%&'*+/=?^_\`{|}~-]+@${LABEL}(\\.${LABEL})*$`);

export function isEmail(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_LENGTH && ADDRESS.test(value);
}
