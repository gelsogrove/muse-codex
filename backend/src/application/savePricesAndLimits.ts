import type { Admin } from '../domain/access';
import { checkGroupLimits } from '../domain/groupLimits';
import type { PricesAndLimits } from '../domain/pricesAndLimits';
import type { PricesAndLimitsStore } from '../ports/pricesAndLimitsStore';

export async function savePricesAndLimits(
  admin: Admin,
  store: PricesAndLimitsStore,
  configuration: PricesAndLimits,
): Promise<void> {
  checkGroupLimits(configuration.groupLimits);
  await store.save(configuration);
}
