import { read } from './http';

export type Tariff = 'full' | 'reduced' | 'youth' | 'school' | 'childUnder7' | 'disability';

/** Amounts are in euro cents. */
export interface TariffPrice {
  tariff: Tariff;
  ticketPrice: number;
  guideFee: number;
}

export interface TariffList {
  tariffs: TariffPrice[];
  groupLimits: { min: number; max: number };
}

export type LoadedTariffs = { status: 'ok'; data: TariffList } | { status: 'unavailable' };

export async function fetchTariffs(): Promise<LoadedTariffs> {
  const result = await read<TariffList>(
    '/api/tariffs',
    (body) =>
      Array.isArray(body?.tariffs) &&
      body.tariffs.length > 0 &&
      body.tariffs.every(({ ticketPrice, guideFee }) => Number.isInteger(ticketPrice) && Number.isInteger(guideFee)) &&
      Number.isInteger(body.groupLimits?.min) &&
      Number.isInteger(body.groupLimits?.max),
  );
  return result.status === 'ok' ? result : { status: 'unavailable' };
}
