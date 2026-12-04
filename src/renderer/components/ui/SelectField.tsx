import type { ComponentProps } from 'react';
import { Field, type FieldProps } from './Field';

export interface SelectFieldProps extends ComponentProps<'select'> {
  label: FieldProps['label'];
  hint?: string;
  error?: string;
  selectClassName?: string;
}

export function SelectField({ label, hint, error, id, className = '', selectClassName = '', children, ...props }: SelectFieldProps) {
  return <Field id={id} label={label} hint={hint} error={error} className={className}
    describedBy={props['aria-describedby']} invalid={props['aria-invalid']}>
    {control => <select {...props} {...control} className={`ui-field-control ${selectClassName}`}>{children}</select>}
  </Field>;
}
