import request from 'supertest';
import { INITIAL_CALENDAR } from '../../../domain/calendar';
import type { Guide } from '../../../domain/guides';
import { INITIAL_PRICES_AND_LIMITS } from '../../../domain/pricesAndLimits';
import type { AccessStore } from '../../../ports/accessStore';
import type { BookingStore } from '../../../ports/bookingStore';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { GuideStore } from '../../../ports/guideStore';
import { createApp } from './app';
import { openApiDocument } from './openapi';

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

const guide: Guide = {
  id: 4711,
  active: true,
  firstName: 'Secretfirst',
  lastName: 'Secretlast',
  phone: '+39 333 1234567',
  email: 'secret.guide@example.com',
  languages: ['de'],
  availability: [{ weekday: 2, start: '11:30' }],
  absences: [{ from: '2027-01-19', to: '2027-01-19' }],
};

function setup() {
  const calendarStore: jest.Mocked<CalendarStore> = {
    getSettings: jest.fn().mockResolvedValue(INITIAL_CALENDAR),
    saveSettings: jest.fn(),
    findDays: jest.fn().mockResolvedValue([]),
    saveDay: jest.fn(),
    deleteDay: jest.fn(),
  };
  const guideStore: jest.Mocked<GuideStore> = {
    findAll: jest.fn().mockResolvedValue([guide]),
    create: jest.fn(),
    update: jest.fn(),
    setActive: jest.fn(),
  };
  const accessStore: AccessStore = {
    countLoginAttempt: jest.fn(),
    clearLoginAttempts: jest.fn(),
    findUserByUsername: jest.fn(),
    createSession: jest.fn(),
    findSession: jest.fn(),
    deleteSession: jest.fn(),
    deleteExpiredSessions: jest.fn(),
    saveAdmin: jest.fn(),
  };
  const pricesAndLimitsStore = { get: jest.fn().mockResolvedValue(INITIAL_PRICES_AND_LIMITS), save: jest.fn() };
  const bookingStore: jest.Mocked<BookingStore> = {
    findByRequestId: jest.fn(),
    findConfirmed: jest.fn().mockResolvedValue([]),
    create: jest.fn(),
  };
  const app = createApp({
    database: { ping: async () => {} },
    accessStore,
    calendarStore,
    guideStore,
    pricesAndLimitsStore,
    bookingStore,
    bookingReader: { findByDay: jest.fn(), findById: jest.fn(), findIdByRequestId: jest.fn() },
    inTransaction: jest.fn(),
  });
  return { app, calendarStore, guideStore };
}

describe('GET /slots', () => {
  it('answers 200 without a session with days, times and the free guides only', async () => {
    const response = await request(setup().app).get('/slots');

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toHaveLength(91);
    expect(response.body[0]).toStrictEqual({
      day: '2027-01-12',
      slots: [
        { start: '10:00', guides: [] },
        { start: '11:30', guides: [{ id: 4711, name: 'Secretfirst', language: 'de' }] },
        { start: '15:00', guides: [] },
      ],
    });
    response.body.forEach((entry: object) => expect(Object.keys(entry)).toEqual(['day', 'slots']));
    const slots: { guides: object[] }[] = response.body.flatMap((entry: { slots: object[] }) => entry.slots);
    slots.forEach((slot) => expect(Object.keys(slot)).toEqual(['start', 'guides']));
    slots.flatMap(({ guides }) => guides).forEach((free) => expect(Object.keys(free)).toEqual(['id', 'name', 'language']));
    // Of a guide, nothing but the first name, the number and the language.
    expect(response.text).not.toMatch(/Secretlast|secret\.guide|333 1234567|availability|absences|2027-01-19","to/);
  });

  it('ignores a query string', async () => {
    const { app } = setup();

    const response = await request(app).get('/slots?language=pt&language=it');

    expect(response.status).toBe(200);
    expect(response.body).toEqual((await request(app).get('/slots')).body);
  });

  it('answers 500 with a code only when the data cannot be read', async () => {
    const { app, guideStore } = setup();
    guideStore.findAll.mockRejectedValue(new Error('relation "guides" does not exist'));

    const response = await request(app).get('/slots');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
  });

  it('is described in the documentation without parameters, with all its answers', () => {
    const operation = openApiDocument.paths['/slots'].get;

    expect(operation).not.toHaveProperty('parameters');
    expect(Object.keys(operation.responses).sort()).toEqual(['200', '500']);
  });
});
