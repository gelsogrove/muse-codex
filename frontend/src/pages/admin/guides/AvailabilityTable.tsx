import type { AvailableStart } from '../../../api/guides';
import { weekdayName } from '../calendar/calendarText';
import controls from '../controls.module.scss';
import table from '../table.module.scss';
import styles from './AvailabilityTable.module.scss';
import { WEEKDAYS } from './guideText';

interface AvailabilityTableProps {
  starts: string[];
  availability: AvailableStart[];
  onToggle: (weekday: number, start: string, available: boolean) => void;
}

/** 'lunedì' becomes 'Lun'. */
function shortName(weekday: number): string {
  const name = weekdayName(weekday);
  return name.charAt(0).toUpperCase() + name.slice(1, 3);
}

export function AvailabilityTable({ starts, availability, onToggle }: AvailabilityTableProps) {
  return (
    <section className={`${controls.card} ${table.scroll}`} aria-labelledby="availability-title">
      <h3 className={controls.cardTitle} id="availability-title">
        Disponibilità della settimana
      </h3>
      {starts.length === 0 ? (
        <p>Nessun orario nel calendario.</p>
      ) : (
        <table className={table.table} aria-labelledby="availability-title">
          <thead>
            <tr>
              <th scope="col">Orario</th>
              {WEEKDAYS.map((weekday) => (
                <th scope="col" key={weekday} aria-label={weekdayName(weekday)}>
                  {shortName(weekday)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {starts.map((start) => (
              <tr key={start}>
                <th scope="row">{start}</th>
                {WEEKDAYS.map((weekday) => (
                  <td key={weekday}>
                    <input
                      className={styles.box}
                      type="checkbox"
                      aria-label={`${weekdayName(weekday)} ${start}`}
                      checked={availability.some((other) => other.weekday === weekday && other.start === start)}
                      onChange={(event) => onToggle(weekday, start, event.target.checked)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
