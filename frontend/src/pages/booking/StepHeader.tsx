import { useLanguage } from '../../i18n/LanguageContext';
import styles from './StepHeader.module.scss';
import { useFocusOnMount } from './useFocusOnMount';

const STEPS = [1, 2, 3];

interface StepHeaderProps {
  /** Of the three counted steps: the question before them, and what replaces them, have none. */
  step?: { number: number; name: string };
  title: string;
  /** Takes the focus when it appears. */
  focus: boolean;
}

export function StepHeader({ step, title, focus }: StepHeaderProps) {
  const { t } = useLanguage();
  const heading = useFocusOnMount<HTMLHeadingElement>(focus);
  return (
    <div className={styles.header}>
      {step && (
        <>
          <div className={styles.bars} aria-hidden="true">
            {STEPS.map((number) => (
              <span key={number} className={number <= step.number ? styles.done : styles.bar} />
            ))}
          </div>
          <p className={styles.progress} id="step-progress">
            {t('step.progress', { step: String(step.number), name: step.name })}
          </p>
        </>
      )}
      {/* The step is read with the title that takes the focus. */}
      <h1 className={styles.title} ref={heading} tabIndex={-1} aria-describedby={step && 'step-progress'}>
        {title}
      </h1>
    </div>
  );
}
