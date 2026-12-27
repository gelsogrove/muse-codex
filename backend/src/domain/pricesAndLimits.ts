import { type GroupLimits, INITIAL_GROUP_LIMITS } from './groupLimits';
import { INITIAL_PRICES, type PriceList } from './pricing';

export interface PricesAndLimits {
  prices: PriceList;
  groupLimits: GroupLimits;
  /** Null: only the free guides count. */
  maxSimultaneousVisits: number | null;
  /** People in the same slot, with and without a guide. */
  slotCapacity: number;
}

export const INITIAL_PRICES_AND_LIMITS: PricesAndLimits = {
  prices: INITIAL_PRICES,
  groupLimits: INITIAL_GROUP_LIMITS,
  maxSimultaneousVisits: null,
  slotCapacity: 50,
};
