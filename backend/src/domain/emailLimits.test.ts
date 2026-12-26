import { createEmailLimits } from './emailLimits';

const HOUR = 60 * 60 * 1000;

/** As many different addresses as asked. */
const addresses = (count: number) => Array.from({ length: count }, (_, index) => `visitor${index}@example.com`);

describe('email limits', () => {
  it('allows five emails to an address in 24 hours, not a sixth', () => {
    const allow = createEmailLimits();

    const answers = Array.from({ length: 6 }, (_, hour) => allow('anna@example.com', hour * HOUR));

    expect(answers).toEqual([true, true, true, true, true, false]);
    expect(allow('bruno@example.com', 6 * HOUR)).toBe(true);
  });

  it('counts as one address the capitals and what follows a plus', () => {
    const allow = createEmailLimits();
    ['anna@example.com', 'Anna@example.com', 'ANNA@EXAMPLE.COM', 'anna+a@example.com', 'anna+b+c@example.com'].forEach(
      (address) => allow(address, 0),
    );

    expect(allow('Anna+d@Example.com', 0)).toBe(false);
  });

  it.each<[string, string, string]>([
    ['an invisible soft hyphen in the domain', 'anna@example.com', 'anna@exam\u00adple.com'],
    ['full width letters', 'anna@example.com', 'anna@\uff45xample.com'],
    ['the ideographic full stop', 'anna@example.com', 'anna@example\u3002com'],
    ['a dot at the end of the domain', 'anna@example.com', 'anna@example.com.'],
    ['the dots of a Gmail name', 'annaprova@gmail.com', 'an.na.pro.va@gmail.com'],
    ['the other domain of Gmail', 'anna.prova@gmail.com', 'annaprova+x@GoogleMail.com.'],
  ])('counts as one address %s', (_case, address, other) => {
    const allow = createEmailLimits();
    Array.from({ length: 5 }, () => allow(address, 0));

    expect(allow(other, 0)).toBe(false);
  });

  it.each<[string, string, string]>([
    ['an accented domain and its xn-- form', 'anna@città.it', 'ANNA@XN--CITT-3NA.IT'],
    ['capitals in the domain of a subdomain', 'anna@mail.example.com', 'Anna@Mail.Example.COM'],
  ])('counts as one address %s', (_case, address, other) => {
    const allow = createEmailLimits();

    expect(Array.from({ length: 5 }, () => allow(address, 0))).toEqual(Array(5).fill(true));
    expect(allow(other, 0)).toBe(false);
  });

  it.each<[string, string, string]>([
    ['the dots of a name outside Gmail', 'anna.prova@example.com', 'annaprova@example.com'],
    ['a subdomain and its domain', 'anna@mail.example.com', 'anna@example.com'],
  ])('keeps apart %s', (_case, address, other) => {
    const allow = createEmailLimits();
    Array.from({ length: 5 }, () => allow(address, 0));

    expect(allow(other, 0)).toBe(true);
  });

  it.each(['anna@a b', 'anna@example.com\u200e', 'anna@exam\u202eple.com', 'anna@example.com\u2069'])(
    'allows nothing to %j, whose domain is not valid',
    (address) => {
      expect(createEmailLimits()(address, 0)).toBe(false);
    },
  );

  it('allows again once 24 hours have passed, and the refused ones count for nothing', () => {
    const allow = createEmailLimits();
    Array.from({ length: 5 }, () => allow('anna@example.com', 0));
    allow('anna@example.com', 23 * HOUR);

    const answers = Array.from({ length: 6 }, () => allow('anna@example.com', 24 * HOUR));

    expect(answers).toEqual([true, true, true, true, true, false]);
  });

  it('allows 200 emails in all in 24 hours, not the 201st', () => {
    const allow = createEmailLimits();

    expect(addresses(200).filter((address) => allow(address, 0))).toHaveLength(200);
    expect(allow('last@example.com', 23 * HOUR)).toBe(false);
    expect(allow('last@example.com', 24 * HOUR)).toBe(true);
  });
});
