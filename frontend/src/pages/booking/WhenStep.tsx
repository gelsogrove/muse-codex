import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { Contacts } from './Contacts';
import { GuideChoice } from './GuideChoice';
import { SlotList } from './SlotList';
import styles from './steps.module.scss';
import type { useBooking } from './useBooking';
import { VisitCalendar } from './VisitCalendar';

interface WhenStepProps {
  when: ReturnType<typeof useBooking>['when'];
  /** Of one person, in cents; null when not known. */
  guideFee: number | null;
  onContinue: () => void;
  onBack: () => void;
}

export function WhenStep({ when, guideFee, onContinue, onBack }: WhenStepProps) {
  const { t } = useLanguage();
  const { slots, openDays, months, shownMonth, day, slot } = when;
  const [pressed, setPressed] = useState(false);
  const index = months.indexOf(shownMonth ?? '');

  function status() {
    if (!slots) {
      return t('booking.loading');
    }
    return slots.status === 'ok' && !shownMonth ? t('booking.noVisits') : null;
  }

  return (
    <div className={styles.step}>
      {/* The regions are always there: some screen readers do not announce one that appears already filled. */}
      <p className={styles.status} role="status">
        {status()}
      </p>
      <div className={styles.errors} role="alert">
        {slots?.status === 'unavailable' && <p className={styles.alert}>{t('booking.unavailable')}</p>}
      </div>
      {when.failed && (
        <button className={styles.back} type="button" aria-disabled={!slots} onClick={() => slots && when.retry()}>
          {t('actions.retry')}
        </button>
      )}
      {shownMonth && (
        <VisitCalendar
          month={shownMonth}
          openDays={openDays}
          chosenDay={day}
          previousMonth={months[index - 1]}
          nextMonth={months[index + 1]}
          onMonth={when.setMonth}
          onChoose={when.chooseDay}
        />
      )}
      <SlotList
        choosing={Boolean(shownMonth)}
        day={day}
        slots={when.times}
        chosen={slot?.start ?? null}
        onChoose={when.chooseTime}
      />
      {slot && <GuideChoice guides={when.guides} chosen={when.guide} fee={guideFee} onChoose={when.chooseGuide} />}
      {shownMonth && (
        <div className={styles.actions}>
          <div className={styles.errors} role="alert">
            {pressed && !slot && <p className={styles.alert}>{t(day ? 'slots.missingTime' : 'slots.missingDay')}</p>}
          </div>
          <button
            className={styles.primary}
            type="button"
            onClick={() => (slot ? onContinue() : setPressed(true))}
          >
            {t('actions.continue')}
          </button>
        </div>
      )}
      {/* Only for who cannot find a visit here: everyone else books online. */}
      {slots && !shownMonth && <Contacts />}
      <button className={styles.back} type="button" onClick={onBack}>
        {t('actions.back')}
      </button>
    </div>
  );
}
