import { useEffect, useState } from 'react';
import { type BookableDays, fetchSlots } from '../../api/slots';
import { language, type Language, LANGUAGES, t } from '../../i18n/translate';
import styles from './BookingPage.module.scss';
import { Contacts } from './Contacts';
import { SlotList } from './SlotList';
import { VisitCalendar } from './VisitCalendar';
import { languageName } from './visitText';

/** The first page of the visitors: what can be booked, in the language chosen for the visit. */
export function BookingPage() {
  const [visitLanguage, setVisitLanguage] = useState<Language>(language);
  const [loaded, setLoaded] = useState<{ language: Language; result: BookableDays } | null>(null);
  // Kept when the visit language changes.
  const [month, setMonth] = useState<string | null>(null);
  const [chosenDay, setChosenDay] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('page.title');
  }, []);

  useEffect(() => {
    // False once the language is left: a late answer must not replace the new one.
    let current = true;
    void fetchSlots(visitLanguage).then((result) => {
      if (current) {
        setLoaded({ language: visitLanguage, result });
      }
    });
    return () => {
      current = false;
    };
  }, [visitLanguage]);

  const result = loaded?.language === visitLanguage ? loaded.result : null;
  const days = result?.status === 'ok' ? result.data : [];
  const openDays = new Map(days.filter(({ slots }) => slots.length > 0).map(({ day, slots }) => [day, slots]));
  const months = [...new Set(days.map(({ day }) => day.slice(0, 7)))];
  const [firstOpenDay] = openDays.keys();
  // Until the visitor chooses one, the calendar opens on the first month with visits.
  const shown = firstOpenDay && month && months.includes(month) ? month : firstOpenDay?.slice(0, 7);
  const index = months.indexOf(shown ?? '');
  const chosen = chosenDay && shown && chosenDay.startsWith(shown) && openDays.has(chosenDay) ? chosenDay : null;

  function status() {
    if (!result) {
      return t('booking.loading');
    }
    return result.status === 'ok' && !shown ? t('booking.noVisits') : null;
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.column}>
          <p className={styles.brand}>{t('museum.name')}</p>
          <p className={styles.city}>{t('museum.city')}</p>
        </div>
      </header>
      <main className={`${styles.column} ${styles.main}`}>
        <h1 className={styles.title}>{t('booking.title')}</h1>
        <div className={styles.language}>
          <label className={styles.label} htmlFor="visit-language">
            {t('booking.visitLanguage')}
          </label>
          <select
            className={styles.select}
            id="visit-language"
            value={visitLanguage}
            onChange={(event) => setVisitLanguage(event.target.value as Language)}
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
          {result?.status === 'unavailable' && <p className={styles.alert}>{t('booking.unavailable')}</p>}
        </div>
        {shown && (
          <VisitCalendar
            month={shown}
            openDays={openDays}
            chosenDay={chosen}
            previousMonth={months[index - 1]}
            nextMonth={months[index + 1]}
            onMonth={setMonth}
            onChoose={(day) => {
              setMonth(shown);
              setChosenDay(day);
            }}
          />
        )}
        <SlotList choosing={Boolean(shown)} day={chosen} slots={chosen ? openDays.get(chosen)! : []} />
        <Contacts />
      </main>
    </>
  );
}
