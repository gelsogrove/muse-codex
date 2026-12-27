import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { createAdminBooking, type BookingOptions } from '../../../api/adminBookings';
import { languageName, money } from '../../../../../backend/src/shared/visitText';
import { nextRequest, priceSummary, type SentRequest, withoutHidden } from '../../booking/booking';
import shared from '../AdminPage.module.scss';
import controls from '../controls.module.scss';
import { LabelledInput } from '../LabelledInput';
import { LEAVE_FORM_QUESTION, UNAVAILABLE_MESSAGE } from '../messages';
import screen from '../screen.module.scss';
import { useUnsavedChanges } from '../useUnsavedChanges';
import styles from './BookingForm.module.scss';
import {
  emptyForm,
  formErrors,
  guideKey,
  isWritten,
  keepOffered,
  lostChoice,
  startingDay,
  toRequest,
  type FormField,
  type FormValues,
} from './formValues';
import { isWholeDay, peopleText, seatsText, todayAtMuseum } from './bookingsText';
import { ConfirmDialog } from './ConfirmDialog';
import { LabelledSelect } from './LabelledSelect';
import { PeopleCard } from './PeopleCard';
import { useBookingOptions } from './useBookingOptions';

const FIELD_ERRORS: Record<FormField, string> = {
  start: 'Scegli un orario.',
  name: 'Scrivi il nome.',
  phone: 'Scrivi un telefono: da 6 a 20 cifre e spazi, con un + facoltativo all’inizio.',
  email: 'Scrivi un indirizzo email valido, oppure lascia il campo vuoto.',
  people: 'Indica almeno una persona.',
};

const SLOT_LOST = 'L’orario scelto non è più disponibile. Scegline un altro.';
const NO_SEATS =
  'In questo orario non c’è posto per tutto il gruppo. Scegline un altro, o alza prima la capienza in «Prezzi e limiti».';
const GUIDE_LOST = 'La guida scelta non è più libera. Scegline un’altra o lascia «Senza guida».';

type Lost = ReturnType<typeof lostChoice>;

interface Form {
  values: FormValues;
  lost: Lost;
}

/** 'slot', 'seats' and 'guide' take the focus to their field, after a refusal of the server. */
type Problem = 'slot' | 'seats' | 'guide' | 'total' | 'rejected' | 'unknown';

const PROBLEMS: Record<'rejected' | 'unknown', string> = {
  rejected: 'Non è stato salvato niente: il server ha rifiutato i dati. Controlla i campi.',
  unknown:
    'Non sappiamo se la prenotazione è stata salvata. Premi di nuovo «Salva prenotazione»: non ne farà due.',
};

interface BookingFormProps {
  /** The day of the list, proposed for the booking. */
  listDay: string;
  onSaved: (id: number, day: string, changesLost: boolean) => void;
  onBack: () => void;
  onExpired: () => void;
}

