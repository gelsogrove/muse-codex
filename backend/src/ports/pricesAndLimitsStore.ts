import type { PricesAndLimits } from '../domain/pricesAndLimits';

export interface PricesAndLimitsStore {
  /** The initial values until someone saves others. */
  get(): Promise<PricesAndLimits>;
  save(configuration: PricesAndLimits): Promise<void>;
}
