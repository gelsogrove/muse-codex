import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { cancelBooking, fetchBooking, type BookingDetail, type CancelResult } from '../../../api/adminBookings';
import { bookingPdf } from '../../../../../backend/src/shared/bookingPdf';
import { saveFile } from '../../booking/saveFile';
import shared from '../AdminPage.module.scss';
import controls from '../controls.module.scss';
import { UNAVAILABLE_MESSAGE } from '../messages';
import screen from '../screen.module.scss';
import styles from './BookingCard.module.scss';
import { canBeCancelled, ERASED, guideText, longDay } from './bookingsText';
import { ConfirmDialog } from './ConfirmDialog';
import { DetailBox } from './DetailBox';
import { PaymentBox } from './PaymentBox';

const CANCEL_PROBLEMS = {
  unavailable: 'Non sappiamo se la prenotazione è stata cancellata. Riprova.',
  started: 'La visita è già cominciata: non si può più cancellare.',
  'not-found': 'Prenotazione non trovata.',
};

interface BookingCardProps {
  id: number;
  /** Only just after the booking is made. */
  saved?: { changesLost: boolean };
  /** Only just after the booking is changed. */
  changed?: boolean;
  onEdit?: (booking: BookingDetail) => void;
  /** With the day of a booking just made: it is not always the day written last in the form. */
  onBack: (bookedDay?: string) => void;
  onExpired: () => void;
}

