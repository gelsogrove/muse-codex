import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchCalendarDays,
  fetchCalendarSettings,
  saveCalendarSettings,
  setCalendarDayOpen,
  type Booked,
  type CalendarDay,
  type CalendarSettings,
  type Failure,
  type Period,
  type SaveResult,
} from '../../../api/calendar';
import shared from '../AdminPage.module.scss';
import { EXPIRED_MESSAGE, UNAVAILABLE_MESSAGE } from '../messages';
import screen from '../screen.module.scss';
import { capitalize } from '../../../../../backend/src/shared/capitalize';
import { useUnsavedChanges } from '../useUnsavedChanges';
import controls from '../controls.module.scss';
import styles from './CalendarPage.module.scss';
import { currentMonth, listedDays, longDay, shiftMonth } from './calendarText';
import { MonthCalendar } from './MonthCalendar';
import { PeriodForm } from './PeriodForm';
import { PeriodTable } from './PeriodTable';
import { SpecialClosures } from './SpecialClosures';

/** Without an answer the server may have saved the change anyway. */
const notConfirmedMessage = (day: string) =>
  `La modifica di ${longDay(day)} non è confermata: controlla nel calendario se il giorno è aperto o chiuso.`;

const MOVE_FIRST = 'Prima spostale o cancellale in «Prenotazioni».';

const notClosedMessage = (day: string) => `${capitalize(longDay(day))} non è stato chiuso: ha prenotazioni. ${MOVE_FIRST}`;

const leftOutMessage = (days: string[]) =>
  `Non è stato salvato niente. Resterebbero fuori le prenotazioni di questi giorni: ${listedDays(days)}. ${MOVE_FIRST}`;

const CLOSURES_NOT_CONFIRMED = 'La modifica alle chiusure speciali non è confermata';

type SaveError = Exclude<SaveResult, 'ok' | 'expired' | Booked>;

const SAVE_MESSAGES: Record<SaveError, string> = {
  'invalid-periods':
    'Non è stato salvato niente. Controlla i periodi: ogni giorno dell’anno deve avere un solo periodo normale, e i periodi festivi non si sovrappongono.',
  'invalid-opening-hours':
    'Non è stato salvato niente. Controlla gli orari: mattina e pomeriggio devono essere in ordine, ogni visita dura 60 minuti e deve stare tutta nella mattina o nel pomeriggio, e tra due inizi servono almeno 60 minuti.',
  'invalid-request': 'Non è stato salvato niente. C’è un campo vuoto o non valido nei periodi.',
  unavailable: `Salvataggio non confermato. ${UNAVAILABLE_MESSAGE}`,
};

const EMPTY_PERIOD: Period = {
  name: '',
  startsOn: '',
  endsOn: '',
  holidaysOnly: false,
  morning: { from: '', to: '' },
  afternoon: { from: '', to: '' },
  slotStarts: [],
  closedWeekday: null,
  closedWeekdayExceptMonth: null,
};

