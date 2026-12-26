import { BOOKING_CODE_PATTERN, newBookingCode } from './bookingCode';

/** A random source that gives these bytes, as many as asked. */
const bytes = (...values: number[]) => (size: number) => Buffer.from(values.slice(0, size));

describe('newBookingCode', () => {
  it('writes twelve symbols of the alphabet in three groups of four, one for each random byte', () => {
    expect(newBookingCode(bytes(0, 1, 9, 10, 17, 18, 19, 20, 21, 26, 27, 31))).toBe('019A-HJKM-NTVZ');
  });

  it('uses only the five low bits of a byte, so that no symbol is favoured', () => {
    expect(newBookingCode(bytes(32, 33, 63, 64, 95, 96, 127, 128, 159, 160, 255, 224))).toBe('01Z0-Z0Z0-Z0Z0');
  });

  it('makes a different code every time, always in the documented format', () => {
    const codes = Array.from({ length: 1000 }, () => newBookingCode());

    expect(new Set(codes).size).toBe(1000);
    expect(codes.filter((code) => !BOOKING_CODE_PATTERN.test(code))).toEqual([]);
  });
});
