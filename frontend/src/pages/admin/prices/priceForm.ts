import type { PricesAndLimits } from '../../../api/pricesAndLimits';
import { capacityValue, countValue, priceCents, priceText } from './priceText';

/** What is written in the fields. */
export interface PriceForm {
  full: string;
  reduced: string;
  youth: string;
  school: string;
  guideFee: string;
  min: string;
  max: string;
  /** Empty: no limit. */
  visits: string;
  capacity: string;
}

export function toForm({ prices, groupLimits, maxSimultaneousVisits, slotCapacity }: PricesAndLimits): PriceForm {
  return {
    full: priceText(prices.full),
    reduced: priceText(prices.reduced),
    youth: priceText(prices.youth),
    school: priceText(prices.school),
    guideFee: priceText(prices.guideFee),
    min: String(groupLimits.min),
    max: String(groupLimits.max),
    visits: maxSimultaneousVisits === null ? '' : String(maxSimultaneousVisits),
    capacity: String(slotCapacity),
  };
}

/** Undefined when a field holds a value that is not allowed. */
export function toConfiguration(form: PriceForm): PricesAndLimits | undefined {
  const full = priceCents(form.full);
  const reduced = priceCents(form.reduced);
  const youth = priceCents(form.youth);
  const school = priceCents(form.school);
  const guideFee = priceCents(form.guideFee);
  const min = countValue(form.min);
  const max = countValue(form.max);
  const visits = form.visits === '' ? null : countValue(form.visits);
  const slotCapacity = capacityValue(form.capacity);
  if (
    full === undefined ||
    reduced === undefined ||
    youth === undefined ||
    school === undefined ||
    guideFee === undefined ||
    min === undefined ||
    max === undefined ||
    visits === undefined ||
    slotCapacity === undefined
  ) {
    return undefined;
  }
  return {
    prices: { full, reduced, youth, school, guideFee },
    groupLimits: { min, max },
    maxSimultaneousVisits: visits,
    slotCapacity,
  };
}
