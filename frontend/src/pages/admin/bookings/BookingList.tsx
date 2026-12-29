import { useId, type Ref } from 'react';
import type { BookingRow } from '../../../api/adminBookings';
import { money } from '../../../../../backend/src/shared/visitText';
import shared from '../AdminPage.module.scss';
import controls from '../controls.module.scss';
import { UNAVAILABLE_MESSAGE } from '../messages';
import screen from '../screen.module.scss';
import table from '../table.module.scss';
import styles from './BookingList.module.scss';
import { daySummary, ERASED, guideText, peoplePerStart, peopleText, shiftDay, todayAtMuseum } from './bookingsText';

interface BookingListProps {
  day: string;
  /** The text of the date field. */
  typed: string;
  /** Null while the day is being read. */
  rows: BookingRow[] | null;
  unavailable: boolean;
  titleRef: Ref<HTMLHeadingElement>;
  onShow: (day: string) => void;
  onType: (value: string) => void;
  onTypingEnd: () => void;
  onOpen: (id: number) => void;
  onNew: () => void;
}

export function BookingList(props: BookingListProps) {
  const { day, typed, rows, unavailable, titleRef, onShow, onType, onTypingEnd, onOpen, onNew } = props;
  const dayId = useId();
  const loading = !rows && !unavailable;
  const starts = rows ? peoplePerStart(rows) : [];

  return (
    <>
      <div className={screen.header}>
        <h2 className={screen.title} ref={titleRef} tabIndex={-1}>
          Prenotazioni
        </h2>
        <button className={controls.primaryButton} type="button" onClick={onNew}>
          + Nuova prenotazione
        </button>
      </div>
      <div className={controls.row}>
        <button
          className={controls.iconButton}
          type="button"
          aria-label="Giorno precedente"
          onClick={() => onShow(shiftDay(day, -1))}
        >
          ‹
        </button>
        <div className={controls.field}>
          <label className={controls.label} htmlFor={dayId}>
            Giorno
          </label>
          <input
            className={controls.input}
            id={dayId}
            type="date"
            value={typed}
            onChange={(event) => onType(event.target.value)}
            onBlur={onTypingEnd}
          />
        </div>
        <button
          className={controls.iconButton}
          type="button"
          aria-label="Giorno successivo"
          onClick={() => onShow(shiftDay(day, 1))}
        >
          ›
        </button>
        <button className={controls.secondaryButton} type="button" onClick={() => onShow(todayAtMuseum(new Date()))}>
          Oggi
        </button>
      </div>
      {/* Always there: some screen readers do not announce a region that appears already filled. */}
      <div className={screen.status} role="status">
        {loading && 'Caricamento delle prenotazioni…'}
        {rows && <p className={styles.summary}>{daySummary(day, rows)}</p>}
        {rows?.length === 0 && <p className={styles.summary}>Nessuna prenotazione per questo giorno.</p>}
      </div>
      {unavailable && (
        <p className={shared.alert} role="alert">
          {UNAVAILABLE_MESSAGE}
        </p>
      )}
      {rows && rows.length > 0 && (
        <>
          {/* Empty when every booking of the day is cancelled. */}
          {starts.length > 0 && (
            <ul className={styles.starts} aria-label="Persone per orario">
              {starts.map(({ start, people }) => (
                <li className={`${controls.card} ${styles.start}`} key={start}>
                  <span className={styles.time}>Ore {start}</span>
                  <span className={styles.people}>{peopleText(people)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className={`${controls.card} ${table.scroll}`}>
            <table className={table.table} aria-label="Prenotazioni">
              <thead>
                <tr>
                  <th scope="col">Ora</th>
                  <th scope="col">Referente</th>
                  <th scope="col">Persone</th>
                  <th scope="col">Guida</th>
                  <th scope="col">Totale</th>
                  <th scope="col">Ingresso</th>
                  <th scope="col" aria-label="Azioni" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr className={row.cancelled && styles.cancelled} key={row.id}>
                    <td>{row.start}</td>
                    <th scope="row">
                      {row.contactName || ERASED.name}
                      {row.cancelled && <span className={styles.state}> Cancellata</span>}
                    </th>
                    <td>{row.participants}</td>
                    <td>{guideText(row)}</td>
                    <td>{money('it', row.total)}</td>
                    <td>
                      {row.entered ? (
                        <span className={controls.activePill}>entrato</span>
                      ) : row.cancelled ? (
                        '—'
                      ) : (
                        <span className={controls.pendingPill}>da fare</span>
                      )}
                    </td>
                    <td>
                      <button
                        className={table.edit}
                        type="button"
                        aria-label={`Apri la prenotazione ${row.cancelled ? 'cancellata ' : ''}${row.contactName ? `di ${row.contactName}` : ERASED.inButtonLabel} delle ${row.start}`}
                        onClick={() => onOpen(row.id)}
                      >
                        Apri
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
