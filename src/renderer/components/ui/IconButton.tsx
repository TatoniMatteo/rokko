import type { ReactNode } from 'react';
import { Button, type ButtonProps } from './Button';
import './IconButton.css';

export interface IconButtonProps extends Omit<ButtonProps, 'aria-label' | 'variant' | 'children' | 'fullWidth'> {
  label: string;
  children: ReactNode;
  variant?: 'tertiary' | 'danger-button';
}

export function IconButton({ label, children, className = '', variant = 'tertiary', ...props }: IconButtonProps) {
  return <Button {...props} variant={variant} className={`ui-icon-button icon-btn ${className}`}
    aria-label={label} data-tooltip={label}>{children}</Button>;
}
