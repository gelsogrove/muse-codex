import {
  guideFeeOf,
  invalidContactFields,
  withoutHidden,
  newRequestId,
  nextRequest,
  parseCount,
  priceSummary,
  type SentRequest,
  visitChoice,
} from './booking';

const tariffs = [
  { tariff: 'full', ticketPrice: 700, guideFee: 500 },
  { tariff: 'reduced', ticketPrice: 500, guideFee: 500 },
  { tariff: 'youth', ticketPrice: 400, guideFee: 500 },
  { tariff: 'childUnder7', ticketPrice: 0, guideFee: 0 },
  { tariff: 'disability', ticketPrice: 0, guideFee: 500 },
] as const;

describe('priceSummary', () => {
  it('adds up tickets and guide in cents, person by person', () => {
    const summary = priceSummary({ full: 4, youth: 2, childUnder7: 1 }, [...tariffs]);

    expect(summary).toEqual({
      people: 7,
      payingPeople: 6,
      ticketsCents: 3600,
      guidedPeople: 6,
      guideFee: 500,
      guideCents: 3000,
      totalCents: 6600,
    });
  });

  it('makes a person with a disability pay only the guide', () => {
    expect(priceSummary({ disability: 2 }, [...tariffs])).toMatchObject({
      payingPeople: 0,
      ticketsCents: 0,
      totalCents: 1000,
    });
  });

  it('counts the tickets only without a guide', () => {
    expect(priceSummary({ full: 2, disability: 1 }, [...tariffs], false)).toEqual({
      people: 3,
      payingPeople: 2,
      ticketsCents: 1400,
      guidedPeople: 0,
      guideFee: 0,
      guideCents: 0,
      totalCents: 1400,
    });
  });

  it('is all zero with nobody', () => {
    expect(priceSummary({}, [...tariffs])).toMatchObject({ people: 0, totalCents: 0 });
  });
});

describe('guideFeeOf', () => {
  it('is the fee of one person, the same for all who pay it', () => {
    expect(guideFeeOf([...tariffs])).toBe(500);
  });
});

describe('parseCount', () => {
  it.each([
    ['', 0],
    ['0', 0],
    ['07', 7],
    ['12', 12],
    ['-3', 3],
    ['2.5', 25],
    ['a', 0],
    ['12345', 999],
  ])('reads "%s" as %i', (text, count) => {
    expect(parseCount(text)).toBe(count);
  });
});

describe('invalidContactFields', () => {
  const contact = { name: 'Anna Prova', email: 'anna@example.com', phone: '+39 000 0000000' };

  it('accepts a full contact', () => {
    expect(invalidContactFields(contact)).toEqual([]);
  });

  it('asks for all three', () => {
    expect(invalidContactFields({ name: '  ', email: '', phone: '' })).toEqual(['name', 'email', 'phone']);
  });

  it.each(['a'.repeat(101)])('refuses a name longer than 100', (name) => {
    expect(invalidContactFields({ ...contact, name })).toEqual(['name']);
  });

  it.each(['anna', 'anna@', '@example.com', 'a b@example.com', 'a@b@c', `${'a'.repeat(250)}@b.it`])(
    'refuses the email %s',
    (email) => {
      expect(invalidContactFields({ ...contact, email })).toEqual(['email']);
    },
  );

  it.each(['anna\u200e@example.com', 'anna@example.com\u200f', 'anna@exam\u202eple.com', 'anna@example.com\u2069'])(
    'refuses the email %j, with an invisible change of direction',
    (email) => {
      expect(invalidContactFields({ ...contact, email })).toEqual(['email']);
    },
  );

  it.each(['12345', '340-4759406', '+', '      ', '1'.repeat(21), '00+39 340'])('refuses the phone "%s"', (phone) => {
    expect(invalidContactFields({ ...contact, phone })).toEqual(['phone']);
  });
});

describe('withoutHidden', () => {
  it('removes what is pasted without being seen, which the server would refuse', () => {
    expect(withoutHidden('\u202a+39 340\u202c\t')).toBe('+39 340');
    expect(withoutHidden('Anna\u200e Rossi\ud800')).toBe('Anna Rossi');
  });

  it('lets a good address pasted badly pass', () => {
    const email = withoutHidden('\u200banna\u2060@exam\u00adple.com\ufeff\u200e');

    expect(email).toBe('anna@example.com');
  });

  it('leaves every name as it is written', () => {
    expect(withoutHidden('Zoë D’Àngelo 山田 محمد 😀')).toBe('Zoë D’Àngelo 山田 محمد 😀');
  });
});

describe('newRequestId', () => {
  const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  it('uses the UUID of the browser', () => {
    const randomUUID = () => '11111111-1111-4111-8111-111111111111' as const;

    expect(newRequestId({ randomUUID, getRandomValues: jest.fn() })).toBe(randomUUID());
  });

  // Outside secure contexts, such as http on a name that is not localhost, randomUUID is missing.
  it.each([0, 0xff])('builds a version 4 UUID where randomUUID is missing (bytes %i)', (byte) => {
    const getRandomValues = <T extends ArrayBufferView | null>(array: T) => {
      (array as unknown as Uint8Array).fill(byte);
      return array;
    };

    expect(newRequestId({ getRandomValues })).toMatch(UUID_V4);
  });
});

describe('nextRequest', () => {
  let made = 0;
  const make = () => `id-${++made}`;
  const refused = (request: SentRequest) => ({ ...request, pending: false });

  it('keeps the id while the outcome is unknown, whatever changes', () => {
    const first = nextRequest(null, { total: 1 }, make);
    const same = nextRequest(first, { total: 1 }, make);
    const changed = nextRequest(same, { total: 2 }, make);
    const back = nextRequest(changed, { total: 1 }, make);

    expect([same.id, changed.id, back.id]).toEqual([first.id, first.id, first.id]);
    expect([first.changed, same.changed, changed.changed, back.changed]).toEqual([false, false, true, true]);
  });

  it('gives a new id to a different booking after a certain refusal only', () => {
    const first = refused(nextRequest(null, { total: 1 }, make));
    const same = nextRequest(first, { total: 1 }, make);
    const changed = nextRequest(refused(same), { total: 2 }, make);

    expect(same.id).toBe(first.id);
    expect(changed.id).not.toBe(first.id);
    expect(changed.changed).toBe(false);
  });
});

// In an email header these can turn one address into several recipients.
describe('the characters of an email address that the server refuses', () => {
  it.each([...',;:<>()[]\\"'])('refuses an address with %s', (character) => {
    const contact = { name: 'Anna Prova', email: `anna${character}b@example.com`, phone: '+39 000 0000000' };

    expect(invalidContactFields(contact)).toEqual(['email']);
  });
});

describe('visitChoice', () => {
  it('gives the guide with the language, and only the tariffs with people', () => {
    expect(visitChoice({ id: 7, language: 'de' }, { full: 2, youth: 0, school: 25 })).toEqual({
      guideId: 7,
      language: 'de',
      participants: { full: 2, school: 25 },
    });
  });

  it('gives neither guide nor language without a guide', () => {
    expect(visitChoice(null, { full: 1 })).toStrictEqual({ participants: { full: 1 } });
  });
});
