import { useId, type AriaAttributes, type ReactNode } from 'react';
import './Field.css';

export interface FieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: AriaAttributes['aria-invalid'];
}

export interface FieldProps {
  id?: string;
  label: ReactNode;
  hint?: string;
  error?: string;
  className?: string;
  describedBy?: string;
  invalid?: AriaAttributes['aria-invalid'];
  children: (control: FieldControlProps) => ReactNode;
}

/** Owns label and message relationships; native controls own their values and validation. */
export function Field({ id, label, hint, error, className = '', describedBy, invalid, children }: FieldProps) {
  const generated = useId();
  const controlId = id ?? generated;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const descriptions = [...new Set([
    ...(describedBy?.split(/\s+/).filter(Boolean) ?? []),
    ...(hint ? [hintId] : []), ...(error ? [errorId] : []),
  ])].join(' ') || undefined;
  return <div className={`ui-field ${className}`}>
    <label htmlFor={controlId}>{label}</label>
    {children({ id: controlId, 'aria-describedby': descriptions, 'aria-invalid': error ? true : invalid })}
    {hint && <p id={hintId} className="page-note">{hint}</p>}
    {error && <p id={errorId} className="field-error" role="alert">{error}</p>}
  </div>;
}
