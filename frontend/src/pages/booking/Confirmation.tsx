import type { Booking } from '../../api/bookings';
import { useLanguage } from '../../i18n/LanguageContext';
import styles from './Confirmation.module.scss';
import { Contacts } from './Contacts';
import { DetailList } from './DetailList';
import shared from './steps.module.scss';
import { useFocusOnMount } from './useFocusOnMount';
import { visitDetails } from './visitDetails';
import { money } from './visitText';

/** What the server has booked. */
export function Confirmation({ booking }: { booking: Booking }) {
  const { language, t } = useLanguage();
  const heading = useFocusOnMount<HTMLHeadingElement>(true);
  return (
    <div className={shared.step}>
      <div className={styles.header}>
        <span className={styles.check} aria-hidden="true">
          ✓
        </span>
        <h1 className={styles.title} ref={heading} tabIndex={-1}>
          {t('confirmation.title')}
        </h1>
      </div>
      <div className={styles.card}>
        <DetailList
          details={[
            ...visitDetails(language, {
              day: booking.day,
              start: booking.start,
              guideName: booking.guideName,
              visitLanguage: booking.language,
              people: booking.participants,
            }),
            [t('summary.totalPaid'), `${money(language, booking.total)} · ${t('price.vat')}`],
          ]}
        />
      </div>
      <p className={shared.text}>{t('confirmation.noEmail')}</p>
      <Contacts title={t('confirmation.changes')} />
    </div>
  );
}
