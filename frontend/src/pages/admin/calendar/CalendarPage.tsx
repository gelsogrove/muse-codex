import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchCalendarDays,
  fetchCalendarSettings,
  saveCalendarSettings,
  setCalendarDayOpen,
  type CalendarDay,
  type CalendarSettings,
  type Failure,
  type Period,
  type SaveResult,
} from '../../../api/calendar';
import shared from '../AdminPage.module.scss';
import { EXPIRED_MESSAGE, UNAVAILABLE_MESSAGE } from '../messages';
import screen from '../screen.module.scss';
import { useUnsavedChanges } from '../useUnsavedChanges';
import controls from '../controls.module.scss';
import styles from './CalendarPage.module.scss';
import { currentMonth, longDay, shiftMonth } from './calendarText';
import { MonthCalendar } from './MonthCalendar';
import { PeriodForm } from './PeriodForm';
import { PeriodTable } from './PeriodTable';
import { SpecialClosures } from './SpecialClosures';

/** Without an answer the server may have saved the change anyway. */
const notConfirmedMessage = (day: string) =>
  `La modifica di ${longDay(day)} non è confermata: controlla nel calendario se il giorno è aperto o chiuso.`;

type SaveError = Exclude<SaveResult, 'ok' | 'expired'>;

const SAVE_MESSAGES: Record<SaveError, string> = {
  'invalid-periods':
    'Non è stato salvato niente. Controlla i periodi: ogni giorno dell’anno deve avere un solo periodo normale, e i periodi festivi non si sovrappongono.',
  'invalid-opening-hours':
    'Non è stato salvato niente. Controlla gli orari: mattina e pomeriggio devono essere in ordine, ogni visita dura 60 minuti e deve stare tutta nella mattina o nel pomeriggio, e tra due inizi servono almeno 60 minuti.',
  'invalid-request': 'Non è stato salvato niente. C’è un campo vuoto o non valido nei periodi o nelle chiusure.',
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

/** The "Aperture e orari" screen. It owns the data; only «Salva» and a touched day write them. */
export function CalendarPage() {
  const [settings, setSettings] = useState<CalendarSettings | null>(null);
  const [savedSettings, setSavedSettings] = useState<CalendarSettings | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [month, setMonth] = useState(() => currentMonth(new Date()));
  const [monthDays, setMonthDays] = useState<{ month: string; days: CalendarDay[] } | null>(null);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ index: number; isNew: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<SaveError | null>(null);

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

  // A touched day is saved at once: only periods and closures wait for «Salva».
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

  function change(changes: Partial<CalendarSettings>) {
    setSettings({ ...current, ...changes });
    setSaved(false);
  }

  function edit(index: number, button: HTMLButtonElement) {
    opener.current = button;
    setEditing({ index, isNew: false });
  }

  function addPeriod(button: HTMLButtonElement) {
    opener.current = button;
    setEditing({ index: current.periods.length, isNew: true });
    change({ periods: [...current.periods, EMPTY_PERIOD] });
  }

  function closeForm() {
    setEditing(null);
    opener.current?.focus();
  }

  function deletePeriod(position: number) {
    change({ periods: current.periods.filter((_, index) => index !== position) });
    setEditing(null);
    newButton.current?.focus();
  }

  async function toggleDay(day: string, open: boolean) {
    if (pendingDays.current.has(day)) {
      return;
    }
    pendingDays.current.add(day);
    setCalendarError(null);
    setSaved(false);
    const result = await setCalendarDayOpen(day, open);
    if (result === 'ok') {
      await loadMonth(shownMonth.current);
    } else if (result === 'expired') {
      setFailure('expired');
    } else if (await loadMonth(shownMonth.current)) {
      setCalendarError(notConfirmedMessage(day));
    }
    pendingDays.current.delete(day);
  }

  async function save() {
    if (saving) {
      return;
    }
    setSaving(true);
    setSaved(false);
    // Removed first, so that the same message is announced again.
    setSaveError(null);
    setCalendarError(null);
    const result = await saveCalendarSettings(current);
    setSaving(false);
    if (result === 'ok') {
      setSaved(true);
      setSavedSettings(current);
      await loadMonth(shownMonth.current);
    } else if (result === 'expired') {
      setFailure('expired');
    } else {
      setSaveError(result);
    }
  }

  function changeMonth(step: number) {
    setCalendarError(null);
    setMonth(shiftMonth(month, step));
  }

  const edited = editing && current.periods[editing.index];

  return (
    <div className={screen.screen}>
      <fieldset className={`${controls.plainFieldset} ${styles.content}`} disabled={saving}>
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
              change({ periods: current.periods.map((other, index) => (index === editing.index ? period : other)) })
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
            onChange={(specialClosures) => change({ specialClosures })}
          />
        </div>
      </fieldset>
      {saveError && (
        <p className={shared.alert} role="alert">
          {SAVE_MESSAGES[saveError]}
        </p>
      )}
      {/* Always there: some screen readers do not announce a region that appears already filled. */}
      <p className={screen.status} role="status">
        {saved && 'Modifiche salvate.'}
      </p>
      <div className={styles.footer}>
        {/* aria-disabled, not disabled: the focus stays on the button while saving. */}
        <button className={controls.primaryButton} type="button" aria-disabled={saving} onClick={() => void save()}>
          Salva
        </button>
        <p className={styles.note}>Le modifiche a periodi e chiusure speciali valgono dopo «Salva».</p>
      </div>
    </div>
  );
}
