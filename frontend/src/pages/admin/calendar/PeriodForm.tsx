import { useEffect, useId, useRef } from 'react';
import type { Period } from '../../../api/calendar';
import controls from '../controls.module.scss';
import { monthName, weekdayName } from './calendarText';
import styles from './PeriodForm.module.scss';
import { YearlyDateSelect } from './YearlyDateSelect';

interface PeriodFormProps {
  title: string;
  period: Period;
  onChange: (period: Period) => void;
  onDelete: () => void;
  onClose: () => void;
}

/** Monday first, as in the calendar. */
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];

const HOURS = [
  ['morning', 'from', 'Mattina dalle'],
  ['morning', 'to', 'Mattina alle'],
  ['afternoon', 'from', 'Pomeriggio dalle'],
  ['afternoon', 'to', 'Pomeriggio alle'],
] as const;

/** Works directly on the period of the page: there is nothing to confirm here. */
export function PeriodForm({ title, period, onChange, onDelete, onClose }: PeriodFormProps) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const addStart = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  function change(changes: Partial<Period>) {
    onChange({ ...period, ...changes });
  }

  function removeStart(position: number) {
    change({ slotStarts: period.slotStarts.filter((_, index) => index !== position) });
    addStart.current?.focus();
  }

  return (
    <section className={controls.card} aria-labelledby={`${id}-title`}>
      <h3 className={controls.cardTitle} id={`${id}-title`} ref={heading} tabIndex={-1}>
        {title}
      </h3>
      <div className={controls.field}>
        <label className={controls.label} htmlFor={`${id}-name`}>
          Nome
        </label>
        <input
          className={controls.input}
          id={`${id}-name`}
          maxLength={100}
          value={period.name}
          onChange={(event) => change({ name: event.target.value })}
        />
      </div>
      <div className={controls.row}>
        <YearlyDateSelect legend="Dal" value={period.startsOn} onChange={(startsOn) => change({ startsOn })} />
        <YearlyDateSelect legend="Al" value={period.endsOn} onChange={(endsOn) => change({ endsOn })} />
      </div>
      <div className={styles.hours}>
        {HOURS.map(([part, edge, label]) => (
          <div className={controls.field} key={label}>
            <label className={controls.label} htmlFor={`${id}-${part}-${edge}`}>
              {label}
            </label>
            <input
              className={controls.input}
              id={`${id}-${part}-${edge}`}
              type="time"
              value={period[part][edge]}
              onChange={(event) => change({ [part]: { ...period[part], [edge]: event.target.value } })}
            />
          </div>
        ))}
      </div>
      <fieldset className={controls.plainFieldset}>
        <legend className={controls.legend}>Inizi delle visite</legend>
        <div className={controls.row}>
          {period.slotStarts.map((start, position) => (
            <div className={styles.start} key={position}>
              <input
                className={controls.input}
                type="time"
                aria-label={`Inizio ${position + 1}`}
                value={start}
                onChange={(event) =>
                  change({ slotStarts: period.slotStarts.map((other, index) => (index === position ? event.target.value : other)) })
                }
              />
              <button
                className={controls.iconButton}
                type="button"
                aria-label={`Togli l'inizio ${position + 1}`}
                onClick={() => removeStart(position)}
              >
                ×
              </button>
            </div>
          ))}
          <button
            className={controls.secondaryButton}
            type="button"
            ref={addStart}
            onClick={() => change({ slotStarts: [...period.slotStarts, ''] })}
          >
            + Aggiungi inizio
          </button>
        </div>
      </fieldset>
      <div className={controls.row}>
        <div className={controls.field}>
          <label className={controls.label} htmlFor={`${id}-weekday`}>
            Giorno di chiusura
          </label>
          <select
            className={controls.input}
            id={`${id}-weekday`}
            value={period.closedWeekday ?? ''}
            onChange={(event) => {
              const closedWeekday = event.target.value === '' ? null : Number(event.target.value);
              // Without a closing day there is no month to leave out.
              change(closedWeekday === null ? { closedWeekday, closedWeekdayExceptMonth: null } : { closedWeekday });
            }}
          >
            <option value="">Nessuno</option>
            {WEEKDAYS.map((day) => (
              <option key={day} value={day}>
                {weekdayName(day)}
              </option>
            ))}
          </select>
        </div>
        <div className={controls.field}>
          <label className={controls.label} htmlFor={`${id}-except`}>
            Tranne nel mese di
          </label>
          <select
            className={controls.input}
            id={`${id}-except`}
            disabled={period.closedWeekday === null}
            value={period.closedWeekdayExceptMonth ?? ''}
            onChange={(event) =>
              change({ closedWeekdayExceptMonth: event.target.value === '' ? null : Number(event.target.value) })
            }
          >
            <option value="">Nessun mese</option>
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index} value={index + 1}>
                {monthName(index + 1)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={period.holidaysOnly}
          onChange={(event) => change({ holidaysOnly: event.target.checked })}
        />
        Solo nei giorni festivi
      </label>
      <div className={controls.row}>
        <button className={controls.secondaryButton} type="button" onClick={onDelete}>
          Elimina
        </button>
        <button className={controls.secondaryButton} type="button" onClick={onClose}>
          Chiudi
        </button>
      </div>
    </section>
  );
}