/** A new booking, for who calls or writes to the museum. */
export function BookingForm({ listDay, onSaved, onBack, onExpired }: BookingFormProps) {
  const [today] = useState(() => todayAtMuseum(new Date()));
  // `lost` is the choice taken away, said next to its field until it is made again. It changes with the
  // values, so it is kept with them.
  const [{ values, lost }, setForm] = useState<Form>(() => ({
    values: emptyForm(startingDay(listDay, today)),
    lost: null,
  }));
  const [firstDay] = useState(values.day);
  // Kept apart from the day booked: a controlled date field would empty while the year is written.
  const [typed, setTyped] = useState(values.day);
  // True after a save is asked with something missing.
  const [pressed, setPressed] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [question, setQuestion] = useState<{ text: string; answer: (yes: boolean) => void } | null>(null);
  // Known at once, unlike the state: a second press must find it already set.
  const working = useRef(false);
  const lastRequest = useRef<SentRequest | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const startField = useRef<HTMLSelectElement>(null);
  const guideField = useRef<HTMLSelectElement>(null);

  const clearLost = useCallback(
    ({ slots }: BookingOptions) =>
      setForm(({ values, lost }) => {
        const kept = keepOffered(values, slots);
        return { values: kept, lost: lostChoice(values, kept) ?? lost };
      }),
    [],
  );
  const { loaded, failed, read } = useBookingOptions(firstDay, clearLost, onExpired);
  const options = loaded?.options;
  // The times and the guides are those of the day chosen, or none while it is read.
  const slots = loaded?.day === values.day ? loaded.options.slots : null;
  const guides = slots?.find(({ start }) => start === values.start)?.guides ?? [];
  const summary = priceSummary(values.participants, options?.tariffs ?? [], values.guide !== '');
  const errors = pressed ? formErrors(values) : [];
  const errorOf = (field: FormField) => (errors.includes(field) ? FIELD_ERRORS[field] : undefined);

  useUnsavedChanges(isWritten(values));

  useEffect(() => {
    title.current?.focus();
  }, []);

  useEffect(() => {
    if (problem === 'slot' || problem === 'seats') {
      startField.current?.focus();
    } else if (problem === 'guide') {
      guideField.current?.focus();
    }
  }, [problem]);

  /** Nothing changes while busy. The fields are not disabled, so the focus stays where it is. */
  function change(changes: Partial<FormValues>) {
    if (!working.current) {
      setForm(({ values, lost }) => ({
        values: { ...values, ...changes },
        // A new time clears the guide, so it answers for the guide too.
        lost: lost && lost in changes ? null : lost,
      }));
      setProblem(null);
    }
  }

  /** After a refusal of the server: cleared, said and reached with the focus. */
  function refuse(choice: 'start' | 'guide') {
    setForm(({ values }) => ({
      values: { ...values, guide: '', ...(choice === 'start' && { start: '' }) },
      lost: choice,
    }));
    setProblem(choice === 'start' ? 'slot' : 'guide');
  }

  function typeDay(value: string) {
    if (working.current) {
      return;
    }
    setTyped(value);
    if (isWholeDay(value)) {
      change({ day: value });
      void read(value);
    }
  }

  function ask(text: string) {
    return new Promise<boolean>((resolve) => {
      setQuestion({
        text,
        answer: (yes) => {
          setQuestion(null);
          resolve(yes);
        },
      });
    });
  }

  async function send(tariffs: BookingOptions['tariffs']) {
    const content = toRequest(values, tariffs);
    const request = nextRequest(lastRequest.current, content);
    lastRequest.current = request;
    const body = { requestId: request.id, ...content };
    let result = await createAdminBooking(body);
    if (result.status === 'GROUP_SIZE_OUT_OF_LIMITS') {
      const people = peopleText(summary.people);
      if (!(await ask(`Il gruppo è di ${people}, fuori dai limiti impostati. Salvare lo stesso?`))) {
        lastRequest.current = { ...request, pending: false };
        return;
      }
      result = await createAdminBooking({ ...body, confirmed: true });
    }
    if (result.status !== 'unknown') {
      lastRequest.current = { ...request, pending: false };
    }
    if (result.status === 'ok') {
      onSaved(result.id, content.day, result.alreadyMade && request.changed);
    } else if (result.status === 'expired') {
      onExpired();
    } else if (result.status === 'SLOT_NOT_AVAILABLE') {
      refuse('start');
      await read(content.day);
    } else if (result.status === 'NOT_ENOUGH_SEATS') {
      // The time stays, unless it is read again as full: a smaller group may still fit.
      setProblem('seats');
      await read(content.day);
    } else if (result.status === 'GUIDE_NOT_AVAILABLE') {
      // Day and time stay: the visit can be booked with another guide, or with none.
      refuse('guide');
      await read(content.day);
    } else if (result.status === 'TOTAL_CHANGED') {
      // Said once the new prices are here, with the new total.
      if (await read(content.day)) {
        setProblem('total');
      }
    } else {
      setProblem(result.status === 'unknown' ? 'unknown' : 'rejected');
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Not while the day is being read: its times are not known yet.
    if (working.current || !options || !slots) {
      return;
    }
    const [first] = formErrors(values);
    if (first) {
      setPressed(true);
      (event.currentTarget.elements.namedItem(first) as HTMLElement).focus();
      return;
    }
    working.current = true;
    setSending(true);
    // Removed first, so that the same message is announced again.
    setProblem(null);
    await send(options.tariffs);
    working.current = false;
    setSending(false);
  }

  function back() {
    if (!working.current && (!isWritten(values) || window.confirm(LEAVE_FORM_QUESTION))) {
      onBack();
    }
  }

  const contactField = (field: keyof FormValues['contact']) => ({
    name: field,
    error: errorOf(field),
    autoComplete: 'off',
    readOnly: sending,
    value: values.contact[field],
    onChange: (event: { target: { value: string } }) =>
      change({ contact: { ...values.contact, [field]: withoutHidden(event.target.value) } }),
  });

  return (
    <>
      <div className={screen.header}>
        <h2 className={screen.title} ref={title} tabIndex={-1}>
          Nuova prenotazione
        </h2>
        <button className={controls.secondaryButton} type="button" aria-disabled={sending} onClick={back}>
          ‹ Torna all’elenco
        </button>
      </div>
      {/* Always there: some screen readers do not announce a region that appears already filled. */}
      <p className={screen.status} role="status">
        {sending ? 'Salvataggio in corso…' : !slots && !failed && 'Caricamento degli orari…'}
      </p>
      {failed && (
        <div className={controls.row}>
          <p className={shared.alert} role="alert">
            {UNAVAILABLE_MESSAGE}
          </p>
          <button className={controls.secondaryButton} type="button" onClick={() => void read(values.day)}>
            Riprova
          </button>
        </div>
      )}
      {/* The messages are those of the page, not of the browser. */}
      <form className={screen.screen} noValidate onSubmit={(event) => void handleSubmit(event)} aria-busy={sending}>
        <div className={styles.columns}>
          <div className={controls.card}>
            <h3 className={controls.cardTitle}>Quando e con chi</h3>
            <LabelledInput
              label="Giorno"
              type="date"
              min={today}
              readOnly={sending}
              value={typed}
              onChange={(event) => typeDay(event.target.value)}
              onBlur={() => setTyped(values.day)}
            />
            <LabelledSelect
              label="Orario"
              name="start"
              ref={startField}
              error={problem === 'seats' ? NO_SEATS : lost === 'start' ? SLOT_LOST : errorOf('start')}
              value={values.start}
              // The guide goes with its time.
              onChange={(event) => change({ start: event.target.value, guide: '' })}
            >
              <option value="">Scegli un orario</option>
              {slots?.map(({ start, seatsLeft }) => (
                <option key={start} value={start} disabled={seatsLeft === 0}>
                  {start} · {seatsText(seatsLeft)}
                </option>
              ))}
            </LabelledSelect>
            {slots?.length === 0 && (
              <p className={shared.text}>
                Nessun orario: il museo è chiuso, oppure le visite di questo giorno sono già cominciate.
              </p>
            )}
            <LabelledSelect
              label="Guida"
              ref={guideField}
              error={lost === 'guide' ? GUIDE_LOST : undefined}
              value={values.guide}
              onChange={(event) => change({ guide: event.target.value })}
            >
              <option value="">Senza guida</option>
              {guides.map((guide) => (
                <option key={guideKey(guide)} value={guideKey(guide)}>
                  {guide.firstName} {guide.lastName} · {languageName('it', guide.language)}
                </option>
              ))}
            </LabelledSelect>
            <h3 className={controls.cardTitle}>Referente</h3>
            <LabelledInput label="Nome e cognome, o nome della scuola" maxLength={100} {...contactField('name')} />
            <LabelledInput label="Telefono" type="tel" maxLength={21} {...contactField('phone')} />
            <LabelledInput
              label="Email (facoltativa)"
              type="email"
              maxLength={254}
              hint="Se la scrivi, il QR code parte per email. Altrimenti scarichi il PDF e lo dai tu."
              {...contactField('email')}
            />
          </div>
          {options && (
            <PeopleCard
              tariffs={options.tariffs}
              groupLimits={options.groupLimits}
              participants={values.participants}
              guided={values.guide !== ''}
              error={errorOf('people')}
              readOnly={sending}
              onChange={(participants) => change({ participants })}
            />
          )}
        </div>
        {(problem === 'total' || problem === 'rejected' || problem === 'unknown') && (
          <p className={shared.alert} role="alert">
            {problem === 'total'
              ? `I prezzi sono cambiati: il totale ora è ${money('it', summary.totalCents)}. Controllalo e salva di nuovo.`
              : PROBLEMS[problem]}
          </p>
        )}
        <div className={styles.actions}>
          <p className={shared.text}>La prenotazione viene registrata come già pagata.</p>
          {/* aria-disabled, not disabled: the focus stays on the button while saving. */}
          <button className={controls.primaryButton} type="submit" aria-disabled={sending}>
            Salva prenotazione
          </button>
        </div>
      </form>
      {question && <ConfirmDialog question={question.text} onAnswer={question.answer} />}
    </>
  );
}
