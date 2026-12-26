import { useLanguage } from '../../i18n/LanguageContext';
import { daysOfMonth, leadingBlanks } from '../../month';
import styles from './VisitCalendar.module.scss';
import { fullDay, monthTitle, weekdayInitials } from '../../../../backend/src/shared/visitText';

interface VisitCalendarProps {
  /** 'YYYY-MM'. */
  month: string;
  /** The days that can be chosen. */
  openDays: ReadonlyMap<string, unknown>;
  chosenDay: string | null;
  /** Missing at the first and at the last month. */
  previousMonth?: string;
  nextMonth?: string;
  onMonth: (month: string) => void;
  onChoose: (day: string) => void;
}

export function VisitCalendar({
  month,
  openDays,
  chosenDay,
  previousMonth,
  nextMonth,
  onMonth,
  onChoose,
}: VisitCalendarProps) {
  const { language, t } = useLanguage();
  // Not `disabled`: the focus must stay on the arrow that reaches the last month.
  const arrow = (target: string | undefined, label: string, symbol: string) => (
    <button
      className={styles.arrow}
      type="button"
      aria-label={label}
      aria-disabled={!target}
      onClick={() => target && onMonth(target)}
    >
      {symbol}
    </button>
  );

  return (
    <section className={styles.calendar} aria-labelledby="visit-month">
      <div className={styles.header}>
        {arrow(previousMonth, t('calendar.previousMonth'), '‹')}
        <h2 className={styles.month} id="visit-month" aria-live="polite">
          {monthTitle(language, month)}
        </h2>
        {arrow(nextMonth, t('calendar.nextMonth'), '›')}
      </div>
      <div className={styles.grid}>
        {/* Screen readers have the weekday in the name of each day. */}
        {weekdayInitials(language).map((initial, index) => (
          <span className={styles.weekday} key={index} aria-hidden="true">
            {initial}
          </span>
        ))}
        {Array.from({ length: leadingBlanks(month) }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {daysOfMonth(month).map((day) => {
          const open = openDays.has(day);
          const date = fullDay(language, day);
          return (
            <button
              key={day}
              className={open ? styles.open : styles.closed}
              type="button"
              disabled={!open}
              aria-pressed={open ? day === chosenDay : undefined}
              aria-label={open ? date : t('calendar.noVisitsDay', { day: date })}
              onClick={() => onChoose(day)}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
    </section>
  );
}
