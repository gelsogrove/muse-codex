import { type Language, translate } from '../../i18n/translate';
import { clockTime, dayName, languageName } from './visitText';

interface VisitDetails {
  day: string;
  start: string;
  /** Both null without a guide. */
  guideName: string | null;
  visitLanguage: Language | null;
  people: number;
}

/** A visit as names and values, written in the language of the page. */
export function visitDetails(language: Language, visit: VisitDetails): [string, string][] {
  const { day, start, guideName, visitLanguage, people } = visit;
  return [
    [translate(language, 'summary.day'), dayName(language, day)],
    [translate(language, 'summary.time'), clockTime(language, start)],
    [
      translate(language, 'summary.guide'),
      guideName && visitLanguage
        ? `${guideName} (${languageName(language, visitLanguage)})`
        : translate(language, 'guide.none'),
    ],
    [translate(language, 'summary.people'), String(people)],
  ];
}
