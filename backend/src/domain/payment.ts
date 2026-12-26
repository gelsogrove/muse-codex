import type { BookingLine, Tariff } from './pricing';

/** Amounts are in euro cents, as saved in the booking. */
export interface TicketItem {
  tariff: Tariff;
  people: number;
  price: number;
  amount: number;
}

export interface GuideFeeItem {
  people: number;
  price: number;
  amount: number;
}

export interface PaymentItems {
  tickets: TicketItem[];
  /** Null without a guide. */
  guideFee: GuideFeeItem | null;
}

export interface Payment extends PaymentItems {
  status: 'paid';
  /** 'YYYY-MM-DD' in the time of Rossano; null if it was not recorded. */
  paidOn: string | null;
  total: number;
}

/** Children under 7 do not pay it. */
function guideFeeOf(lines: BookingLine[]): GuideFeeItem {
  const paying = lines.filter(({ tariff }) => tariff !== 'childUnder7');
  const people = paying.reduce((total, { participants }) => total + participants, 0);
  // The same fee on every paying line: it is one of the prices of the moment.
  const price = paying[0]?.guideFee ?? 0;
  return { people, price, amount: people * price };
}

/** What makes up the total of a booking. */
export function paymentItems(lines: BookingLine[], withGuide: boolean): PaymentItems {
  const tickets = lines
    .filter(({ participants }) => participants > 0)
    .map(({ tariff, participants, ticketPrice }) => ({
      tariff,
      people: participants,
      price: ticketPrice,
      amount: participants * ticketPrice,
    }));
  return { tickets, guideFee: withGuide ? guideFeeOf(lines) : null };
}