/** One booking: the visit, who booked it, what was paid and the QR code to download. */
export function BookingCard({ id, saved, changed, onEdit, onBack, onExpired }: BookingCardProps) {
  const [result, setResult] = useState<BookingDetail | 'not-found' | 'unavailable' | null>(null);
  // Null until the PDF is asked for.
  const [downloaded, setDownloaded] = useState<boolean | null>(null);

  const [asking, setAsking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  // Null until a cancellation is answered.
  const [cancellation, setCancellation] = useState<Exclude<CancelResult, 'expired'> | null>(null);
  // Known at once, unlike the state: a second press must find it already set.
  const working = useRef(false);
  const title = useRef<HTMLHeadingElement | null>(null);

  // The title appears with the answer, and takes the focus of the button that has left the page.
  const focusTitle = useCallback((element: HTMLHeadingElement | null) => {
    title.current = element;
    element?.focus();
  }, []);

  // The button that asked for it has left the page.
  useEffect(() => {
    if (cancellation === 'ok') {
      title.current?.focus();
    }
  }, [cancellation]);

  useEffect(() => {
    async function load() {
      const answer = await fetchBooking(id);
      if (answer.status === 'expired') {
        onExpired();
      } else {
        setResult(answer.status === 'ok' ? answer.data : answer.status);
      }
    }
    void load();
  }, [id, onExpired]);

  const booking = typeof result === 'object' ? result : null;

  function download({ id, day, start, language, participants, guide, code }: BookingDetail) {
    // Removed first, so that the same message is announced again.
    flushSync(() => setDownloaded(null));
    try {
      // Only the first name of the guide: the file is passed around.
      const guideName = guide?.firstName ?? null;
      // Always in Italian: the language of the page of the visitor is not kept.
      const { fileName, content } = bookingPdf('it', { day, start, language, participants, guideName, code });
      // With the number of the booking: the museum must not send the file of another one of the same day.
      saveFile(fileName.replace(/\.pdf$/, `-${id}.pdf`), content);
      setDownloaded(true);
    } catch {
      setDownloaded(false);
    }
  }

  async function cancel(booking: BookingDetail) {
    working.current = true;
    setCancelling(true);
    // Removed first, so that the same message is announced again.
    setCancellation(null);
    let result = await cancelBooking(id);
    let cancelled: BookingDetail = { ...booking, cancelled: true };
    // It may have been cancelled anyway: the PDF of a cancelled booking must not be given out.
    if (result === 'unavailable') {
      const answer = await fetchBooking(id);
      if (answer.status === 'expired') {
        result = 'expired';
      } else if (answer.status === 'ok' && answer.data.cancelled) {
        result = 'ok';
        cancelled = answer.data;
      }
    }
    working.current = false;
    setCancelling(false);
    if (result === 'expired') {
      onExpired();
      return;
    }
    if (result === 'ok') {
      setResult(cancelled);
    }
    setCancellation(result);
  }

  return (
    <>
      {/* There before the booking is read, so that the message is announced. */}
      {saved && (
        <div className={screen.status} role="status">
          {/* Said even when the booking cannot be read, or it could be made a second time. */}
          {result !== null && !booking?.cancelled && (
            <>
              <p className={shared.text}>
                Prenotazione salvata.
                {booking &&
                  (booking.contact.email
                    ? ' Il QR code parte anche per email. Può non arrivare: se serve, scarica il PDF.'
                    : ' Scarica il PDF con il QR code e dallo al gruppo.')}
              </p>
              {saved.changesLost && (
                <p className={shared.text}>La prenotazione era già stata salvata: le modifiche fatte dopo non ci sono.</p>
              )}
            </>
          )}
        </div>
      )}
      <div className={screen.header}>
        {result !== null && (
          <h2 className={screen.title} ref={focusTitle} tabIndex={-1}>
            {booking?.contact.name ? `Prenotazione di ${booking.contact.name}` : 'Prenotazione'}
          </h2>
        )}
        {/* Not while cancelling: the list would be read before the answer. */}
        <button
          className={`${controls.secondaryButton} ${styles.back}`}
          type="button"
          aria-disabled={cancelling}
          onClick={() => !working.current && onBack(saved && booking?.day)}
        >
          ‹ Torna all’elenco
        </button>
      </div>
      {/* Always there: some screen readers do not announce a region that appears already filled. */}
      <p className={screen.status} role="status">
        {result === null
          ? 'Caricamento della prenotazione…'
          : cancellation === 'ok'
            ? 'Prenotazione cancellata. Avvisa tu il gruppo: non parte nessuna email.'
            : downloaded
              ? 'PDF scaricato.'
              : changed &&
                'Modifiche salvate. Il QR code resta valido. Se serve, scarica il PDF aggiornato e dallo al gruppo.'}
      </p>
      {typeof result === 'string' && (
        <p className={shared.alert} role="alert">
          {result === 'not-found' ? 'Prenotazione non trovata.' : UNAVAILABLE_MESSAGE}
        </p>
      )}
      {booking && (
        <>
          {booking.cancelled && (
            <p className={styles.state}>
              <span className={controls.inactivePill}>Cancellata</span>
            </p>
          )}
          <div className={styles.columns}>
            <DetailBox
              title="Visita"
              details={[
                ['Giorno', longDay(booking.day)],
                ['Ora', booking.start],
                ['Persone', String(booking.participants)],
                ['Guida', guideText(booking)],
                ['Codice', booking.code],
              ]}
            />
            <DetailBox
              title="Referente"
              details={
                booking.contact.name
                  ? [
                      ['Nome', booking.contact.name],
                      ['Telefono', booking.contact.phone],
                      ['Email', booking.contact.email || 'Non indicata'],
                    ]
                  : [['Dati', ERASED.inDetail]]
              }
            />
          </div>
          <PaymentBox payment={booking.payment} />
          {!booking.cancelled && (
            <div className={styles.actions}>
              <button className={controls.primaryButton} type="button" onClick={() => download(booking)}>
                Scarica il PDF con il QR code
              </button>
              {onEdit && (
                <button
                  className={controls.secondaryButton}
                  type="button"
                  aria-disabled={cancelling}
                  onClick={() => !working.current && onEdit(booking)}
                >
                  Modifica
                </button>
              )}
              {canBeCancelled(booking, new Date()) && (
                // aria-disabled, not disabled: the focus stays on the button while cancelling.
                <button
                  className={controls.secondaryButton}
                  type="button"
                  aria-disabled={cancelling}
                  onClick={() => !working.current && setAsking(true)}
                >
                  Cancella prenotazione
                </button>
              )}
              {downloaded === false && (
                <p className={shared.alert} role="alert">
                  Non è stato possibile creare il PDF. Riprova.
                </p>
              )}
              {cancellation && cancellation !== 'ok' && (
                <p className={shared.alert} role="alert">
                  {CANCEL_PROBLEMS[cancellation]}
                </p>
              )}
            </div>
          )}
          {asking && (
            <ConfirmDialog
              question={`Cancellare la prenotazione di ${booking.contact.name}? Non si può annullare.`}
              onAnswer={(yes) => {
                setAsking(false);
                if (yes) {
                  void cancel(booking);
                }
              }}
            />
          )}
        </>
      )}
    </>
  );
}
