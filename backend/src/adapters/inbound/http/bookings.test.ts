import type { Pool } from 'pg';
import request from 'supertest';
import { BOOKING_CODE_PATTERN } from '../../../domain/bookingCode';
import { INITIAL_CALENDAR } from '../../../domain/calendar';
import { createPostgresBookingStore } from '../../outbound/postgres/postgresBookingStore';
import { createPostgresTransaction } from '../../outbound/postgres/postgresTransaction';
import { type AppDependencies, createApp } from './app';
import { parseBookingRequest } from './bookingInput';
import { openApiDocument } from './openapi';

const CONTACT = { name: 'Secretname', email: 'secret.visitor@example.com', phone: '+39 333 7654321' };
const PERSONAL = ['Secretname', 'secret.visitor', '7654321', 'disability'];

const valid = {
  requestId: '0b9f4c2e-6a1d-4f3b-9c8e-2d5a7b1e4f60',
  day: '2027-01-13',
  start: '10:00',
  guideId: 7,
  language: 'it',
  participants: { full: 3, disability: 1 },
  contact: CONTACT,
  // 3 × (7 + 5) euro, and the guide fee alone for the free ticket.
  total: 4100,
};

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
  // Only the clock: the server still needs the real timers. Tuesday 12 January 2027, 09:00 in Rossano.
  jest.useFakeTimers({
    now: new Date('2027-01-12T08:00:00Z'),
    doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate', 'setTimeout', 'clearTimeout', 'setInterval'],
  });
});

afterEach(() => {
  jest.useRealTimers();
  log.mockRestore();
});

const guide = {
  id: 7,
  active: true,
  firstName: 'Maria',
  lastName: 'Secretlast',
  phone: '',
  email: '',
  languages: ['it'],
  availability: [{ weekday: 3, start: '10:00' }],
  absences: [],
};

/** The real transaction and stores, over a fake database. */
function setup(insert: () => Promise<unknown> = async () => ({ rows: [] }), made: object[] = []) {
  const query = jest.fn(async (...[sql]: [string, unknown[]?]) => {
    if (sql.includes('INSERT INTO bookings')) {
      return insert();
    }
    if (sql.includes('FROM calendar_settings')) {
      return { rows: [{ settings: INITIAL_CALENDAR }] };
    }
    if (sql.includes('WHERE request_id')) {
      return { rows: made };
    }
    return { rows: sql.includes('FROM guides') ? [guide] : [] };
  });
  const connect = jest.fn().mockResolvedValue({ query, release: jest.fn() });
  const inTransaction = createPostgresTransaction({ connect } as unknown as Pool);
  const bookingStore = createPostgresBookingStore({ query } as unknown as Pool);
  const app = createApp({ inTransaction, bookingStore } as unknown as AppDependencies);
  const inserted = () => query.mock.calls.find(([sql]) => sql.includes('INSERT INTO bookings'))?.[1];
  return { app, connect, inserted };
}

const post = (app: ReturnType<typeof setup>['app'], body: object | string) =>
  request(app).post('/bookings').type('json').send(body);

/** Everything written to the log, as one text. */
const logged = () => log.mock.calls.flat().map(String).join(' ');