/** The "Aperture e orari" screen. Days and closures are saved at once, the periods by «Salva». */
export function CalendarPage() {
  const [settings, setSettings] = useState<CalendarSettings | null>(null);
  const [savedSettings, setSavedSettings] = useState<CalendarSettings | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [month, setMonth] = useState(() => currentMonth(new Date()));
  const [monthDays, setMonthDays] = useState<{ month: string; days: CalendarDay[] } | null>(null);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ index: number; isNew: boolean } | null>(null);
  const [saving, setSaving] = useState<'periods' | 'closures' | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [closuresError, setClosuresError] = useState<string | null>(null);

  const shownMonth = useRef(month);
  const lastRequest = useRef(0);
  const pendingDays = useRef(new Set<string>());
  const opener = useRef<HTMLButtonElement | null>(null);
  const newButton = useRef<HTMLButtonElement>(null);

  /** False only when the month could not be read and the screen says so. */
  const loadMonth = useCallback(async (wanted: string) => {
    lastRequest.current += 1;
    const request = lastRequest.current;
    const result = await fetchCalendarDays(wanted);
    // A late answer must not replace a newer one.
    if (request !== lastRequest.current) {
      return true;
    }
    if (result.status === 'ok') {
      setMonthDays({ month: wanted, days: result.data });
    } else if (result.status === 'expired') {
      setFailure('expired');
    } else {
      setMonthDays(null);
      setCalendarError(UNAVAILABLE_MESSAGE);
      return false;
    }
    return true;
  }, []);

  useEffect(() => {
    async function load() {
      const result = await fetchCalendarSettings();
      if (result.status === 'ok') {
        setSettings(result.data);
        setSavedSettings(result.data);
      } else {
        setFailure(result.status);
      }
    }
    void load();
  }, []);

  useEffect(() => {
    shownMonth.current = month;
    void loadMonth(month);
  }, [month, loadMonth]);

  // Days and closures are saved at once: only the periods wait for «Salva».
  useUnsavedChanges(!failure && JSON.stringify(settings) !== JSON.stringify(savedSettings));

  if (failure) {
    return (
      <p className={shared.alert} role="alert">
        {failure === 'expired' ? EXPIRED_MESSAGE : UNAVAILABLE_MESSAGE}
      </p>
    );
  }
  if (!settings) {
    return <p role="status">Caricamento…</p>;
  }

  const current = settings;

  function changePeriods(periods: Period[]) {
    setSettings({ ...current, periods });
    setSaved(null);
  }

  function keepClosures(specialClosures: string[]) {
    setSettings((settings) => settings && { ...settings, specialClosures });
    setSavedSettings((settings) => settings && { ...settings, specialClosures });
  }

  /** Changes only the closures: the periods being edited still wait for «Salva». */
  async function saveClosures(wanted: string[]) {
    setSaving('closures');
    setSaved(null);
    setClosuresError(null);
    setCalendarError(null);
    await sendClosures(wanted);
    setSaving(null);
    await loadMonth(shownMonth.current);
  }

  async function sendClosures(wanted: string[]) {
    // Read first: someone may have saved since the page was opened, and that must not be undone.
    const before = await fetchCalendarSettings();
    if (before.status !== 'ok') {
      failClosures(before.status, UNAVAILABLE_MESSAGE);
      return;
    }
    const removed = current.specialClosures.filter((closure) => !wanted.includes(closure));
    const added = wanted.filter((closure) => !current.specialClosures.includes(closure));
    const kept = before.data.specialClosures.filter((closure) => ![...removed, ...added].includes(closure));
    const specialClosures = [...kept, ...added];
    const result = await saveCalendarSettings({ ...before.data, specialClosures });
    if (result === 'ok') {
      keepClosures(specialClosures);
      setSaved('Chiusure speciali salvate.');
      return;
    }
    if (typeof result === 'object') {
      setClosuresError(leftOutMessage(result.days));
      return;
    }
    // Without an answer the server may have saved the change anyway: read the closures again.
    const after = result === 'expired' ? { status: result } : await fetchCalendarSettings();
    if (after.status === 'ok') {
      keepClosures(after.data.specialClosures);
      setClosuresError(`${CLOSURES_NOT_CONFIRMED}: controlla l’elenco.`);
    } else {
      failClosures(after.status, `${CLOSURES_NOT_CONFIRMED}. ${UNAVAILABLE_MESSAGE}`);
    }
  }

  function failClosures(reason: Failure, message: string) {
    if (reason === 'expired') {
      setFailure('expired');
    } else {
      setClosuresError(message);
    }
  }

  function edit(index: number, button: HTMLButtonElement) {
    opener.current = button;
    setEditing({ index, isNew: false });
  }

  function addPeriod(button: HTMLButtonElement) {
    opener.current = button;
    setEditing({ index: current.periods.length, isNew: true });
    changePeriods([...current.periods, EMPTY_PERIOD]);
  }

  function closeForm() {
    setEditing(null);
    opener.current?.focus();
  }

  function deletePeriod(position: number) {
    changePeriods(current.periods.filter((_, index) => index !== position));
    setEditing(null);
    newButton.current?.focus();
  }

  async function toggleDay(day: string, open: boolean) {
    if (pendingDays.current.has(day)) {
      return;
    }
    pendingDays.current.add(day);
    setCalendarError(null);
    setSaved(null);
    const result = await setCalendarDayOpen(day, open);
    if (result === 'ok') {
      await loadMonth(shownMonth.current);
    } else if (result === 'expired') {
      setFailure('expired');
    } else if (await loadMonth(shownMonth.current)) {
      setCalendarError(typeof result === 'object' ? notClosedMessage(day) : notConfirmedMessage(day));
    }
    pendingDays.current.delete(day);
  }

  async function save() {
    if (saving) {
      return;
    }
    setSaving('periods');
    setSaved(null);
    // Removed first, so that the same message is announced again.
    setSaveError(null);
    setCalendarError(null);
    const result = await saveCalendarSettings(current);
    setSaving(null);
    if (result === 'ok') {
      setSaved('Modifiche salvate.');
      setSavedSettings(current);
      await loadMonth(shownMonth.current);
    } else if (result === 'expired') {
      setFailure('expired');
    } else {
      setSaveError(typeof result === 'object' ? leftOutMessage(result.days) : SAVE_MESSAGES[result]);
    }
  }

  function changeMonth(step: number) {
    setCalendarError(null);
    setMonth(shiftMonth(month, step));
  }

  const edited = editing && current.periods[editing.index];

  return (
    <div className={screen.screen}>
      <fieldset className={`${controls.plainFieldset} ${styles.content}`} disabled={saving === 'periods'}>
        <div className={screen.header}>
          <h2 className={screen.title}>Calendario · aperture e orari</h2>
          <button
            className={controls.primaryButton}
            type="button"
            ref={newButton}
            onClick={(event) => addPeriod(event.currentTarget)}
          >
            + Nuovo periodo
          </button>
        </div>
        <PeriodTable periods={current.periods} onEdit={edit} />
        {editing && edited && (
          <PeriodForm
            key={editing.index}
            title={editing.isNew ? 'Nuovo periodo' : 'Modifica periodo'}
            period={edited}
            onChange={(period) =>
              changePeriods(current.periods.map((other, index) => (index === editing.index ? period : other)))
            }
            onDelete={() => deletePeriod(editing.index)}
            onClose={closeForm}
          />
        )}
        <div className={styles.cards}>
          <MonthCalendar
            month={month}
            days={monthDays?.month === month ? monthDays.days : null}
            error={calendarError}
            onStep={changeMonth}
            onToggle={(day, open) => void toggleDay(day, open)}
          />
          <SpecialClosures
            closures={current.specialClosures}
            busy={saving === 'closures'}
            error={closuresError}
            onChange={(specialClosures) => void saveClosures(specialClosures)}
          />
        </div>
      </fieldset>
      {saveError && (
        <p className={shared.alert} role="alert">
          {saveError}
        </p>
      )}
      {/* Always there: some screen readers do not announce a region that appears already filled. */}
      <p className={screen.status} role="status">
        {saved}
      </p>
      <div className={styles.footer}>
        {/* aria-disabled, not disabled: the focus stays on the button while saving. */}
        <button className={controls.primaryButton} type="button" aria-disabled={saving !== null} onClick={() => void save()}>
          Salva
        </button>
        <p className={styles.note}>Le modifiche ai periodi valgono dopo «Salva».</p>
      </div>
    </div>
  );
}
