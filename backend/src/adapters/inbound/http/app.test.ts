import request from 'supertest';
import type { AccessStore } from '../../../ports/accessStore';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { DatabasePing } from '../../../ports/databasePing';
import type { GuideStore } from '../../../ports/guideStore';
import { createApp } from './app';

// Never used by these tests.
const bookingDependencies = { bookingStore: { findByRequestId: jest.fn(), findConfirmed: jest.fn(), create: jest.fn() }, bookingReader: { findByDay: jest.fn(), findById: jest.fn(), findIdByRequestId: jest.fn() }, inTransaction: jest.fn() };

const reachableDatabase: DatabasePing = { ping: async () => {} };

const unreachableDatabase: DatabasePing = {
  ping: async () => {
    throw new Error('password authentication failed for user "secret_user"');
  },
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

const calendarStore: CalendarStore = {
  getSettings: jest.fn(),
  saveSettings: jest.fn(),
  findDays: jest.fn(),
  saveDay: jest.fn(),
  deleteDay: jest.fn(),
};
const guideStore: GuideStore = {
  findAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  setActive: jest.fn(),
};
const pricesAndLimitsStore = { get: jest.fn(), save: jest.fn() };

describe('GET /health', () => {
  it('answers 200 with status ok when the database is reachable', async () => {
    const response = await request(createApp({ database: reachableDatabase, accessStore, calendarStore, guideStore, pricesAndLimitsStore, ...bookingDependencies })).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('answers 503 without internal details when the database is not reachable', async () => {
    const response = await request(createApp({ database: unreachableDatabase, accessStore, calendarStore, guideStore, pricesAndLimitsStore, ...bookingDependencies })).get('/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'unavailable' });
    expect(response.text).not.toContain('secret_user');
  });
});

describe('errors', () => {
  it('never sends a stack trace to the client', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});

    // A failed precondition on a static file makes Express raise an error.
    const response = await request(createApp({ database: reachableDatabase, accessStore, calendarStore, guideStore, pricesAndLimitsStore, ...bookingDependencies }))
      .get('/api-docs/swagger-ui.css')
      .set('If-Match', '"x"');

    expect(response.status).toBe(412);
    expect(response.body).toEqual({ code: 'INVALID_REQUEST' });
    expect(response.text).not.toContain('node_modules');
    log.mockRestore();
  });
});

describe('API documentation', () => {
  it('serves the Swagger page', async () => {
    const response = await request(createApp({ database: reachableDatabase, accessStore, calendarStore, guideStore, pricesAndLimitsStore, ...bookingDependencies })).get('/api-docs/');

    expect(response.status).toBe(200);
    expect(response.text).toContain('swagger-ui');
  });
});
