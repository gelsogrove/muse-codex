import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createGuide, setGuideActive, updateGuide, type Guide, type Language } from '../../../api/guides';
import shared from '../AdminPage.module.scss';
import controls from '../controls.module.scss';
import screen from '../screen.module.scss';
import { useUnsavedChanges } from '../useUnsavedChanges';
import { AbsenceList } from './AbsenceList';
import { AvailabilityTable } from './AvailabilityTable';
import styles from './GuideForm.module.scss';
import { GuideState } from './GuideState';
import { LabelledInput } from './LabelledInput';
import { LANGUAGES, sameDetails, toDetails, toForm, withStart, type GuideForm as Values } from './guideText';

// The same rules of the server: the browser shows its message next to the field.
const NOT_BLANK = '.*\\S.*';
const PHONE = '(?=.*\\d)\\+?[\\d ]{6,20}';

const NO_LANGUAGE_MESSAGE = 'Scegli almeno una lingua.';
const REJECTED_MESSAGE = 'Non è stato salvato niente: il server ha rifiutato i dati. Controlla i campi.';
const UNCONFIRMED_MESSAGE =
  'Salvataggio non confermato: il servizio non risponde. I dati sono ancora qui, riprova più tardi.';
const MAYBE_CREATED_MESSAGE =
  'La guida potrebbe essere già stata creata: controlla nell’elenco prima di riprovare.';
const BACK_QUESTION = 'Ci sono modifiche non salvate. Tornare all’elenco e perderle?';

interface GuideFormProps {
  /** Null for a new guide. */
  guide: Guide | null;
  /** The starts of the visits, the rows of the availability. */
  starts: string[];
  onSaved: (confirmation: string) => Promise<void>;
  onBack: () => Promise<void>;
  onExpired: () => void;
  /** Reads the guides again, to know the state after a change not confirmed. */
  onReadGuides: () => Promise<Guide[] | undefined>;
}

