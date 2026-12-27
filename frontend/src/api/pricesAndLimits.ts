import { read, save, type Failure, type Loaded } from './http';

/** Amounts are in euro cents. */
export interface PriceList {
  full: number;
  reduced: number;
  youth: number;
  school: number;
  guideFee: number;
}

export interface PricesAndLimits {
  prices: PriceList;
  groupLimits: { min: number; max: number };
  /** Null: no limit. */
  maxSimultaneousVisits: number | null;
  /** The people a slot can take, with or without a guide. */
  slotCapacity: number;
}

const SAVE_ERRORS = {
  INVALID_GROUP_LIMITS: 'invalid-group-limits',
  INVALID_REQUEST: 'invalid-request',
} as const;

export type SaveResult = 'ok' | (typeof SAVE_ERRORS)[keyof typeof SAVE_ERRORS] | Failure;

const PATH = '/api/admin/prices-and-limits';

export function fetchPricesAndLimits(): Promise<Loaded<PricesAndLimits>> {
  return read<PricesAndLimits>(
    PATH,
    (body) =>
      typeof body.prices?.full === 'number' &&
      typeof body.groupLimits?.min === 'number' &&
      body.maxSimultaneousVisits !== undefined &&
      typeof body.slotCapacity === 'number',
  );
}

export function savePricesAndLimits(configuration: PricesAndLimits): Promise<SaveResult> {
  return save(PATH, configuration, SAVE_ERRORS);
}
