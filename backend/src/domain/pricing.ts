export const TARIFFS = ['full', 'reduced', 'youth', 'school', 'childUnder7', 'disability'] as const;
export type Tariff = (typeof TARIFFS)[number];

/** What a visitor can book alone: schools call the museum, and the administrator books for them. */
export const VISITOR_TARIFFS: readonly Tariff[] = TARIFFS.filter((tariff) => tariff !== 'school');

/** Amounts are in euro cents. */
export interface PriceList {
  full: number;
  reduced: number;
  youth: number;
  school: number;
  guideFee: number;
}

export const INITIAL_PRICES: PriceList = {
  full: 700,
  reduced: 500,
  youth: 400,
  school: 300,
  guideFee: 500,
};

export type Participants = Partial<Record<Tariff, number>>;

/** Unit prices are copied when the booking is made. */
export interface BookingLine {
  tariff: Tariff;
  participants: number;
  ticketPrice: number;
  guideFee: number;
}

export function priceBooking(participants: Participants, prices: PriceList): BookingLine[] {
  return TARIFFS.map((tariff) => ({
    tariff,
    participants: participants[tariff] ?? 0,
    // Free tariffs have no entry in the price list.
    ticketPrice: tariff === 'childUnder7' || tariff === 'disability' ? 0 : prices[tariff],
    guideFee: tariff === 'childUnder7' ? 0 : prices.guideFee,
  }));
}

/** Other people in a saved booking, which keeps the unit prices of every tariff. */
export function withParticipants(lines: BookingLine[], participants: Participants): BookingLine[] {
  return lines.map((line) => ({ ...line, participants: participants[line.tariff] ?? 0 }));
}

/** A line keeps the guide fee of the moment even without a guide: the total does not count it. */
export function bookingTotal(lines: BookingLine[], withGuide = true): number {
  return lines.reduce(
    (total, line) => total + line.participants * (line.ticketPrice + (withGuide ? line.guideFee : 0)),
    0,
  );
}
