import { language, t } from '../../i18n/translate';
import styles from './SlotList.module.scss';
import { clockTime, dayName } from './visitText';

interface SlotListProps {
  /** Whether there is a calendar to choose a day from. */
  choosing: boolean;
  day: string | null;
  slots: string[];
}

/** The times of the chosen day: only shown, booking online comes later. */
export function SlotList({ choosing, day, slots }: SlotListProps) {
  return (
    // Always in the page, so that screen readers announce the times of the day just chosen.
    <div className={styles.region} aria-live="polite">
      {day && (
        <div className={styles.slots}>
          <h3 className={styles.title}>{t('slots.title', { day: dayName(language, day) })}</h3>
          <ul className={styles.list}>
            {slots.map((slot) => (
              <li className={styles.slot} key={slot}>
                {clockTime(language, slot)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {!day && choosing && <p className={styles.hint}>{t('slots.chooseDay')}</p>}
    </div>
  );
}
