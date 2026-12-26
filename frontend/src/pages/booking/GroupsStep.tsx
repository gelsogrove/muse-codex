import { useLanguage } from '../../i18n/LanguageContext';
import { Contacts } from './Contacts';
import shared from './steps.module.scss';

interface GroupsStepProps {
  /** The maximum of a group booked here; null when not known. */
  max: number | null;
  onBack: () => void;
}

/** Schools and large groups do not book here: the contacts of the museum only. */
export function GroupsStep({ max, onBack }: GroupsStepProps) {
  const { t } = useLanguage();
  return (
    <div className={shared.step}>
      <Contacts note={max === null ? t('groups.noteNoMax') : t('groups.note', { max: String(max) })} />
      <button className={shared.secondary} type="button" onClick={onBack}>
        {t('actions.back')}
      </button>
    </div>
  );
}
