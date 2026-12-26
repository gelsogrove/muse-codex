import type { BookableSlot } from '../../api/slots';
import { useLanguage } from '../../i18n/LanguageContext';
import styles from './SlotList.module.scss';
import { clockTime, dayName } from '../../../../backend/src/shared/visitText';

interface SlotListProps {
  /** Whether there is a calendar to choose a day from. */
  choosing: boolean;
  day: string | null;
  slots: BookableSlot[];
  chosen: string | null;
  onChoose: (start: string) => void;
}

/** The entry times of the chosen day, one of which can be chosen. */
export function SlotList({ choosing, day, slots, chosen, onChoose }: SlotListProps) {
  const { language, t } = useLanguage();
  return (
    // Always in the page, so that screen readers announce the times of the day just chosen.
    <div className={styles.region} aria-live="polite">
      {day && (
        <div className={styles.slots}>
          <h3 className={styles.title}>{t('slots.title', { day: dayName(language, day) })}</h3>
          <ul className={styles.list}>
            {slots.map(({ start }) => (
              <li key={start}>
                <button
                  className={styles.time}
                  type="button"
                  aria-pressed={start === chosen}
                  onClick={() => onChoose(start)}
                >
                  {clockTime(language, start)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!day && choosing && <p className={styles.hint}>{t('slots.chooseDay')}</p>}
    </div>
  );
}
