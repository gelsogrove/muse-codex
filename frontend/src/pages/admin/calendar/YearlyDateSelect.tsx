import { useId } from 'react';
import controls from '../controls.module.scss';
import { daysInMonth, monthName } from './calendarText';
import styles from './YearlyDateSelect.module.scss';

interface YearlyDateSelectProps {
  legend: string;
  /** 'MM-DD'; one of the two parts is empty until it is chosen. */
  value: string;
  onChange: (value: string) => void;
  /** The id of a message about the date. */
  describedBy?: string;
}

const twoDigits = (number: number) => String(number).padStart(2, '0');

export function YearlyDateSelect({ legend, value, onChange, describedBy }: YearlyDateSelectProps) {
  const id = useId();
  const [month = '', day = ''] = value.split('-');
  const days = month ? daysInMonth(Number(month)) : 31;

  function choose(nextMonth: string, nextDay: string) {
    // A day that the new month does not have must be chosen again.
    const kept = nextMonth && Number(nextDay) > daysInMonth(Number(nextMonth)) ? '' : nextDay;
    onChange(nextMonth || kept ? `${nextMonth}-${kept}` : '');
  }

  return (
    <fieldset className={styles.date} aria-describedby={describedBy}>
      <legend className={controls.legend}>{legend}</legend>
      <div className={controls.row}>
        <div className={controls.field}>
          <label className={controls.label} htmlFor={`${id}-day`}>
            Giorno
          </label>
          <select
            className={controls.input}
            id={`${id}-day`}
            value={day}
            onChange={(event) => choose(month, event.target.value)}
          >
            <option value="">-</option>
            {Array.from({ length: days }, (_, index) => (
              <option key={index} value={twoDigits(index + 1)}>
                {index + 1}
              </option>
            ))}
          </select>
        </div>
        <div className={controls.field}>
          <label className={controls.label} htmlFor={`${id}-month`}>
            Mese
          </label>
          <select
            className={controls.input}
            id={`${id}-month`}
            value={month}
            onChange={(event) => choose(event.target.value, day)}
          >
            <option value="">-</option>
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index} value={twoDigits(index + 1)}>
                {monthName(index + 1)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </fieldset>
  );
}
