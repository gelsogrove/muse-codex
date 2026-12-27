import { useCallback, useEffect, useRef, useState } from 'react';
import { createBooking, type Booking, type Contact } from '../../api/bookings';
import type { Language } from '../../api/guides';
import { type BookableDays, fetchSlots, type SlotGuide } from '../../api/slots';
import { fetchTariffs, type TariffList } from '../../api/tariffs';
import { nextRequest, type Participants, priceSummary, type SentRequest, visitChoice } from './booking';
import type { Who } from './WhoStep';

/** 'who' is the question before the three steps, 'groups' what schools and large groups get instead. */
export type Step = 'who' | 'groups' | 'when' | 'participants' | 'contact' | 'done';

/** Said on the step just reached. */
export type Notice = 'slotTaken' | 'notEnoughSeats' | 'guideTaken' | 'limitsChanged' | 'changesNotIncluded';

export type PaymentProblem = 'totalChanged' | 'cancelled' | 'unknown' | 'rejected' | 'unavailable';

/** The visit being booked, with or without a guide. */
interface Visit {
  day: string;
  start: string;
  guide: SlotGuide | null;
}

/** All the state of a booking and every call to the server. Nothing is kept outside the memory of the page. */
export function useBooking(pageLanguage: Language) {
  const [step, setStep] = useState<Step>('who');
  const [who, setWho] = useState<Who>('visitor');
  // False only on the page just opened: after that each step takes the focus.
  const [moved, setMoved] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loaded, setLoaded] = useState<{ read: number; result: BookableDays } | null>(null);
  const [slotsRead, setSlotsRead] = useState(0);
  // Times read at last after a failure: the button that asked for them is gone.
  const [recoveries, setRecoveries] = useState(0);
  const retrying = useRef(false);
  const [month, setMonth] = useState<string | null>(null);
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const [chosenVisit, setChosenVisit] = useState<Visit | null>(null);
  const [participants, setParticipants] = useState<Participants>({});
  const [contact, setContact] = useState<Contact>({ name: '', email: '', phone: '' });
  const [tariffList, setTariffList] = useState<TariffList | null>(null);
  const [tariffsFailed, setTariffsFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<PaymentProblem | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  // Known at once, unlike the state: a second press must find it already set.
  const busy = useRef(false);
  const lastRequest = useRef<SentRequest | null>(null);

  /** The prices already read stay shown until the new ones arrive, and if they do not. */
  const readTariffs = useCallback(async (): Promise<boolean> => {
    setTariffsFailed(false);
    const result = await fetchTariffs();
    if (result.status === 'ok') {
      setTariffList(result.data);
      return true;
    }
    setTariffsFailed(true);
    return false;
  }, []);

  // Read at once: the first step already says what a guide costs.
  useEffect(() => {
    void readTariffs();
  }, [readTariffs]);

  // Once when the page opens, then only when asked again.
  useEffect(() => {
    let current = true;
    void fetchSlots().then((result) => {
      if (current) {
        setLoaded({ read: slotsRead, result });
        if (retrying.current && result.status === 'ok') {
          retrying.current = false;
          setRecoveries((count) => count + 1);
        }
      }
    });
    return () => {
      current = false;
    };
  }, [slotsRead]);

  const readSlots = () => setSlotsRead((count) => count + 1);
  const slots = loaded?.read === slotsRead ? loaded.result : null;
  const days = slots?.status === 'ok' ? slots.data : [];
  const openDays = new Map(days.filter(({ slots }) => slots.length > 0).map(({ day, slots }) => [day, slots]));
  const months = [...new Set(days.map(({ day }) => day.slice(0, 7)))];
  const [firstOpenDay] = openDays.keys();
  // Until the visitor chooses one, the calendar opens on the first month with visits.
  const shownMonth = firstOpenDay && month && months.includes(month) ? month : firstOpenDay?.slice(0, 7);
  const day = chosenDay && shownMonth && chosenDay.startsWith(shownMonth) && openDays.has(chosenDay) ? chosenDay : null;
  const times = day ? openDays.get(day)! : [];
  // Only a time and a guide of those shown now can be chosen.
  const time = chosenVisit?.day === day ? times.find(({ start }) => start === chosenVisit.start) : undefined;
  const slot = chosenVisit && time ? chosenVisit : null;
  const guides = time?.guides ?? [];
  const guide =
    guides.find(({ id, language }) => id === slot?.guide?.id && language === slot?.guide?.language) ?? null;
  const summary = priceSummary(participants, tariffList?.tariffs ?? [], guide !== null);

  function goTo(next: Step, nextNotice: Notice | null = null) {
    setStep(next);
    setMoved(true);
    setNotice(nextNotice);
    setProblem(null);
  }


  async function send({ day, start }: Visit) {
    const content = {
      day,
      start,
      ...visitChoice(guide, participants),
      contact,
      total: summary.totalCents,
    };
    const request = nextRequest(lastRequest.current, content);
    lastRequest.current = request;
    // Outside the content: changing language between two attempts changes nothing of the booking.
    const result = await createBooking({ requestId: request.id, ...content, pageLanguage });
    if (result.status !== 'unknown') {
      lastRequest.current = { ...request, pending: false };
    }
    if (result.status === 'ok') {
      setBooking(result.booking);
      goTo('done', result.alreadyMade && request.changed ? 'changesNotIncluded' : null);
    } else if (result.status === 'SLOT_NOT_AVAILABLE' || result.status === 'NOT_ENOUGH_SEATS') {
      setChosenVisit(null);
      readSlots();
      goTo('when', result.status === 'NOT_ENOUGH_SEATS' ? 'notEnoughSeats' : 'slotTaken');
    } else if (result.status === 'GUIDE_NOT_AVAILABLE') {
      // Day and time stay: the visit can be booked with another guide, or with none.
      setChosenVisit((visit) => visit && { ...visit, guide: null });
      readSlots();
      goTo('when', 'guideTaken');
    } else if (result.status === 'GROUP_SIZE_OUT_OF_LIMITS') {
      // With the old limits the visitor would only be sent round in circles.
      if (await readTariffs()) {
        goTo('participants', 'limitsChanged');
      } else {
        setProblem('unavailable');
      }
    } else if (result.status === 'BOOKING_CANCELLED') {
      // The id belongs to the cancelled booking for good: asking again is a new request.
      lastRequest.current = null;
      setProblem('cancelled');
    } else if (result.status === 'TOTAL_CHANGED') {
      setProblem((await readTariffs()) ? 'totalChanged' : 'unavailable');
    } else {
      setProblem(result.status);
    }
  }

  async function pay() {
    if (busy.current || !slot) {
      return;
    }
    busy.current = true;
    setSending(true);
    // Removed first, so that the same message is announced again.
    setProblem(null);
    await send(slot);
    busy.current = false;
    setSending(false);
  }

  return {
    step,
    moved,
    recoveries,
    notice,
    goTo,
    who,
    setWho,
    when: {
      slots,
      // Also while reading again: the button that asked for it stays where it is.
      failed: loaded?.result.status === 'unavailable',
      retry() {
        retrying.current = true;
        readSlots();
      },
      openDays,
      months,
      shownMonth,
      day,
      times,
      slot,
      /** Of the chosen time, when the server says it. */
      seatsLeft: time?.seatsLeft,
      setMonth,
      chooseDay(chosen: string) {
        setMonth(shownMonth ?? null);
        if (chosen !== chosenDay) {
          setChosenVisit(null);
        }
        setChosenDay(chosen);
      },
      guides,
      guide,
      chooseTime(start: string) {
        // The same time again keeps the guide already chosen.
        if (day && start !== slot?.start) {
          setChosenVisit({ day, start, guide: null });
        }
      },
      chooseGuide: (chosen: SlotGuide | null) => slot && setChosenVisit({ ...slot, guide: chosen }),
    },
    participants,
    setParticipants,
    contact,
    setContact,
    tariffList,
    tariffsFailed,
    readTariffs,
    summary,
    sending,
    problem,
    pay,
    booking,
  };
}
