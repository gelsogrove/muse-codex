import { useId, type Ref, type SelectHTMLAttributes } from 'react';
import shared from '../AdminPage.module.scss';
import controls from '../controls.module.scss';

interface LabelledSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  ref?: Ref<HTMLSelectElement>;
}

export function LabelledSelect({ label, error, children, ...select }: LabelledSelectProps) {
  const id = useId();
  return (
    <div className={controls.field}>
      <label className={controls.label} htmlFor={id}>
        {label}
      </label>
      <select
        className={controls.input}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...select}
      >
        {children}
      </select>
      {error && (
        <p className={shared.alert} id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
