import { useId } from 'react';
import type { AnyTariff, BookingOptions } from '../../../api/adminBookings';
import { money } from '../../../../../backend/src/shared/visitText';
import { parseCount, priceSummary } from '../../booking/booking';
import shared from '../AdminPage.module.scss';
import controls from '../controls.module.scss';
import table from '../table.module.scss';
import { TARIFF_NAMES } from '../tariffNames';
import type { FormValues } from './formValues';
import { differenceText, peopleText } from './bookingsText';
import styles from './PeopleCard.module.scss';

interface PeopleCardProps {
  tariffs: BookingOptions['tariffs'];
  groupLimits: BookingOptions['groupLimits'];
  participants: FormValues['participants'];
  guided: boolean;
  error?: string;
  readOnly: boolean;
  /** Only for a booking being changed: the total is then compared with this one. */
  previousTotal?: number;
  onChange: (participants: FormValues['participants']) => void;
}

/** How many people of each tariff, and what they pay. */
export function PeopleCard(props: PeopleCardProps) {
  const { tariffs, groupLimits, participants, guided, error, readOnly, previousTotal, onChange } = props;
  const id = useId();
  const summary = priceSummary(participants, tariffs, guided);
  // The minimum is for who takes a guide: without one, one person is enough.
  const min = guided ? groupLimits.min : 1;
  const inputId = (tariff: AnyTariff) => `${id}-${tariff}`;

  return (
    <section className={`${controls.card} ${table.scroll}`} aria-labelledby={id}>
      <h3 className={controls.cardTitle} id={id}>
        Quante persone
      </h3>
      <table className={`${table.table} ${styles.table}`} aria-labelledby={id}>
        <thead>
          <tr>
            <th scope="col">Tariffa</th>
            <th scope="col">Prezzo</th>
            <th scope="col">Persone</th>
          </tr>
        </thead>
        <tbody>
          {tariffs.map(({ tariff, ticketPrice }, position) => (
            <tr key={tariff}>
              <th scope="row">
                <label htmlFor={inputId(tariff)}>{TARIFF_NAMES[tariff]}</label>
              </th>
              <td>{ticketPrice ? money('it', ticketPrice) : 'Gratis'}</td>
              <td>
                <input
                  className={`${controls.input} ${styles.count}`}
                  id={inputId(tariff)}
                  // The first field is where the focus goes when nobody is indicated.
                  name={position === 0 ? 'people' : undefined}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-invalid={position === 0 && error ? true : undefined}
                  aria-describedby={position === 0 && error ? `${id}-error` : undefined}
                  readOnly={readOnly}
                  value={participants[tariff] ?? 0}
                  onFocus={(event) => event.target.select()}
                  onChange={(event) => onChange({ ...participants, [tariff]: parseCount(event.target.value) })}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {error && (
        <p className={shared.alert} id={`${id}-error`}>
          {error}
        </p>
      )}
      <p className={controls.hint}>
        Da {min} a {groupLimits.max} persone. Fuori da questi limiti chiederemo conferma.
      </p>
      <p className={styles.line}>
        <span>Biglietti</span>
        <span>{money('it', summary.ticketsCents)}</span>
      </p>
      {guided && (
        <p className={styles.line}>
          <span>
            Quota guida · {summary.guidedPeople} × {money('it', summary.guideFee)}
          </span>
          <span>{money('it', summary.guideCents)}</span>
        </p>
      )}
      {previousTotal !== undefined && (
        <p className={styles.line}>
          <span>Totale precedente</span>
          <span>{money('it', previousTotal)}</span>
        </p>
      )}
      {/* Read again when the total changes. */}
      <p className={`${styles.line} ${styles.total}`} aria-live="polite" aria-atomic="true">
        <span>
          {previousTotal === undefined
            ? `Totale, IVA inclusa · ${peopleText(summary.people)}`
            : 'Nuovo totale, IVA inclusa'}
        </span>
        <span>{money('it', summary.totalCents)}</span>
      </p>
      {previousTotal !== undefined && (
        <p className={styles.line} aria-live="polite" aria-atomic="true">
          <span>Differenza</span>
          <span>{differenceText(summary.totalCents - previousTotal)}</span>
        </p>
      )}
    </section>
  );
}
