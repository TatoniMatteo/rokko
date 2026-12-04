import './Spinner.css';

export interface SpinnerProps {
  label?: string;
  className?: string;
}

export function Spinner({ label, className = '' }: SpinnerProps) {
  return <span className={`ui-spinner ${className}`} role={label ? 'status' : undefined}
    aria-label={label} aria-hidden={label ? undefined : true}/>;
}
