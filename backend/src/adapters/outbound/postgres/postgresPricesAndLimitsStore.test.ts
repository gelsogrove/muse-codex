import type { Pool } from 'pg';
import { INITIAL_PRICES_AND_LIMITS } from '../../../domain/pricesAndLimits';
import { createPostgresPricesAndLimitsStore } from './postgresPricesAndLimitsStore';

// A fake client: no unit test talks to a real database.
function fakePool(rows: object[] = []) {
  const query = jest.fn().mockResolvedValue({ rows });
  return { store: createPostgresPricesAndLimitsStore({ query } as unknown as Pool), query };
}

const sqlOf = (query: jest.Mock) => String(query.mock.calls[0][0]).replace(/\s+/g, ' ').trim();

describe('PostgreSQL prices and limits store', () => {
  it('returns the initial values when nothing was saved', async () => {
    const { store } = fakePool();

    await expect(store.get()).resolves.toEqual(INITIAL_PRICES_AND_LIMITS);
  });

  it('returns the saved values', async () => {
    const configuration = { ...INITIAL_PRICES_AND_LIMITS, maxSimultaneousVisits: 3 };
    const { store, query } = fakePool([{ configuration }]);

    await expect(store.get()).resolves.toEqual(configuration);
    expect(sqlOf(query)).toBe('SELECT configuration FROM prices_and_limits');
  });

  it('keeps one row, replaced by each save', async () => {
    const { store, query } = fakePool();

    await store.save(INITIAL_PRICES_AND_LIMITS);

    expect(sqlOf(query)).toBe(
      'INSERT INTO prices_and_limits (id, configuration) VALUES (true, $1) ' +
        'ON CONFLICT (id) DO UPDATE SET configuration = excluded.configuration',
    );
    expect(query.mock.calls[0][1]).toEqual([JSON.stringify(INITIAL_PRICES_AND_LIMITS)]);
  });
});
