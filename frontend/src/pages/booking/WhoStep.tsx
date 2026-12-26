import { useId } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { RadioOption } from './RadioOption';
import shared from './steps.module.scss';
import styles from './WhoStep.module.scss';

/** Who is booking: what is shown afterwards depends on it, and the server is not told. */
export type Who = 'visitor' | 'resident' | 'group';

interface WhoStepProps {
  who: Who;
  /** The maximum of a group booked here; null when not known. */
  max: number | null;
  onChange: (who: Who) => void;
  onContinue: () => void;
}

export function WhoStep({ who, max, onChange, onContinue }: WhoStepProps) {
  const { t } = useLanguage();
  const id = useId();

  const option = (value: Who, title: string, detail: string) => (
    <RadioOption name={id} checked={who === value} title={title} detail={detail} onChoose={() => onChange(value)} />
  );
  const values = { max: String(max) };

  return (
    <div className={shared.step}>
      <fieldset className={styles.choice}>
        {/* The title of the step says it to the eye. */}
        <legend className={styles.legend}>{t('who.title')}</legend>
        {option(
          'visitor',
          t('who.visitors'),
          max === null ? t('who.visitorsDetailNoMax') : t('who.visitorsDetail', values),
        )}
        {option('resident', t('who.residents'), t('who.residentsDetail'))}
        {option('group', t('who.group'), max === null ? t('who.groupDetailNoMax') : t('who.groupDetail', values))}
      </fieldset>
      <button className={shared.primary} type="button" onClick={onContinue}>
        {t('actions.continue')}
      </button>
    </div>
  );
}