describe('POST /bookings', () => {
  it('answers 201 without a session, with the summary and nothing about the contact', async () => {
    const response = await post(setup().app, valid);

    expect(response.status).toBe(201);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toStrictEqual({
      day: '2027-01-13',
      start: '10:00',
      language: 'it',
      participants: 4,
      total: 4100,
      guideName: 'Maria',
      code: expect.stringMatching(BOOKING_CODE_PATTERN),
    });
  });

  it('answers 200 with the booking already made when the same request comes again', async () => {
    const lines = [{ tariff: 'full', participants: 4, ticketPrice: 600, guideFee: 500 }];
    const made = { day: '2027-01-13', start: '10:00', language: 'it', lines, total: 4400, guideName: 'Luca', code: '7K3M-9QXT-2BFW' };
    const { app, inserted } = setup(undefined, [made]);

    const response = await post(app, valid);

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      day: '2027-01-13',
      start: '10:00',
      language: 'it',
      participants: 4,
      total: 4400,
      guideName: 'Luca',
      code: '7K3M-9QXT-2BFW',
    });
    expect(inserted()).toBeUndefined();
  });

  it('refuses a group outside the limits although the request carries a confirmation', async () => {
    const { app, inserted } = setup();

    const response = await post(app, {
      ...valid,
      participants: { full: 17 },
      confirmed: true,
      confirmedByAdmin: true,
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'GROUP_SIZE_OUT_OF_LIMITS' });
    expect(inserted()).toBeUndefined();
  });

  // Without a guide: the three full tickets alone.
  const unguided = { ...valid, guideId: undefined, language: undefined, total: 2100 };

  it('answers 201 to a booking without a guide, with no language and no name', async () => {
    const { app, inserted } = setup();

    const response = await post(app, unguided);

    expect(response.status).toBe(201);
    expect(response.body).toStrictEqual({
      day: '2027-01-13',
      start: '10:00',
      language: null,
      participants: 4,
      total: 2100,
      guideName: null,
      code: expect.stringMatching(BOOKING_CODE_PATTERN),
    });
    expect(inserted()?.slice(3, 5)).toEqual([null, null]);
  });

  it('ignores a confirmation, prices and a state sent by the client', async () => {
    const { app, inserted } = setup();

    const response = await post(app, {
      ...valid,
      confirmedByAdmin: true,
      prices: { full: 0 },
      status: 'cancelled',
      contact: { ...CONTACT, admin: true },
    });

    expect(response.status).toBe(201);
    expect(inserted()).toEqual(expect.arrayContaining([7, 4100, 'confirmed', 'paid']));
    expect(inserted()).not.toContain('cancelled');
  });

  it.each<[string, object | string]>([
    ['a body that is not JSON', '{"requestId":'],
    ['a missing request id', { ...valid, requestId: undefined }],
    ['a request id that is not a UUID v4', { ...valid, requestId: '0b9f4c2e-6a1d-1f3b-9c8e-2d5a7b1e4f60' }],
    ['a day that does not exist', { ...valid, day: '2027-02-30' }],
    ['a time that does not exist', { ...valid, start: '25:00' }],
    ['a language outside the five', { ...valid, language: 'pt' }],
    ['a guide without a language', { ...valid, language: undefined }],
    ['a language without a guide', { ...valid, guideId: undefined }],
    ['a guide and a language both null', { ...valid, guideId: null, language: null }],
    ['the guide number 0', { ...valid, guideId: 0 }],
    ['a guide number with a fraction', { ...valid, guideId: 7.5 }],
    ['a guide number that is text', { ...valid, guideId: '7' }],
    ['an enormous guide number', { ...valid, guideId: 2147483648 }],
    ['no participants', { ...valid, participants: undefined }],
    ['participants as a list', { ...valid, participants: [4] }],
    ['a group of nobody', { ...valid, participants: {} }],
    ['a group of zeros', { ...valid, participants: { full: 0 } }],
    ['a negative quantity', { ...valid, participants: { full: 5, reduced: -1 } }],
    ['a decimal quantity', { ...valid, participants: { full: 4.5 } }],
    ['a quantity that is not a number', { ...valid, participants: { full: '4' } }],
    ['an unknown tariff', { ...valid, participants: { full: 4, vip: 1 } }],
    ['the school tariff, which is not for visitors', { ...valid, participants: { school: 4 } }],
    ['the school tariff with nobody in it', { ...valid, participants: { full: 3, disability: 1, school: 0 } }],
    ['a tariff named as a property of every object', '{"participants":{"__proto__":1}}'],
    ['no contact', { ...valid, contact: undefined }],
    ['a name of spaces only', { ...valid, contact: { ...CONTACT, name: '   ' } }],
    ['a name too long', { ...valid, contact: { ...CONTACT, name: 'a'.repeat(101) } }],
    ['a name with a line break', { ...valid, contact: { ...CONTACT, name: 'Secretname\nx' } }],
    ['a name with a control character', { ...valid, contact: { ...CONTACT, name: 'Secretname\u0085' } }],
    ['a name that reverses the text', { ...valid, contact: { ...CONTACT, name: 'Secretname\u202Ex' } }],
    ['a name with an isolate of direction', { ...valid, contact: { ...CONTACT, name: 'Secretname\u2067x' } }],
    ['an empty email', { ...valid, contact: { ...CONTACT, email: '' } }],
    ['an email without @', { ...valid, contact: { ...CONTACT, email: 'secret.visitor' } }],
    ['an email too long', { ...valid, contact: { ...CONTACT, email: `${'a'.repeat(250)}@x.it` } }],
    ['an empty phone', { ...valid, contact: { ...CONTACT, phone: '' } }],
    ['a phone with letters', { ...valid, contact: { ...CONTACT, phone: 'call me 7654321' } }],
    ['no total', { ...valid, total: undefined }],
    ['a total with a fraction of a cent', { ...valid, total: 4100.5 }],
  ])('answers 400 and does not touch the database for %s', async (_case, body) => {
    const { app, connect } = setup();

    const response = await post(app, body);

    expect(response.status).toBe(400);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(connect).not.toHaveBeenCalled();
    PERSONAL.forEach((value) => expect(logged()).not.toContain(value));
  });

  it.each([
    ['17 people', { ...valid, participants: { full: 17 } }, 400, 'GROUP_SIZE_OUT_OF_LIMITS'],
    ['an enormous quantity', { ...valid, participants: { full: 1e300 } }, 400, 'GROUP_SIZE_OUT_OF_LIMITS'],
    ['a day already passed', { ...valid, day: '2027-01-11' }, 409, 'SLOT_NOT_AVAILABLE'],
    ['a guide who is not there', { ...valid, guideId: 99 }, 409, 'GUIDE_NOT_AVAILABLE'],
    ['another total', { ...valid, total: 1 }, 409, 'TOTAL_CHANGED'],
    ['an enormous total', { ...valid, total: 1e300 }, 409, 'TOTAL_CHANGED'],
  ])('refuses %s with its code and saves nothing', async (_case, body, status, code) => {
    const { app, inserted } = setup();

    const response = await post(app, body);

    expect(response.status).toBe(status);
    expect(response.body).toEqual({ code });
    expect(inserted()).toBeUndefined();
    PERSONAL.forEach((value) => expect(logged()).not.toContain(value));
  });

  it('answers 413 to a body over 4 kB', async () => {
    const response = await post(setup().app, { ...valid, padding: 'a'.repeat(4096) });

    expect(response.status).toBe(413);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
  });

  it('keeps personal data out of the log and of the answer when the database fails quoting them', async () => {
    const message = `invalid input: ${Object.values(CONTACT).join(', ')}, "tariff":"disability"`;
    const { app } = setup(() => Promise.reject(Object.assign(new Error(message), { code: '22P02' })));

    const response = await post(app, valid);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
    expect(logged()).toContain('22P02');
    PERSONAL.forEach((value) => expect(logged()).not.toContain(value));
  });

  it('documents the code as always there, in its format, with an example that respects it', () => {
    const { responses } = openApiDocument.paths['/bookings'].post;
    const { schema } = responses['201'].content['application/json'];
    const code = (schema as unknown as { properties: { code: { pattern: string; example: string } } }).properties.code;

    expect(schema).toHaveProperty('required', expect.arrayContaining(['code']));
    expect(code.pattern).toBe(BOOKING_CODE_PATTERN.source);
    expect(code.example).toMatch(BOOKING_CODE_PATTERN);
  });

  it('keeps the code out of the log and of the answer when the database quotes it', async () => {
    const { app, inserted } = setup(() =>
      Promise.reject(
        Object.assign(new Error(`Key (code)=(7K3M-9QXT-2BFW) already exists.`), {
          code: '23505',
          constraint: 'bookings_code_key',
        }),
      ),
    );

    const response = await post(app, valid);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
    expect(inserted()?.at(-1)).toEqual(expect.stringMatching(BOOKING_CODE_PATTERN));
    expect(logged()).toContain('bookings_code_key');
    expect(logged()).not.toContain('7K3M-9QXT-2BFW');
  });

  it('documents the tariffs of the visitors only, in the request and in the price list', () => {
    const visitors = ['full', 'reduced', 'youth', 'childUnder7', 'disability'];
    const body = openApiDocument.paths['/bookings'].post.requestBody.content['application/json'].schema;
    const list = openApiDocument.paths['/tariffs'].get.responses['200'].content['application/json'].schema;

    expect(body).toHaveProperty('properties.participants.properties');
    expect(Object.keys((body as { properties: { participants: { properties: object } } }).properties.participants.properties)).toEqual(visitors);
    expect(list).toHaveProperty('properties.tariffs.items.properties.tariff.enum', visitors);
  });

  it('has in the documentation an example that the server accepts, and every answer', () => {
    const operation = openApiDocument.paths['/bookings'].post;
    const { example } = operation.requestBody.content['application/json'].schema as { example: object };

    expect(parseBookingRequest(example)).toEqual(example);
    expect(Object.keys(operation.responses).sort()).toEqual(['200', '201', '400', '409', '413', '415', '500']);
  });
});
