import request from 'supertest';
import { hashToken, type Role } from '../../../domain/access';
import type { Guide } from '../../../domain/guides';
import type { AccessStore } from '../../../ports/accessStore';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { GuideStore } from '../../../ports/guideStore';
import { createApp } from './app';
import { openApiDocument } from './openapi';

// Never used by these tests.
const bookingDependencies = { bookingStore: { findByRequestId: jest.fn(), findConfirmed: jest.fn(), create: jest.fn() }, bookingReader: { findByDay: jest.fn(), findById: jest.fn(), findIdByRequestId: jest.fn() } };

let log: jest.SpyInstance;
let info: jest.SpyInstance;
let warn: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
  info = jest.spyOn(console, 'log').mockImplementation(() => {});
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

const COOKIE = 'session=token';

const details = {
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '+39 333 1234567',
  email: 'maria.rossi@example.com',
  languages: ['it', 'en'],
  availability: [
    { weekday: 2, start: '10:00' },
    { weekday: 0, start: '16:00' },
  ],
  absences: [
    { from: '2027-01-12', to: '2027-01-12' },
    { from: '2027-08-01', to: '2027-08-14' },
  ],
};

/** A logged in user, and a fake guide store that keeps the guides in memory. */
function setup(role: Role = 'admin') {
  const guides: Guide[] = [];
  const change = async (id: number, fields: Partial<Guide>) => {
    const index = guides.findIndex((guide) => guide.id === id);
    if (index < 0) {
      return false;
    }
    guides[index] = { ...guides[index], ...fields };
    return true;
  };
  const store: jest.Mocked<GuideStore> = {
    findAll: jest.fn(async () => guides),
    create: jest.fn(async (guide) => void guides.push({ id: guides.length + 1, ...guide })),
    update: jest.fn(async (id, fields) => change(id, fields)),
    setActive: jest.fn(async (id, active) => change(id, { active })),
  };
  const accessStore: AccessStore = {
    countLoginAttempt: jest.fn(),
    clearLoginAttempts: jest.fn(),
    findUserByUsername: jest.fn(),
    createSession: jest.fn(),
    findSession: jest.fn(async (tokenHash: string) =>
      tokenHash === hashToken('token') ? { username: 'anna', role, expiresAt: new Date(Date.now() + 60_000) } : undefined,
    ),
    deleteSession: jest.fn(),
    deleteExpiredSessions: jest.fn(),
    saveAdmin: jest.fn(),
  };
  const calendarStore: CalendarStore = {
    getSettings: jest.fn(),
    saveSettings: jest.fn(),
    findDays: jest.fn(),
    saveDay: jest.fn(),
    deleteDay: jest.fn(),
  };
  const pricesAndLimitsStore = { get: jest.fn(), save: jest.fn() };
  const app = createApp({ database: { ping: async () => {} }, accessStore, calendarStore, guideStore: store, pricesAndLimitsStore, ...bookingDependencies, inTransaction: (work) => work({ guides: store, reassignments: { findByGuide: async () => [], setGuide: jest.fn() } } as never) });
  return { app, store };
}

type App = ReturnType<typeof setup>['app'];

const list = (app: App) => request(app).get('/admin/guides').set('Cookie', COOKIE);
const post = (app: App) => request(app).post('/admin/guides').set('Cookie', COOKIE);
const put = (app: App, path: string) => request(app).put(path).set('Cookie', COOKIE);

/** An app with one guide already saved, with id 1. */
async function setupWithGuide() {
  const context = setup();
  await post(context.app).send(details).expect(201);
  jest.clearAllMocks();
  return context;
}

describe('GET /admin/guides', () => {
  it('answers 200 with an empty list', async () => {
    const response = await list(setup().app);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });
});

describe('POST /admin/guides', () => {
  it('answers 201, and the guide is listed as active with all its data', async () => {
    const { app } = setup();

    const response = await post(app).send(details);

    expect(response.status).toBe(201);
    expect((await list(app)).body).toEqual([{ id: 1, active: true, ...details }]);
  });

  it('keeps two guides with the same name', async () => {
    const { app } = setup();

    await post(app).send(details).expect(201);
    await post(app).send(details).expect(201);

    expect((await list(app)).body.map(({ id }: Guide) => id)).toEqual([1, 2]);
  });

  it.each([
    ['empty phone and email', { phone: '', email: '' }],
    ['no availability and no absences', { availability: [], absences: [] }],
    ['all the five languages', { languages: ['it', 'en', 'es', 'fr', 'de'] }],
    ['a name of 100 characters', { lastName: 'a'.repeat(100) }],
    ['a phone of 6 digits', { phone: '123456' }],
    ['a phone of 20 characters after the plus', { phone: `+${'1'.repeat(20)}` }],
    ['an email of 254 characters', { email: `${'a'.repeat(242)}@example.com` }],
    ['a time that is not a start of the calendar', { availability: [{ weekday: 6, start: '23:45' }] }],
  ])('answers 201 for %s', async (_case, change) => {
    const { app } = setup();

    await post(app)
      .send({ ...details, ...change })
      .expect(201);
  });

  it('stores only the known fields, and a new guide is active whatever is sent', async () => {
    const { app, store } = setup();

    await post(app)
      .send({
        ...details,
        id: 9,
        active: false,
        other: 1,
        availability: [{ weekday: 2, start: '10:00', other: 1 }],
        absences: [{ from: '2027-08-01', to: '2027-08-14', other: 1 }],
      })
      .expect(201);

    expect(store.create).toHaveBeenCalledWith({
      ...details,
      availability: [{ weekday: 2, start: '10:00' }],
      absences: [{ from: '2027-08-01', to: '2027-08-14' }],
      active: true,
    });
  });
});

