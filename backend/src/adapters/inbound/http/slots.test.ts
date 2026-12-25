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
    inTransaction: jest.fn(),
  });
  return { app, calendarStore, guideStore };
}

describe('GET /slots', () => {
  it('answers 200 without a session with days and times only', async () => {
    const response = await request(setup().app).get('/slots?language=de');

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toHaveLength(91);
    expect(response.body[0]).toEqual({ day: '2027-01-12', slots: ['11:30'] });
    response.body.forEach((entry: object) => expect(Object.keys(entry)).toEqual(['day', 'slots']));
    // The whole body: nothing about the guides.
    expect(response.text).toMatch(/^\[(\{"day":"\d{4}-\d{2}-\d{2}","slots":\[("\d{2}:\d{2}"(,"\d{2}:\d{2}")*)?\]\},?)+\]$/);
  });

  it.each([
    ['no language', ''],
    ['an empty language', '?language='],
    ['an unknown language', '?language=pt'],
    ['a language in capital letters', '?language=IT'],
    ['a repeated language', '?language=it&language=de'],
    ['a list of languages', '?language[]=it'],
  ])('answers 400 and reads nothing for %s', async (_case, query) => {
    const { app, calendarStore, guideStore } = setup();

    const response = await request(app).get(`/slots${query}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(calendarStore.getSettings).not.toHaveBeenCalled();
    expect(guideStore.findAll).not.toHaveBeenCalled();
  });

  it('answers 500 with a code only when the data cannot be read', async () => {
    const { app, guideStore } = setup();
    guideStore.findAll.mockRejectedValue(new Error('relation "guides" does not exist'));

    const response = await request(app).get('/slots?language=de');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
  });

  it('is described in the documentation with all its answers', () => {
    expect(Object.keys(openApiDocument.paths['/slots'].get.responses).sort()).toEqual(['200', '400', '500']);
  });
});
