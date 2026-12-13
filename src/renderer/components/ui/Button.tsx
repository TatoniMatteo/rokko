import type { ComponentProps } from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import { Spinner } from './Spinner';
import './Button.css';

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'danger-button';
  size?: 'small' | 'medium';
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({ variant = 'primary', size = 'medium', loading = false, fullWidth = false,
  className = '', type = 'button', children, disabled, ...props }: ButtonProps) {
  const busy = loading || props['aria-busy'] === true || props['aria-busy'] === 'true';
  return <ButtonBase {...props} type={type} disabled={disabled || busy} aria-busy={busy || undefined}
    data-size={size} data-full-width={fullWidth || undefined} className={`ui-button ${variant} ${className}`}>
    <span className="ui-button-label">{children}</span>{busy && <Spinner/>}
  </ButtonBase>;
}