const invalidDetails: [string, object][] = [
  ['no first name', { firstName: undefined }],
  ['an empty first name', { firstName: '' }],
  ['a blank last name', { lastName: '   ' }],
  ['a last name too long', { lastName: 'a'.repeat(101) }],
  ['a first name that is not text', { firstName: 7 }],
  ['a name with a NUL character', { firstName: 'a\u0000' }],
  ['a name with half a surrogate pair', { lastName: 'a\ud800' }],
  ['no phone field', { phone: undefined }],
  ['a phone of 5 digits', { phone: '12345' }],
  ['a phone too long', { phone: '1'.repeat(21) }],
  ['a phone with letters', { phone: '333 12ab567' }],
  ['a phone with the plus inside', { phone: '39+333123' }],
  ['a phone of spaces only', { phone: '      ' }],
  ['a phone with a line break', { phone: '333123456\n' }],
  ['a phone that is not text', { phone: 3331234567 }],
  ['no email field', { email: undefined }],
  ['an email without @', { email: 'maria.example.com' }],
  ['an email with nothing before @', { email: '@example.com' }],
  ['an email with nothing after @', { email: 'maria@' }],
  ['an email with two @', { email: 'maria@rossi@example.com' }],
  ['an email with a space', { email: 'maria rossi@example.com' }],
  ['an email with a NUL character', { email: 'maria\u0000@example.com' }],
  ['an email with half a surrogate pair', { email: 'maria\udc00@example.com' }],
  ['an email too long', { email: `${'a'.repeat(243)}@example.com` }],
  ['no languages field', { languages: undefined }],
  ['no language', { languages: [] }],
  ['a language out of the five', { languages: ['it', 'pt'] }],
  ['a repeated language', { languages: ['it', 'it'] }],
  ['languages that are not a list', { languages: 'it' }],
  ['no availability field', { availability: undefined }],
  ['availability that is not a list', { availability: {} }],
  ['an available start that is not an object', { availability: [null] }],
  ['a weekday out of the week', { availability: [{ weekday: 7, start: '10:00' }] }],
  ['a weekday as text', { availability: [{ weekday: '2', start: '10:00' }] }],
  ['a time that does not exist', { availability: [{ weekday: 2, start: '24:00' }] }],
  [
    'the same day and time twice',
    {
      availability: [
        { weekday: 2, start: '10:00' },
        { weekday: 2, start: '10:00' },
      ],
    },
  ],
  ['no absences field', { absences: undefined }],
  ['absences that are not a list', { absences: 'none' }],
  ['an absence that is not an object', { absences: [null] }],
  ['an absence without the last day', { absences: [{ from: '2027-08-01' }] }],
  ['an absence on a day that does not exist', { absences: [{ from: '2027-02-30', to: '2027-03-01' }] }],
  ['an absence that ends before it starts', { absences: [{ from: '2027-08-02', to: '2027-08-01' }] }],
];

describe.each([
  ['POST', '/admin/guides', post],
  ['PUT', '/admin/guides/1', (app: App) => put(app, '/admin/guides/1')],
] as const)('%s %s with invalid data', (_method, _path, send) => {
  it.each(invalidDetails)('answers 400 and changes nothing for %s', async (_case, change) => {
    const { app, store } = await setupWithGuide();

    const response = await send(app).send({ ...details, ...change });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.create).not.toHaveBeenCalled();
    expect(store.update).not.toHaveBeenCalled();
  });

  it.each([
    ['is not JSON', 'application/json', '{'],
    ['is sent as text', 'text/plain', JSON.stringify(details)],
  ])('answers 400 for a body that %s', async (_case, type, body) => {
    const { app, store } = await setupWithGuide();

    const response = await send(app).set('Content-Type', type).send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.create).not.toHaveBeenCalled();
    expect(store.update).not.toHaveBeenCalled();
  });

  it('answers 413 and saves nothing for a body larger than 32 kB', async () => {
    const { app, store } = await setupWithGuide();

    // Valid data apart from its size.
    const response = await send(app).send({ ...details, padding: 'a'.repeat(32 * 1024) });

    expect(response.status).toBe(413);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(store.create).not.toHaveBeenCalled();
    expect(store.update).not.toHaveBeenCalled();
  });

  it('accepts ten years of weekly absences', async () => {
    const { app } = await setupWithGuide();
    const absences = Array.from({ length: 520 }, () => ({ from: '2027-08-01', to: '2027-08-14' }));

    const response = await send(app).send({ ...details, absences });

    expect(response.status).toBeLessThan(300);
  });

  it('writes none of the data sent in the log when it refuses a request', async () => {
    const { app } = await setupWithGuide();

    await send(app)
      .send({ ...details, email: 'secret-address' })
      .expect(400);
    await send(app)
      .set('Content-Type', 'application/json')
      .send(JSON.stringify(details).slice(0, -1))
      .expect(400);

    const written = JSON.stringify([log, info, warn].flatMap((spy) => spy.mock.calls));
    const sent = ['secret-address', details.firstName, details.lastName, details.phone, details.email];
    sent.forEach((value) => expect(written).not.toContain(value));
  });
});

