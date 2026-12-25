import { t } from '../../i18n/translate';
import styles from './StepHeader.module.scss';
import { useFocusOnMount } from './useFocusOnMount';

const STEPS = [1, 2, 3];

interface StepHeaderProps {
  step: number;
  name: string;
  title: string;
  /** Takes the focus when it appears. */
  focus: boolean;
}

export function StepHeader({ step, name, title, focus }: StepHeaderProps) {
  const heading = useFocusOnMount<HTMLHeadingElement>(focus);
  return (
    <div className={styles.header}>
      <div className={styles.bars} aria-hidden="true">
        {STEPS.map((number) => (
          <span key={number} className={number <= step ? styles.done : styles.bar} />
        ))}
      </div>
      <p className={styles.progress} id="step-progress">
        {t('step.progress', { step: String(step), name })}
      </p>
      {/* The step is read with the title that takes the focus. */}
      <h1 className={styles.title} ref={heading} tabIndex={-1} aria-describedby="step-progress">
        {title}
      </h1>
    </div>
  );
}
