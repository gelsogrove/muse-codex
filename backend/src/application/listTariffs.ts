import { priceBooking, VISITOR_TARIFFS } from '../domain/pricing';
import type { PricesAndLimitsStore } from '../ports/pricesAndLimitsStore';

/** Public: what a visitor pays per person, and how big a group can be. */
export async function listTariffs(store: PricesAndLimitsStore) {
  const { prices, groupLimits } = await store.get();
  return {
    tariffs: priceBooking({}, prices)
      .filter(({ tariff }) => VISITOR_TARIFFS.includes(tariff))
      .map(({ tariff, ticketPrice, guideFee }) => ({ tariff, ticketPrice, guideFee })),
    groupLimits: { min: groupLimits.min, max: groupLimits.max },
  };
}