describe('PUT /admin/guides/{id}', () => {
  it('answers 204 and replaces the data of a deactivated guide, which stays deactivated', async () => {
    const { app } = await setupWithGuide();
    await put(app, '/admin/guides/1/active').send({ active: false }).expect(204);
    const changed = { ...details, phone: '095 123456', languages: ['fr'] };

    const response = await put(app, '/admin/guides/1').send({ ...changed, active: true });

    expect(response.status).toBe(204);
    expect((await list(app)).body).toEqual([{ id: 1, active: false, ...changed }]);
  });

  it('answers 404 GUIDE_NOT_FOUND for a guide that does not exist', async () => {
    const { app } = await setupWithGuide();

    const response = await put(app, '/admin/guides/2').send(details);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'GUIDE_NOT_FOUND' });
  });
});

describe('PUT /admin/guides/{id}/active', () => {
  it('answers 204 to deactivate and to activate again, keeping the data', async () => {
    const { app } = await setupWithGuide();

    await put(app, '/admin/guides/1/active').send({ active: false }).expect(204);
    expect((await list(app)).body).toEqual([{ id: 1, active: false, ...details }]);

    await put(app, '/admin/guides/1/active').send({ active: true }).expect(204);
    expect((await list(app)).body).toEqual([{ id: 1, active: true, ...details }]);
  });

  it('answers 404 GUIDE_NOT_FOUND for a guide that does not exist', async () => {
    const response = await put(setup().app, '/admin/guides/1/active').send({ active: false });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'GUIDE_NOT_FOUND' });
  });

  it.each([{}, { active: 'false' }, { active: 0 }, { active: null }])(
    'answers 400 and changes nothing for %j',
    async (body) => {
      const { app, store } = await setupWithGuide();

      const response = await put(app, '/admin/guides/1/active').send(body);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
      expect(store.setActive).not.toHaveBeenCalled();
    },
  );
});

describe('the number of a guide', () => {
  it.each(['0', '-1', '1.5', '01', '1e3', 'abc', '2147483648', '99999999999999999999'])(
    'answers 400 and changes nothing for %s',
    async (id) => {
      const { app, store } = setup();

      const responses = [
        await put(app, `/admin/guides/${id}`).send(details),
        await put(app, `/admin/guides/${id}/active`).send({ active: false }),
      ];

      expect(responses.map(({ status }) => status)).toEqual([400, 400]);
      expect(responses.map(({ body }) => body.code)).toEqual(['INVALID_REQUEST', 'INVALID_REQUEST']);
      expect(store.update).not.toHaveBeenCalled();
      expect(store.setActive).not.toHaveBeenCalled();
    },
  );

  it('accepts the largest number of the column', async () => {
    const response = await put(setup().app, '/admin/guides/2147483647').send(details);

    expect(response.status).toBe(404);
  });
});

const ENDPOINTS = [
  ['get', '/admin/guides'],
  ['post', '/admin/guides'],
  ['put', '/admin/guides/1'],
  ['put', '/admin/guides/1/active'],
] as const;

describe('the guides are reserved to the administrator', () => {
  it.each(ENDPOINTS)('%s %s answers 401 without a session and does nothing', async (method, path) => {
    const { app, store } = setup();

    const response = await request(app)[method](path).send(details);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'UNAUTHENTICATED' });
    Object.values(store).forEach((call) => expect(call).not.toHaveBeenCalled());
  });

  it.each(ENDPOINTS)('%s %s answers 403 to another role and does nothing', async (method, path) => {
    const { app, store } = setup('operator');

    const response = await request(app)[method](path).set('Cookie', COOKIE).send(details);

    expect(response.status).toBe(403);
    Object.values(store).forEach((call) => expect(call).not.toHaveBeenCalled());
  });
});

describe('guide documentation', () => {
  it.each([
    ['/admin/guides', 'get', ['200', '401', '403', '500']],
    ['/admin/guides', 'post', ['201', '400', '401', '403', '413', '415', '500']],
    ['/admin/guides/{id}', 'put', ['204', '400', '401', '403', '404', '409', '413', '415', '500']],
    ['/admin/guides/{id}/active', 'put', ['204', '400', '401', '403', '404', '409', '413', '415', '500']],
  ] as const)('describes %s %s with all its answers', (path, method, codes) => {
    const paths: Record<string, Record<string, { responses: object }>> = openApiDocument.paths;

    expect(Object.keys(paths[path][method].responses).sort()).toEqual(codes);
  });
});
