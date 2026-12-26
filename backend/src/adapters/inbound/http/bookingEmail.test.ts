import type { Pool } from 'pg';
import request from 'supertest';
import { INITIAL_CALENDAR } from '../../../domain/calendar';
import type { Mailer } from '../../../ports/mailer';
import { createPostgresBookingStore } from '../../outbound/postgres/postgresBookingStore';
import { createPostgresTransaction } from '../../outbound/postgres/postgresTransaction';
import { type AppDependencies, createApp } from './app';
import { openApiDocument } from './openapi';

/** Without a guide: the three full tickets alone. */
const valid = {
  requestId: '0b9f4c2e-6a1d-4f3b-9c8e-2d5a7b1e4f60',
  day: '2027-01-13',
  start: '10:00',
  participants: { full: 3 },
  contact: { name: 'Anna Prova', email: 'anna.prova@example.com', phone: '+39 333 1234567' },
  total: 2100,
};

beforeEach(() => {
  // Only the clock: the server still needs the real timers. Tuesday 12 January 2027, 09:00 in Rossano.
  jest.useFakeTimers({
    now: new Date('2027-01-12T08:00:00Z'),
    doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate', 'setTimeout', 'clearTimeout', 'setInterval'],
  });
});

afterEach(() => {
  jest.useRealTimers();
});

/** The real transaction and stores, over a fake database, and a fake mail service. */
function setup(made: object[] = [], mailer?: Mailer | null) {
  const query = jest.fn(async (sql: string) => {
    if (sql.includes('FROM calendar_settings')) {
      return { rows: [{ settings: INITIAL_CALENDAR }] };
    }
    return { rows: sql.includes('WHERE request_id') ? made : [] };
  });
  const connect = jest.fn().mockResolvedValue({ query, release: jest.fn() });
  const send = jest.fn<Promise<void>, Parameters<Mailer['send']>>().mockResolvedValue();
  const app = createApp({
    inTransaction: createPostgresTransaction({ connect } as unknown as Pool),
    bookingStore: createPostgresBookingStore({ query } as unknown as Pool),
    mailer: mailer === null ? undefined : (mailer ?? { send }),
  } as unknown as AppDependencies);
  const post = (body: object) => request(app).post('/bookings').send(body);
  return { post, send, connect };
}

describe('POST /bookings and the confirmation email', () => {
  it('sends it in the language of the page with a 201', async () => {
    const { post, send } = setup();

    const response = await post({ ...valid, pageLanguage: 'it' });

    expect(response.status).toBe(201);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toMatchObject({
      to: 'anna.prova@example.com',
      subject: 'Prenotazione confermata · Museo del Codex',
    });
  });

  it('writes it in English without the language of the page', async () => {
    const { post, send } = setup();

    await expect(post(valid)).resolves.toHaveProperty('status', 201);
    expect(send.mock.calls[0][0].subject).toBe('Booking confirmed · Museo del Codex');
  });

  it('sends nothing with a 200', async () => {
    const lines = [{ tariff: 'full', participants: 3, ticketPrice: 700, guideFee: 500 }];
    const made = { day: valid.day, start: valid.start, language: null, lines, total: 2100, guideName: null };
    const { post, send } = setup([{ ...made, code: '7K3M-9QXT-2BFW' }]);

    await expect(post({ ...valid, pageLanguage: 'fr' })).resolves.toHaveProperty('status', 200);
    expect(send).not.toHaveBeenCalled();
  });

  it('answers 201 all the same without a mail service', async () => {
    await expect(setup([], null).post(valid)).resolves.toHaveProperty('status', 201);
  });

  it.each(['pt', 'IT', null, 12, ''])('answers 400 to the language of the page %j', async (pageLanguage) => {
    const { post, send, connect } = setup();

    const response = await post({ ...valid, pageLanguage });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(connect).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it.each([...',;:<>()[]\\"'])('answers 400 to an address with %j, which could hide others', async (character) => {
    const { post, send } = setup();
    const email = `anna${character}other@example.com`;

    const response = await post({ ...valid, contact: { ...valid.contact, email } });

    expect(response.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it.each(['\u200e', '\u200f', '\u202a', '\u202e', '\u2066', '\u2069'])('answers 400 to an address with the invisible %j, on either side', async (character) => {
    const { post, send } = setup();

    for (const email of [`anna${character}@example.com`, `anna@example.com${character}`]) {
      await expect(post({ ...valid, contact: { ...valid.contact, email } })).resolves.toHaveProperty('status', 400);
    }
    expect(send).not.toHaveBeenCalled();
  });

  // Zero width space, word joiner, soft hyphen, joiners, marks of direction and a full width letter.
  const unseen = ['\u200b', '\u2060', '\u00ad', '\u200c', '\u200d', '\ufeff', '\u200e', '\u200f', '\u202e', '\u2066', 'ｅ'];
  /** At the start, in the middle and at the end of each part. */
  const placed = (character: string) =>
    [
      [`${character}anna`, 'example.com'],
      [`an${character}na`, 'example.com'],
      [`anna${character}`, 'example.com'],
      ['anna', `${character}example.com`],
      ['anna', `exam${character}ple.com`],
      ['anna', `example.com${character}`],
    ].map(([name, domain]) => `${name}@${domain}`);

  it.each(unseen)('answers 400 to an address with %j anywhere', async (character) => {
    const { post, send, connect } = setup();

    const answers = await Promise.all(
      placed(character).map((email) => post({ ...valid, contact: { ...valid.contact, email } })),
    );

    expect(answers.map(({ status }) => status)).toEqual(Array(6).fill(400));
    expect(connect).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('documents the language of the page as optional, one of the five', () => {
    const operation = openApiDocument.paths['/bookings'].post;
    const { schema } = operation.requestBody.content['application/json'];

    expect(schema).toHaveProperty('properties.pageLanguage.enum', ['it', 'en', 'es', 'fr', 'de']);
    expect(schema).toHaveProperty('example.pageLanguage');
    expect((schema as { required: string[] }).required).not.toContain('pageLanguage');
    expect(operation.responses['201'].description).toContain('email');
  });
});
