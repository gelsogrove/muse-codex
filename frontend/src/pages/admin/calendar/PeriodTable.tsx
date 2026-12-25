import type { Period } from '../../../api/calendar';
import controls from '../controls.module.scss';
import table from '../table.module.scss';
import { closedDayText, periodDates, startsText, timeRange } from './calendarText';
import styles from './PeriodTable.module.scss';

interface PeriodTableProps {
  periods: Period[];
  /** `opener` is the button used, where the focus goes back. */
  onEdit: (index: number, opener: HTMLButtonElement) => void;
}

export function PeriodTable({ periods, onEdit }: PeriodTableProps) {
  return (
    <div className={`${controls.card} ${table.scroll}`}>
      <table className={table.table} aria-label="Periodi">
        <thead>
          <tr>
            <th scope="col">Periodo</th>
            <th scope="col">Mattina</th>
            <th scope="col">Pomeriggio</th>
            <th scope="col">Inizi delle visite</th>
            <th scope="col">Chiuso il</th>
            <th scope="col" aria-label="Azioni" />
          </tr>
        </thead>
        <tbody>
          {periods.map((period, index) => (
            <tr key={index}>
              <th scope="row">
                {period.name || 'Senza nome'} · {periodDates(period.startsOn, period.endsOn)}
                {period.holidaysOnly && <span className={styles.holidays}>solo festivi</span>}
              </th>
              <td>{timeRange(period.morning)}</td>
              <td>{timeRange(period.afternoon)}</td>
              <td>{startsText(period.slotStarts)}</td>
              <td>{closedDayText(period)}</td>
              <td>
                <button
                  className={table.edit}
                  type="button"
                  aria-label={`Modifica ${period.name || 'il periodo senza nome'}`}
                  onClick={(event) => onEdit(index, event.currentTarget)}
                >
                  Modifica
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {periods.length === 0 && <p>Nessun periodo.</p>}
    </div>
  );
}
