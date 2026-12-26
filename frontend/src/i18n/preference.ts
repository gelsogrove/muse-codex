// The language of the page, chosen by the visitor. It is not personal data: the browser can keep it.
import { interfaceLanguage, type Language, LANGUAGES } from '../../../backend/src/shared/translate';

const KEY = 'interfaceLanguage';

/** The one chosen before, or else the one of the browser. */
export function startingLanguage(): Language {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // Storage can be forbidden by the settings of the browser: the choice is then not kept.
  }
  return LANGUAGES.find((language) => language === saved) ?? interfaceLanguage(navigator.language);
}

export function rememberLanguage(language: Language): void {
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // As above.
  }
}
