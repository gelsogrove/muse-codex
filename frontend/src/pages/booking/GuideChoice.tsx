import { useId } from 'react';
import type { SlotGuide } from '../../api/slots';
import { useLanguage } from '../../i18n/LanguageContext';
import { Flag } from './Flag';
import styles from './GuideChoice.module.scss';
import { RadioOption } from './RadioOption';
import { languageInSentence, money } from '../../../../backend/src/shared/visitText';

interface GuideChoiceProps {
  /** The guides free at the chosen time. */
  guides: SlotGuide[];
  chosen: SlotGuide | null;
  /** Of one person, in cents; null when not known. */
  fee: number | null;
  onChoose: (guide: SlotGuide | null) => void;
}

/** The guide is optional: none is chosen until the visitor takes one. */
export function GuideChoice({ guides, chosen, fee, onChoose }: GuideChoiceProps) {
  const { language, t } = useLanguage();
  const id = useId();

  const option = (key: string, guide: SlotGuide | null, title: string, detail: string) => (
    <RadioOption
      key={key}
      name={id}
      checked={guide?.id === chosen?.id && guide?.language === chosen?.language}
      title={title}
      detail={detail}
      onChoose={() => onChoose(guide)}
    >
      {guide && <Flag language={guide.language} />}
    </RadioOption>
  );

  return (
    <fieldset className={styles.choice} aria-describedby={`${id}-price`}>
      <legend className={styles.title}>{t('guide.title')}</legend>
      <p className={styles.price} id={`${id}-price`}>
        {fee === null ? t('guide.optional') : t('guide.optionalPrice', { price: money(language, fee) })}
      </p>
      {option('none', null, t('guide.none'), t('guide.ticketOnly'))}
      {guides.map((guide) =>
        option(
          `${guide.id}-${guide.language}`,
          guide,
          guide.name,
          t('guide.visitIn', { language: languageInSentence(language, guide.language) }),
        ),
      )}
      {guides.length === 0 && <p className={styles.price}>{t('guide.noneFree')}</p>}
    </fieldset>
  );
}