export function GuideForm({ guide, starts, onSaved, onBack, onExpired, onReadGuides }: GuideFormProps) {
  const [saved, setSaved] = useState(() => toForm(guide));
  const [values, setValues] = useState(saved);
  const [active, setActive] = useState(guide?.active ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [languageError, setLanguageError] = useState(false);
  // Known at once, unlike the state: a second press must find it already set.
  const working = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const firstLanguage = useRef<HTMLInputElement>(null);

  const dirty = !sameDetails(values, saved);
  useUnsavedChanges(dirty);

  useEffect(() => {
    title.current?.focus();
  }, []);

  /** Nothing changes while busy. The fields are not disabled, so the focus stays where it is. */
  function change(changes: Partial<Values>) {
    if (!working.current) {
      setValues((current) => ({ ...current, ...changes }));
    }
  }

  function toggleLanguage(code: Language, spoken: boolean) {
    setLanguageError(false);
    change({
      languages: spoken ? [...values.languages, code] : values.languages.filter((other) => other !== code),
    });
  }

  async function run(task: () => Promise<void>) {
    if (working.current) {
      return;
    }
    working.current = true;
    setBusy(true);
    // Removed first, so that the same message is announced again.
    setError(null);
    await task();
    working.current = false;
    setBusy(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (values.languages.length === 0) {
      setLanguageError(true);
      firstLanguage.current?.focus();
      return;
    }
    void run(async () => {
      const details = toDetails(values);
      const result = guide ? await updateGuide(guide.id, details) : await createGuide(details);
      if (result === 'ok') {
        setSaved(values);
        await onSaved(guide ? 'Modifiche salvate.' : 'Guida creata.');
      } else if (result === 'expired') {
        onExpired();
      } else if (result === 'rejected') {
        setError(REJECTED_MESSAGE);
      } else {
        setError(guide ? UNCONFIRMED_MESSAGE : `${UNCONFIRMED_MESSAGE} ${MAYBE_CREATED_MESSAGE}`);
      }
    });
  }

  /** Saved at once: the changes not saved in the card stay where they are. */
  function changeState(id: number) {
    void run(async () => {
      const next = !active;
      const result = await setGuideActive(id, next);
      if (result === 'ok') {
        setActive(next);
      } else if (result === 'expired') {
        onExpired();
      } else {
        const found = (await onReadGuides())?.find((other) => other.id === id);
        if (found) {
          setActive(found.active);
        }
        const state = found ? `La guida risulta ${found.active ? 'attiva' : 'disattivata'}.` : 'Riprova più tardi.';
        setError(`Il cambio di stato non è confermato. ${state}`);
      }
    });
  }

  function back() {
    if (!working.current && (!dirty || window.confirm(BACK_QUESTION))) {
      void run(onBack);
    }
  }

  return (
    <>
      <div className={screen.header}>
        <h2 className={screen.title} ref={title} tabIndex={-1}>
          {guide ? `Modifica guida · ${guide.firstName} ${guide.lastName}` : 'Nuova guida'}
        </h2>
        <button className={controls.secondaryButton} type="button" aria-disabled={busy} onClick={back}>
          ‹ Torna all’elenco
        </button>
      </div>
      <form className={screen.screen} onSubmit={handleSubmit} aria-busy={busy}>
        <div className={controls.card}>
          <div className={styles.fields}>
            <LabelledInput
              label="Nome"
              autoComplete="off"
              required
              pattern={NOT_BLANK}
              title="Scrivi il nome"
              maxLength={100}
              readOnly={busy}
              value={values.firstName}
              onChange={(event) => change({ firstName: event.target.value })}
            />
            <LabelledInput
              label="Cognome"
              autoComplete="off"
              required
              pattern={NOT_BLANK}
              title="Scrivi il cognome"
              maxLength={100}
              readOnly={busy}
              value={values.lastName}
              onChange={(event) => change({ lastName: event.target.value })}
            />
            <LabelledInput
              label="Telefono"
              autoComplete="off"
              type="tel"
              pattern={PHONE}
              title="Da 6 a 20 cifre e spazi, con un + facoltativo all’inizio"
              readOnly={busy}
              value={values.phone}
              onChange={(event) => change({ phone: event.target.value })}
            />
            <LabelledInput
              label="Email"
              autoComplete="off"
              type="email"
              maxLength={254}
              readOnly={busy}
              value={values.email}
              onChange={(event) => change({ email: event.target.value })}
            />
          </div>
          <fieldset className={controls.plainFieldset} aria-describedby={languageError ? 'languages-error' : undefined}>
            <legend className={controls.legend}>Lingue parlate</legend>
            <div className={controls.row}>
              {LANGUAGES.map(({ code, name, flag }, position) => (
                <label className={styles.language} key={code}>
                  <input
                    type="checkbox"
                    ref={position === 0 ? firstLanguage : undefined}
                    checked={values.languages.includes(code)}
                    onChange={(event) => toggleLanguage(code, event.target.checked)}
                  />
                  <span aria-hidden="true">{flag}</span>
                  {name}
                </label>
              ))}
            </div>
            {languageError && (
              <p className={shared.alert} id="languages-error" role="alert">
                {NO_LANGUAGE_MESSAGE}
              </p>
            )}
          </fieldset>
          {guide && (
            <p className={shared.text}>
              Stato <GuideState active={active} />
            </p>
          )}
        </div>
        <AvailabilityTable
          starts={starts}
          availability={values.availability}
          onToggle={(weekday, start, available) =>
            change({ availability: withStart(values.availability, weekday, start, available) })
          }
        />
        <AbsenceList absences={values.absences} onChange={(absences) => change({ absences })} />
        {error && (
          <p className={shared.alert} role="alert">
            {error}
          </p>
        )}
        <div className={styles.actions}>
          {guide && (
            <button className={styles.danger} type="button" aria-disabled={busy} onClick={() => changeState(guide.id)}>
              {active ? 'Disattiva guida' : 'Riattiva guida'}
            </button>
          )}
          {/* aria-disabled, not disabled: the focus stays on the button while saving. */}
          <button className={`${controls.primaryButton} ${styles.save}`} type="submit" aria-disabled={busy}>
            Salva modifiche
          </button>
        </div>
      </form>
    </>
  );
}
