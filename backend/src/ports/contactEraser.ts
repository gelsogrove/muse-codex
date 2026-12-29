/** Apart from the other ports: who reads or writes bookings cannot erase. */
export interface ContactEraser {
  /** Empties name, email and phone of the bookings of the visits before the day, cancelled ones included. */
  eraseBefore(day: string): Promise<number>;
}
