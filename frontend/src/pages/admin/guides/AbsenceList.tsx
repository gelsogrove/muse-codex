import { useRef } from 'react';
import controls from '../controls.module.scss';
import styles from './AbsenceList.module.scss';
import type { AbsenceRow } from './guideText';
import { LabelledInput } from '../LabelledInput';

// Years of four digits, as the server asks.
const FIRST_DAY = '1000-01-01';
const LAST_DAY = '9999-12-31';

interface AbsenceListProps {
  absences: AbsenceRow[];
  onChange: (absences: AbsenceRow[]) => void;
}

/** No form of its own: a row written is a row saved. */
export function AbsenceList({ absences, onChange }: AbsenceListProps) {
  const addButton = useRef<HTMLButtonElement>(null);

  function add() {
    const key = Math.max(-1, ...absences.map((absence) => absence.key)) + 1;
    onChange([...absences, { key, from: '', to: '' }]);
  }

  function change(key: number, changes: Partial<AbsenceRow>) {
    onChange(absences.map((absence) => (absence.key === key ? { ...absence, ...changes } : absence)));
  }

  function remove(key: number) {
    onChange(absences.filter((absence) => absence.key !== key));
    // The button used disappears: the focus goes to the one that stays.
    addButton.current?.focus();
  }

  return (
    <section className={controls.card} aria-labelledby="absences-title">
      <h3 className={controls.cardTitle} id="absences-title">
        Assenze
      </h3>
      {absences.length === 0 && <p>Nessuna assenza.</p>}
      {absences.map((absence, position) => (
        <div className={controls.row} key={absence.key} role="group" aria-label={`Assenza ${position + 1}`}>
          <LabelledInput
            label="Dal"
            type="date"
            required
            min={FIRST_DAY}
            max={LAST_DAY}
            value={absence.from}
            onChange={(event) => change(absence.key, { from: event.target.value })}
          />
          <LabelledInput
            label="Al"
            type="date"
            required
            min={absence.from || FIRST_DAY}
            max={LAST_DAY}
            value={absence.to}
            onChange={(event) => change(absence.key, { to: event.target.value })}
          />
          <button
            className={controls.iconButton}
            type="button"
            aria-label={`Togli l'assenza ${position + 1}`}
            onClick={() => remove(absence.key)}
          >
            ×
          </button>
        </div>
      ))}
      <button className={`${controls.secondaryButton} ${styles.add}`} type="button" ref={addButton} onClick={add}>
        + Aggiungi assenza
      </button>
    </section>
  );
}
