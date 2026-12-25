import type { Pool } from 'pg';
import { INITIAL_PRICES_AND_LIMITS, type PricesAndLimits } from '../../../domain/pricesAndLimits';
import type { PricesAndLimitsStore } from '../../../ports/pricesAndLimitsStore';

const SAVE = `
  INSERT INTO prices_and_limits (id, configuration) VALUES (true, $1)
  ON CONFLICT (id) DO UPDATE SET configuration = excluded.configuration`;

export function createPostgresPricesAndLimitsStore(pool: Pick<Pool, 'query'>): PricesAndLimitsStore {
  return {
    get: async () => {
      const { rows } = await pool.query<{ configuration: PricesAndLimits }>(
        'SELECT configuration FROM prices_and_limits',
      );
      return rows[0]?.configuration ?? INITIAL_PRICES_AND_LIMITS;
    },

    save: async (configuration) => {
      await pool.query(SAVE, [JSON.stringify(configuration)]);
    },
  };
}
