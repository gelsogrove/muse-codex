import { useEffect, useRef, useState } from 'react';
import { createBooking, type Booking, type Contact } from '../../api/bookings';
import { type BookableDays, fetchSlots } from '../../api/slots';
import { fetchTariffs, type TariffList } from '../../api/tariffs';
import { language, type Language } from '../../i18n/translate';
import { nextRequest, type Participants, priceSummary, type SentRequest } from './booking';

export type Step = 'when' | 'participants' | 'contact' | 'done';

/** Said on the step just reached. */
export type Notice = 'slotTaken' | 'limitsChanged' | 'changesNotIncluded';

export type PaymentProblem = 'totalChanged' | 'unknown' | 'rejected' | 'unavailable';

/** All the state of a booking and every call to the server. Nothing is kept outside the memory of the page. */
export function useBooking() {
  const [step, setStep] = useState<Step>('when');
  // False only on the page just opened: after that each step takes the focus.
  const [moved, setMoved] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [visitLanguage, setVisitLanguage] = useState<Language>(language);
  const [loaded, setLoaded] = useState<{ key: string; result: BookableDays } | null>(null);
  const [slotsRead, setSlotsRead] = useState(0);
  // Kept when the visit language changes.
  const [month, setMonth] = useState<string | null>(null);
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const [chosenSlot, setChosenSlot] = useState<{ day: string; start: string } | null>(null);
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

  const slotsKey = `${visitLanguage}/${slotsRead}`;
  useEffect(() => {
    // False once the language is left: a late answer must not replace the new one.
    let current = true;
    void fetchSlots(visitLanguage).then((result) => {
      if (current) {
        setLoaded({ key: slotsKey, result });
      }
    });
    return () => {
      current = false;
    };
  }, [visitLanguage, slotsKey]);

  const slots = loaded?.key === slotsKey ? loaded.result : null;
  const days = slots?.status === 'ok' ? slots.data : [];
  const openDays = new Map(days.filter(({ slots }) => slots.length > 0).map(({ day, slots }) => [day, slots]));
  const months = [...new Set(days.map(({ day }) => day.slice(0, 7)))];
  const [firstOpenDay] = openDays.keys();
  // Until the visitor chooses one, the calendar opens on the first month with visits.
  const shownMonth = firstOpenDay && month && months.includes(month) ? month : firstOpenDay?.slice(0, 7);
  const day = chosenDay && shownMonth && chosenDay.startsWith(shownMonth) && openDays.has(chosenDay) ? chosenDay : null;
  const times = day ? openDays.get(day)! : [];
  const slot = chosenSlot && chosenSlot.day === day && times.includes(chosenSlot.start) ? chosenSlot : null;
  const summary = priceSummary(participants, tariffList?.tariffs ?? []);

  function goTo(next: Step, nextNotice: Notice | null = null) {
    setStep(next);
    setMoved(true);
    setNotice(nextNotice);
    setProblem(null);
  }

  /** The prices already read stay shown until the new ones arrive, and if they do not. */
  async function readTariffs(): Promise<boolean> {
    setTariffsFailed(false);
    const result = await fetchTariffs();
    if (result.status === 'ok') {
      setTariffList(result.data);
      return true;
    }
    setTariffsFailed(true);
    return false;
  }

  async function send(chosen: { day: string; start: string }) {
    const content = {
      ...chosen,
      language: visitLanguage,
      participants: Object.fromEntries(Object.entries(participants).filter(([, count]) => count > 0)),
      contact,
      total: summary.totalCents,
    };
    const request = nextRequest(lastRequest.current, content);
    lastRequest.current = request;
    const result = await createBooking({ requestId: request.id, ...content });
    if (result.status !== 'unknown') {
      lastRequest.current = { ...request, pending: false };
    }
    if (result.status === 'ok') {
      setBooking(result.booking);
      goTo('done', result.alreadyMade && request.changed ? 'changesNotIncluded' : null);
    } else if (result.status === 'SLOT_NOT_AVAILABLE') {
      setChosenSlot(null);
      setSlotsRead((count) => count + 1);
      goTo('when', 'slotTaken');
    } else if (result.status === 'GROUP_SIZE_OUT_OF_LIMITS') {
      // With the old limits the visitor would only be sent round in circles.
      if (await readTariffs()) {
        goTo('participants', 'limitsChanged');
      } else {
        setProblem('unavailable');
      }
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
    notice,
    goTo,
    when: {
      visitLanguage,
      setVisitLanguage,
      slots,
      openDays,
      months,
      shownMonth,
      day,
      times,
      slot,
      setMonth,
      chooseDay(chosen: string) {
        setMonth(shownMonth ?? null);
        setChosenDay(chosen);
      },
      chooseTime: (start: string) => day && setChosenSlot({ day, start }),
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
