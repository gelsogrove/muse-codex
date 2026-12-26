import { useId } from 'react';
import type { Payment } from '../../../api/adminBookings';
import { money } from '../../../../../backend/src/shared/visitText';
import shared from '../AdminPage.module.scss';
import controls from '../controls.module.scss';
import table from '../table.module.scss';
import { TARIFF_NAMES } from '../tariffNames';
import { paymentDay } from './bookingsText';
import styles from './PaymentBox.module.scss';

/** What was paid for a booking, at the prices of that day. Not an invoice. */
export function PaymentBox({ payment }: { payment: Payment }) {
  const titleId = useId();
  const { tickets, guideFee, total, paidOn } = payment;
  const lines = [
    ...tickets.map(({ tariff, people, price, amount }) => ({ name: TARIFF_NAMES[tariff], people, price, amount })),
    ...(guideFee ? [{ name: 'Quota guida', ...guideFee }] : []),
  ];

  return (
    <section className={`${controls.card} ${table.scroll}`} aria-labelledby={titleId}>
      <div className={styles.header}>
        <h3 className={controls.cardTitle} id={titleId}>
          Pagamento
        </h3>
        <span className={controls.activePill}>pagato</span>
      </div>
      <table className={table.table} aria-labelledby={titleId}>
        <thead>
          <tr>
            <th scope="col">Voce</th>
            <th scope="col">Persone</th>
            <th scope="col">Prezzo</th>
            <th scope="col">Importo</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(({ name, people, price, amount }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{people}</td>
              <td>{money('it', price)}</td>
              <td>{money('it', amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th className={styles.total} scope="row" colSpan={3}>
              Totale, IVA inclusa
            </th>
            <td className={styles.total}>{money('it', total)}</td>
          </tr>
        </tfoot>
      </table>
      <p className={shared.text}>{paidOn ? `Pagato il ${paymentDay(paidOn)}` : 'Data del pagamento non registrata'}</p>
    </section>
  );
}
