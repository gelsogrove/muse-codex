import { createContext, type ReactNode, useContext, useState } from 'react';
import { rememberLanguage, startingLanguage } from './preference';
import { type Language, type MessageKey, translate } from '../../../backend/src/shared/translate';

interface LanguageState {
  /** The language of the page. */
  language: Language;
  chooseLanguage: (language: Language) => void;
  t: (key: MessageKey, values?: Record<string, string>) => string;
}

// Only used inside the provider.
const LanguageContext = createContext<LanguageState>(null!);

/** Everything that reads it is written again when the visitor changes language, and nothing is lost. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(startingLanguage);
  const state: LanguageState = {
    language,
    chooseLanguage(chosen) {
      setLanguage(chosen);
      rememberLanguage(chosen);
    },
    t: (key, values) => translate(language, key, values),
  };
  return <LanguageContext.Provider value={state}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
