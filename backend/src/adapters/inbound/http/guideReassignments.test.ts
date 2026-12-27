import request from 'supertest';
import { hashToken } from '../../../domain/access';
import type { GuidedVisit } from '../../../domain/bookings';
import type { Guide } from '../../../domain/guides';
import type { ChangeStores, InTransaction } from '../../../ports/inTransaction';
import { createApp, type AppDependencies } from './app';
import { openApiDocument } from './openapi';

// Far in the future, so that the visits are always to come.
const DAY = '2099-01-20';
const weekday = new Date(DAY).getUTCDay();

const details = {
  firstName: 'Maria',
  lastName: 'Rossi',
  phone: '+39 333 1234567',
  email: 'maria.rossi@example.com',
  languages: ['it' as const],
  availability: [{ weekday, start: '10:00' }],
  absences: [],
};

const maria: Guide = { ...details, id: 3, active: true };
const luca: Guide = { ...details, id: 7, firstName: 'Luca', lastName: 'Toscano', active: true };

const visit: GuidedVisit = { bookingId: 41, day: DAY, start: '10:00', language: 'it', contactName: 'Anna Verdi' };

const seen = { bookingId: 41, day: DAY, start: '10:00', guideId: 7 };

const move = {
  bookingId: 41,
  day: DAY,
  start: '10:00',
  contactName: 'Anna Verdi',
  guide: { id: 7, firstName: 'Luca', lastName: 'Toscano' },
};

let written: jest.SpyInstance[];

beforeEach(() => {
  written = (['error', 'log', 'warn'] as const).map((name) => jest.spyOn(console, name).mockImplementation(() => {}));
});

afterEach(() => jest.restoreAllMocks());

/** Guide 3 has one booking to come; the transaction is the only way to it. */
function setup(others: Guide[] = [luca]) {
  const guides = {
    findAll: jest.fn().mockResolvedValue([maria, ...others]),
    create: jest.fn(),
    update: jest.fn().mockResolvedValue(true),
    setActive: jest.fn().mockResolvedValue(true),
  };
  // After the change guide 3 cannot lead any more.
  guides.findAll
    .mockResolvedValueOnce([maria, ...others])
    .mockResolvedValue([{ ...maria, active: false }, ...others]);
  const reassignments = { findByGuide: jest.fn().mockResolvedValue([visit]), setGuide: jest.fn() };
  const bookings = { findConfirmed: jest.fn().mockResolvedValue([{ day: DAY, start: '10:00', guideId: 3, people: 2 }]) };
  const inTransaction = ((work) =>
    work({ guides, reassignments, bookings } as unknown as ChangeStores)) as InTransaction<ChangeStores>;
  const accessStore = {
    findSession: async (tokenHash: string) =>
      tokenHash === hashToken('token')
        ? { username: 'anna', role: 'admin', expiresAt: new Date(Date.now() + 60_000) }
        : undefined,
  };
  const app = createApp({ accessStore, guideStore: guides, inTransaction } as unknown as AppDependencies);
  const put = (path: string, body: object) => request(app).put(path).set('Cookie', 'session=token').send(body);
  return { put, guides, reassignments };
}

const changes = [
  ['/admin/guides/3', { ...details, languages: ['en'] }],
  ['/admin/guides/3/active', { active: false }],
] as const;

describe.each(changes)('PUT %s of a guide with booked visits', (path, body) => {
  it('answers 409 with the moves to confirm, without contacts or names in the log', async () => {
    const { put, reassignments } = setup();

    const response = await put(path, body);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ code: 'REASSIGNMENTS_NOT_CONFIRMED', reassignments: [move] });
    expect(reassignments.setGuide).not.toHaveBeenCalled();
    const log = JSON.stringify(written.flatMap((spy) => spy.mock.calls));
    expect(log).toContain('REASSIGNMENTS_NOT_CONFIRMED');
    ['Anna', 'Verdi', 'Luca', 'Toscano', DAY].forEach((value) => expect(log).not.toContain(value));
  });

  it('answers 204 once confirmed, moves the visit and logs numbers and the administrator only', async () => {
    const { put, reassignments } = setup();

    const response = await put(path, { ...body, reassignments: [seen] });

    expect(response.status).toBe(204);
    expect(reassignments.setGuide.mock.calls).toEqual([[41, 7]]);
    expect(written.flatMap((spy) => spy.mock.calls)).toEqual([['Booking moved: 41 from guide 3 to 7 by anna']]);
  });

  it('answers 409 NO_OTHER_GUIDE with the slots when nobody else can lead', async () => {
    const { put, reassignments } = setup([]);

    const response = await put(path, { ...body, reassignments: [seen] });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ code: 'NO_OTHER_GUIDE', slots: [{ day: DAY, start: '10:00' }] });
    expect(reassignments.setGuide).not.toHaveBeenCalled();
  });

  it.each([
    ['is not a list', 'all'],
    ['is null', null],
    ['has an item that is not an object', [null]],
    ['has a booking number as text', [{ ...seen, bookingId: '41' }]],
    ['has a booking number of 0', [{ ...seen, bookingId: 0 }]],
    ['has a day that does not exist', [{ ...seen, day: '2099-02-30' }]],
    ['has a time that does not exist', [{ ...seen, start: '24:00' }]],
    ['has no guide', [{ ...seen, guideId: undefined }]],
    ['has a guide number too large', [{ ...seen, guideId: 2_147_483_648 }]],
  ])('answers 400 and changes nothing when reassignments %s', async (_case, reassignments) => {
    const { put, guides } = setup();

    const response = await put(path, { ...body, reassignments });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(guides.update).not.toHaveBeenCalled();
    expect(guides.setActive).not.toHaveBeenCalled();
  });
});

describe('guide reassignment documentation', () => {
  const paths: Record<string, Record<string, object>> = openApiDocument.paths;

  it.each(['/admin/guides/{id}', '/admin/guides/{id}/active'])('describes the field and the 409 of %s', (path) => {
    const described = JSON.stringify(paths[path].put);

    expect(described).toContain('"reassignments"');
    expect(described).toContain('NO_OTHER_GUIDE');
    expect(described).toContain('REASSIGNMENTS_NOT_CONFIRMED');
  });
});
