import type { ComponentProps } from 'react';
import './Switch.css';

export type SwitchProps = Omit<ComponentProps<'input'>, 'type' | 'role' | 'aria-checked'>;

export function Switch({ checked, className = '', ...props }: SwitchProps) {
  return <input {...props} type="checkbox" role="switch" className={`ui-switch ${className}`}
    checked={checked} aria-checked={checked}/>;
}
