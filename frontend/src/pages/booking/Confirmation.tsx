import { useState } from 'react';
import { flushSync } from 'react-dom';
import type { Booking } from '../../api/bookings';
import { useLanguage } from '../../i18n/LanguageContext';
import { bookingPdf } from '../../../../backend/src/shared/bookingPdf';
import styles from './Confirmation.module.scss';
import { Contacts } from './Contacts';
import { DetailList } from './DetailList';
import { QrCode } from './QrCode';
import { saveFile } from './saveFile';
import shared from './steps.module.scss';
import { useFocusOnMount } from './useFocusOnMount';
import { visitDetails } from '../../../../backend/src/shared/visitDetails';
import { money } from '../../../../backend/src/shared/visitText';

interface ConfirmationProps {
  booking: Booking;
  /** Only when the visitor is told to contact the museum: otherwise the contacts are in the PDF. */
  contacts: boolean;
}

/** What the server has booked. */
export function Confirmation({ booking, contacts }: ConfirmationProps) {
  const { language, t } = useLanguage();
  const heading = useFocusOnMount<HTMLHeadingElement>(true);
  // Null until the PDF is asked for.
  const [downloaded, setDownloaded] = useState<boolean | null>(null);

  function download() {
    // Removed first, so that the same message is announced again.
    flushSync(() => setDownloaded(null));
    try {
      const { fileName, content } = bookingPdf(language, booking);
      saveFile(fileName, content);
      setDownloaded(true);
    } catch {
      setDownloaded(false);
    }
  }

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
        <QrCode value={booking.code} label={t('confirmation.qrCode')} />
        <p className={styles.code}>{booking.code}</p>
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
      <div className={shared.actions}>
        <button type="button" className={shared.primary} onClick={download}>
          {t('confirmation.download')}
        </button>
        <p className={shared.status} role="status">
          {downloaded && t('confirmation.downloaded')}
        </p>
        {downloaded === false && (
          <p className={shared.alert} role="alert">
            {t('confirmation.downloadFailed')}
          </p>
        )}
      </div>
      <p className={shared.text}>{t('confirmation.show')}</p>
      <p className={shared.text}>{t('confirmation.email')}</p>
      {contacts && <Contacts title={t('confirmation.changes')} />}
    </div>
  );
}
