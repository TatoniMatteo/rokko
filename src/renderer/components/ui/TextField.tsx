import type { ComponentProps } from 'react';
import { Field, type FieldProps } from './Field';

export interface TextFieldProps extends ComponentProps<'input'> {
  label: FieldProps['label'];
  hint?: string;
  error?: string;
  inputClassName?: string;
}

export function TextField({ label, hint, error, id, className = '', inputClassName = '', ...props }: TextFieldProps) {
  return <Field id={id} label={label} hint={hint} error={error} className={className}
    describedBy={props['aria-describedby']} invalid={props['aria-invalid']}>
    {control => <input {...props} {...control} className={`ui-field-control ${inputClassName}`}/>}
  </Field>;
}
