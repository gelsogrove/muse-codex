import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchBookings, type BookingRow } from '../../../api/adminBookings';
import type { Failure } from '../../../api/http';
import shared from '../AdminPage.module.scss';
import { EXPIRED_MESSAGE } from '../messages';
import screen from '../screen.module.scss';
import { BookingCard } from './BookingCard';
import { BookingForm } from './BookingForm';
import { BookingList } from './BookingList';
import { isWholeDay, todayAtMuseum } from './bookingsText';

/** The "Prenotazioni" screen: the bookings of one day, or in its place one of them. */
export function BookingsPage() {
  const [firstDay] = useState(() => todayAtMuseum(new Date()));
  const [day, setDay] = useState(firstDay);
  // Kept apart from the day of the list: a controlled date field would empty while the year is written.
  const [typed, setTyped] = useState(day);
  // Null while the day is being read.
  const [rows, setRows] = useState<BookingRow[] | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  // Null shows the list, 'new' the form. `saved` is there only for a booking just made.
  const [open, setOpen] = useState<'new' | { id: number; saved?: { changesLost: boolean } } | null>(null);
  const lastRequest = useRef(0);
  // False until the list is left: opening the screen does not move the focus.
  const returned = useRef(false);

  const focusTitle = useCallback((title: HTMLHeadingElement | null) => {
    if (returned.current) {
      title?.focus();
    }
  }, []);

  const read = useCallback(async (wanted: string) => {
    lastRequest.current += 1;
    const request = lastRequest.current;
    const result = await fetchBookings(wanted);
    // A late answer must not replace a newer one.
    if (request !== lastRequest.current) {
      return;
    }
    if (result.status === 'ok') {
      setRows(result.data);
    } else {
      setFailure(result.status);
    }
  }, []);

  // The following days are read by `show`.
  useEffect(() => {
    void read(firstDay);
  }, [firstDay, read]);

  const expire = useCallback(() => setFailure('expired'), []);

  /** Reads the day, also when it is the one shown: after a failure it is the way to try again. */
  function show(wanted: string) {
    setDay(wanted);
    setTyped(wanted);
    setRows(null);
    setFailure(null);
    void read(wanted);
  }

  function type(value: string) {
    if (isWholeDay(value)) {
      show(value);
    } else {
      setTyped(value);
    }
  }

  function back(listDay = day) {
    returned.current = true;
    setOpen(null);
    show(listDay);
  }

  /** The booking is shown at once. Its day is kept for the way back, in case it cannot be read. */
  function showSaved(id: number, booked: string, changesLost: boolean) {
    setDay(booked);
    setOpen({ id, saved: { changesLost } });
  }

  if (failure === 'expired') {
    return (
      <p className={shared.alert} role="alert">
        {EXPIRED_MESSAGE}
      </p>
    );
  }

  return (
    <div className={screen.screen}>
      {open === null && (
        <BookingList
          day={day}
          typed={typed}
          rows={rows}
          unavailable={failure === 'unavailable'}
          titleRef={focusTitle}
          onShow={show}
          onType={type}
          onTypingEnd={() => setTyped(day)}
          onOpen={(id) => setOpen({ id })}
          onNew={() => setOpen('new')}
        />
      )}
      {open === 'new' && <BookingForm listDay={day} onSaved={showSaved} onBack={() => back()} onExpired={expire} />}
      {typeof open === 'object' && open && (
        <BookingCard id={open.id} saved={open.saved} onBack={back} onExpired={expire} />
      )}
    </div>
  );
}
