import { useId, useRef, useState, type FormEvent } from 'react';
import shared from '../AdminPage.module.scss';
import controls from '../controls.module.scss';
import { closureName, sortClosures } from './calendarText';
import styles from './SpecialClosures.module.scss';
import { YearlyDateSelect } from './YearlyDateSelect';

interface SpecialClosuresProps {
  /** 'MM-DD', or 'easter'. */
  closures: string[];
  /** A change is being saved: another one must wait. */
  busy?: boolean;
  /** What went wrong with the last change. */
  error?: string | null;
  onChange: (closures: string[]) => void;
}

export function SpecialClosures({ closures, busy = false, error = null, onChange }: SpecialClosuresProps) {
  const errorId = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);

  function toggleForm() {
    setAdding(!adding);
    setDate('');
    setDateError(null);
  }

  /** The buttons that had the focus disappear: it goes to the one that stays. */
  function focusAddButton() {
    addButton.current?.focus();
  }

  function add(closure: string) {
    if (busy) {
      return;
    }
    onChange([...closures, closure]);
    toggleForm();
    focusAddButton();
  }

  function remove(closure: string) {
    if (busy) {
      return;
    }
    onChange(closures.filter((other) => other !== closure));
    focusAddButton();
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!/^\d{2}-\d{2}$/.test(date)) {
      setDateError('Scegli il giorno e il mese.');
    } else if (closures.includes(date)) {
      // The server would refuse the whole configuration.
      setDateError('Questa data è già nell’elenco.');
    } else {
      add(date);
    }
  }

  return (
    <section className={controls.card} aria-labelledby="closures-title">
      <h3 className={controls.cardTitle} id="closures-title">
        Chiusure speciali
      </h3>
      {closures.length === 0 && <p>Nessuna chiusura speciale.</p>}
      <ul className={styles.list}>
        {sortClosures(closures).map((closure) => (
          <li className={styles.item} key={closure}>
            <span className={styles.name}>{closureName(closure)}</span>
            <span className={styles.badge}>chiuso</span>
            <button
              className={controls.iconButton}
              type="button"
              aria-label={`Togli la chiusura: ${closureName(closure)}`}
              // aria-disabled, not disabled: the focus is not lost while saving.
              aria-disabled={busy}
              onClick={() => remove(closure)}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p className={shared.alert} role="alert">
          {error}
        </p>
      )}
      <button
        className={controls.secondaryButton}
        type="button"
        ref={addButton}
        aria-expanded={adding}
        onClick={toggleForm}
      >
        + Aggiungi data
      </button>
      {adding && (
        <form className={controls.row} onSubmit={handleSubmit}>
          <YearlyDateSelect
            legend="Nuova chiusura"
            value={date}
            describedBy={dateError ? errorId : undefined}
            onChange={(value) => {
              setDate(value);
              setDateError(null);
            }}
          />
          <button className={controls.secondaryButton} type="submit" aria-disabled={busy}>
            Aggiungi
          </button>
          {!closures.includes('easter') && (
            <button
              className={controls.secondaryButton}
              type="button"
              aria-disabled={busy}
              onClick={() => add('easter')}
            >
              Aggiungi Pasqua
            </button>
          )}
          {dateError && (
            <p className={shared.alert} id={errorId} role="alert">
              {dateError}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
