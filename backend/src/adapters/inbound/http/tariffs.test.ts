import request from 'supertest';
import { INITIAL_PRICES_AND_LIMITS } from '../../../domain/pricesAndLimits';
import { type AppDependencies, createApp } from './app';
import { openApiDocument } from './openapi';

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => log.mockRestore());

// The route only reads prices and limits: the other dependencies are never used.
function setup() {
  const pricesAndLimitsStore = {
    get: jest.fn().mockResolvedValue({ ...INITIAL_PRICES_AND_LIMITS, maxSimultaneousVisits: 3 }),
    save: jest.fn(),
  };
  const app = createApp({ pricesAndLimitsStore } as unknown as AppDependencies);
  return { app, pricesAndLimitsStore };
}

describe('GET /tariffs', () => {
  it('answers 200 without a session, not to be cached', async () => {
    const response = await request(setup().app).get('/tariffs');

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(Object.keys(response.body)).toEqual(['tariffs', 'groupLimits']);
    expect(response.body.tariffs.map(({ tariff }: { tariff: string }) => tariff)).toEqual([
      'full',
      'reduced',
      'youth',
      'school',
      'childUnder7',
      'disability',
    ]);
    expect(response.body.tariffs[0]).toEqual({ tariff: 'full', ticketPrice: 700, guideFee: 500 });
    expect(response.body.groupLimits).toEqual({ min: 4, max: 16 });
  });

  it('answers 500 with a code only when the prices cannot be read', async () => {
    const { app, pricesAndLimitsStore } = setup();
    pricesAndLimitsStore.get.mockRejectedValue(new Error('relation "prices_and_limits" does not exist'));

    const response = await request(app).get('/tariffs');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR' });
  });

  it('is described in the documentation with all its answers', () => {
    expect(Object.keys(openApiDocument.paths['/tariffs'].get.responses).sort()).toEqual(['200', '500']);
  });
});
