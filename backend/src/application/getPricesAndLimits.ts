import type { Admin } from '../domain/access';
import type { PricesAndLimits } from '../domain/pricesAndLimits';
import type { PricesAndLimitsStore } from '../ports/pricesAndLimitsStore';

export async function getPricesAndLimits(admin: Admin, store: PricesAndLimitsStore): Promise<PricesAndLimits> {
  return store.get();
}
