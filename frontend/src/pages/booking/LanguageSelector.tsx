import { useLanguage } from '../../i18n/LanguageContext';
import { LANGUAGES } from '../../../../backend/src/shared/translate';
import styles from './LanguageSelector.module.scss';
import { languageName } from '../../../../backend/src/shared/visitText';

/**
 * The language of the page: short names, light in the header. The label of the group is read and not
 * shown, so that it is not taken for the language of a guide. Each is named in its own language, so that
 * who reads only that one finds it.
 */
export function LanguageSelector() {
  const { language, chooseLanguage, t } = useLanguage();
  return (
    <div className={styles.languages} role="group" aria-label={t('language.page')}>
      {LANGUAGES.map((code) => {
        const name = languageName(code, code);
        return (
          <button
            key={code}
            className={styles.button}
            type="button"
            lang={code}
            aria-label={name}
            title={name}
            aria-pressed={code === language}
            onClick={() => chooseLanguage(code)}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
