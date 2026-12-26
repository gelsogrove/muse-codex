import { useId, type InputHTMLAttributes } from 'react';
import shared from './AdminPage.module.scss';
import controls from './controls.module.scss';

interface LabelledInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** A line below the field that says what it is for. */
  hint?: string;
  error?: string;
}

export function LabelledInput({ label, hint, error, ...input }: LabelledInputProps) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className={controls.field}>
      <label className={controls.label} htmlFor={id}>
        {label}
      </label>
      <input
        className={controls.input}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={described || undefined}
        {...input}
      />
      {hint && (
        <p className={controls.hint} id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className={shared.alert} id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
