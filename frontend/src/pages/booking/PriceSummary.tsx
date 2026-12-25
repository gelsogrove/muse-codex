import { language, plural, t } from '../../i18n/translate';
import type { PriceSummary as Amounts } from './booking';
import styles from './PriceSummary.module.scss';
import { money } from './visitText';

/** What is paid for the tickets and for the guide, and in all. */
export function PriceSummary({ summary }: { summary: Amounts }) {
  const people = plural(language, summary.people, 'people.one', 'people.other');
  return (
    <div className={styles.summary}>
      <p className={styles.line}>
        <span>{plural(language, summary.payingPeople, 'price.tickets.one', 'price.tickets.other')}</span>
        <span>{money(language, summary.ticketsCents)}</span>
      </p>
      <p className={styles.line}>
        <span>
          {t('price.guide', { count: String(summary.guidedPeople), price: money(language, summary.guideFee) })}
        </span>
        <span>{money(language, summary.guideCents)}</span>
      </p>
      {/* Read again when the total changes. */}
      <p className={styles.total} aria-live="polite" aria-atomic="true">
        <span>{t('price.total', { people })}</span>
        <span>{money(language, summary.totalCents)}</span>
      </p>
    </div>
  );
}
