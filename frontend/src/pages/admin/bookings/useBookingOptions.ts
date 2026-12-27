import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchBookingOptions, type BookingOptions } from '../../../api/adminBookings';

/** What can be booked, read again for each day. */
export function useBookingOptions(
  firstDay: string,
  onRead: (options: BookingOptions) => void,
  onExpired: () => void,
  /** The booking being changed, left out of what is taken. */
  booking?: number,
) {
  // The last read stays while another day is read: the prices do not depend on the day.
  const [loaded, setLoaded] = useState<{ day: string; options: BookingOptions } | null>(null);
  const [failed, setFailed] = useState(false);
  const lastRequest = useRef(0);

  /** False when the day could not be read. */
  const read = useCallback(
    async (day: string): Promise<boolean> => {
      lastRequest.current += 1;
      const request = lastRequest.current;
      setFailed(false);
      setLoaded((current) => current && { ...current, day: '' });
      const result = await (booking === undefined ? fetchBookingOptions(day) : fetchBookingOptions(day, booking));
      // A late answer must not replace a newer one.
      if (request !== lastRequest.current) {
        return false;
      }
      if (result.status === 'ok') {
        setLoaded({ day, options: result.data });
        onRead(result.data);
        return true;
      }
      if (result.status === 'expired') {
        onExpired();
      } else {
        setFailed(true);
      }
      return false;
    },
    [onRead, onExpired, booking],
  );

  useEffect(() => {
    void read(firstDay);
  }, [firstDay, read]);

  return { loaded, failed, read };
}
