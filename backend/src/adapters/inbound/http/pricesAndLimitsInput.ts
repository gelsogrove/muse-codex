import type { PricesAndLimits } from '../../../domain/pricesAndLimits';
import { fieldsOf, isIntegerBetween } from './inputChecks';

/** 100 euro, in cents. */
export const MAX_PRICE = 10_000;
/** For the participants of a group and for the simultaneous visits. */
export const MAX_COUNT = 100;
/** People in a slot. */
export const MAX_CAPACITY = 999;

// -0 passes a check of the range, but it is a negative number.
const isPrice = (value: unknown): value is number => isIntegerBetween(value, 0, MAX_PRICE) && !Object.is(value, -0);

const isCount = (value: unknown): value is number => isIntegerBetween(value, 1, MAX_COUNT);

/** Copies only the known fields, so that nothing else is stored. */
export function parsePricesAndLimits(body: unknown): PricesAndLimits | undefined {
  const fields = fieldsOf(body);
  const { full, reduced, youth, school, guideFee } = fieldsOf(fields.prices);
  const { min, max } = fieldsOf(fields.groupLimits);
  const { maxSimultaneousVisits, slotCapacity } = fields;
  if (
    !isPrice(full) ||
    !isPrice(reduced) ||
    !isPrice(youth) ||
    !isPrice(school) ||
    !isPrice(guideFee) ||
    !isCount(min) ||
    !isCount(max) ||
    // Null removes the limit; a missing field must not.
    !(maxSimultaneousVisits === null || isCount(maxSimultaneousVisits)) ||
    !isIntegerBetween(slotCapacity, 1, MAX_CAPACITY)
  ) {
    return undefined;
  }
  return {
    prices: { full, reduced, youth, school, guideFee },
    groupLimits: { min, max },
    maxSimultaneousVisits,
    slotCapacity,
  };
}
