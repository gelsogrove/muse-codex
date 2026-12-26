import { domainToASCII } from 'node:url';

// The bookings are public and each one sends an email: these keep them from being used to flood.
const PER_ADDRESS = 5;
const IN_ALL = 200;
const PERIOD_MS = 24 * 60 * 60 * 1000;

/**
 * The ways of writing an address that reach the same mailbox: capitals, what follows a plus, the many
 * spellings of a domain and, for Gmail, the dots of the name.
 * Undefined when the domain is not valid: written in countless ways, it could not be counted.
 */
function mailboxOf(address: string): string | undefined {
  const [name, domain] = address.toLowerCase().replace(/\+[^@]*@/, '@').split('@');
  // Empty for what is not a domain.
  const host = domainToASCII(domain).replace(/\.$/, '');
  if (!host) {
    return undefined;
  }
  return host === 'gmail.com' || host === 'googlemail.com' ? `${name.replaceAll('.', '')}@gmail.com` : `${name}@${host}`;
}

/**
 * Kept in memory: a restart starts the counts again. The function returned tells whether an email can
 * be sent now to the address, and counts it if it can.
 */
export function createEmailLimits() {
  // Only the emails allowed are kept: never more than IN_ALL.
  let allowed: { mailbox: string; at: number }[] = [];

  return (address: string, now: number): boolean => {
    allowed = allowed.filter(({ at }) => now - at < PERIOD_MS);
    const mailbox = mailboxOf(address);
    if (!mailbox || allowed.length >= IN_ALL || allowed.filter((email) => email.mailbox === mailbox).length >= PER_ADDRESS) {
      return false;
    }
    allowed.push({ mailbox, at: now });
    return true;
  };
}
