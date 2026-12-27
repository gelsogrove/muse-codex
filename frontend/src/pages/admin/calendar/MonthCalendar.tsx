import type { CalendarDay } from '../../../api/calendar';
import shared from '../AdminPage.module.scss';
import controls from '../controls.module.scss';
import { leadingBlanks, longDay, monthTitle } from './calendarText';
import styles from './MonthCalendar.module.scss';

interface MonthCalendarProps {
  /** 'YYYY-MM'. */
  month: string;
  /** The days of that month, or null while they are not known. */
  days: CalendarDay[] | null;
  error: string | null;
  onStep: (step: -1 | 1) => void;
  /** `open` is the state the day must take. */
  onToggle: (day: string, open: boolean) => void;
}

const WEEK = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

export function MonthCalendar({ month, days, error, onStep, onToggle }: MonthCalendarProps) {
  return (
    <section className={controls.card} aria-labelledby="month-title">
      <div className={styles.header}>
        <h3 className={styles.title} id="month-title" aria-live="polite">
          {monthTitle(month)}
        </h3>
        <button className={controls.iconButton} type="button" aria-label="Mese precedente" onClick={() => onStep(-1)}>
          ‹
        </button>
        <button className={controls.iconButton} type="button" aria-label="Mese successivo" onClick={() => onStep(1)}>
          ›
        </button>
      </div>
      <p className={styles.hint}>
        Tocca un giorno per aprirlo o chiuderlo. Barrato: chiuso. Un giorno che ha prenotazioni non si può chiudere.
      </p>
      {error && (
        <p className={shared.alert} role="alert">
          {error}
        </p>
      )}
      {!days && !error && <p role="status">Caricamento del mese…</p>}
      {days && (
        <div className={styles.grid}>
          {/* Screen readers have the weekday in the name of each day. */}
          {WEEK.map((letter, index) => (
            <span className={styles.weekday} key={index} aria-hidden="true">
              {letter}
            </span>
          ))}
          {Array.from({ length: leadingBlanks(month) }, (_, index) => (
            <span key={`blank-${index}`} />
          ))}
          {days.map(({ day, slots }) => {
            const open = slots.length > 0;
            return (
              <button
                key={day}
                className={open ? styles.open : styles.closed}
                type="button"
                aria-label={`${longDay(day)}, ${open ? 'aperto' : 'chiuso'}`}
                onClick={() => onToggle(day, !open)}
              >
                {Number(day.slice(8))}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
