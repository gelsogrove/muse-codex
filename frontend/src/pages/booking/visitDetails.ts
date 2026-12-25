import { language, type Language, t } from '../../i18n/translate';
import { clockTime, dayName, languageName } from './visitText';

/** Day, time, language and people of a visit, as name and value. */
export function visitDetails(day: string, start: string, visit: Language, people: number): [string, string][] {
  return [
    [t('summary.day'), dayName(language, day)],
    [t('summary.time'), clockTime(language, start)],
    [t('booking.visitLanguage'), languageName(language, visit)],
    [t('summary.people'), String(people)],
  ];
}
