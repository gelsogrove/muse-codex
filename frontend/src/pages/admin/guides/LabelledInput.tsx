import { useId, type InputHTMLAttributes } from 'react';
import controls from '../controls.module.scss';

interface LabelledInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export function LabelledInput({ label, ...input }: LabelledInputProps) {
  const id = useId();
  return (
    <div className={controls.field}>
      <label className={controls.label} htmlFor={id}>
        {label}
      </label>
      <input className={controls.input} id={id} {...input} />
    </div>
  );
}
