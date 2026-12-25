import { useState } from 'react';
import { language, type Language, LANGUAGES, t } from '../../i18n/translate';
import { Contacts } from './Contacts';
import { SlotList } from './SlotList';
import styles from './steps.module.scss';
import type { useBooking } from './useBooking';
import { VisitCalendar } from './VisitCalendar';
import { languageName } from './visitText';
import own from './WhenStep.module.scss';

interface WhenStepProps {
  when: ReturnType<typeof useBooking>['when'];
  onContinue: () => void;
}

export function WhenStep({ when, onContinue }: WhenStepProps) {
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
      <div className={own.language}>
        <label className={own.label} htmlFor="visit-language">
          {t('booking.visitLanguage')}
        </label>
        <select
          className={own.select}
          id="visit-language"
          value={when.visitLanguage}
          onChange={(event) => when.setVisitLanguage(event.target.value as Language)}
        >
          {LANGUAGES.map((code) => (
            <option key={code} value={code}>
              {languageName(language, code)}
            </option>
          ))}
        </select>
      </div>
      {/* The regions are always there: some screen readers do not announce one that appears already filled. */}
      <p className={styles.status} role="status">
        {status()}
      </p>
      <div className={styles.errors} role="alert">
        {slots?.status === 'unavailable' && <p className={styles.alert}>{t('booking.unavailable')}</p>}
      </div>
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
    </div>
  );
}
