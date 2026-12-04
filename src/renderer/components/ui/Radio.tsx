import type { ComponentProps } from 'react';
import './SelectionControl.css';

export type RadioProps = Omit<ComponentProps<'input'>, 'type' | 'role'>;

export function Radio({ className = '', ...props }: RadioProps) {
  return <input {...props} type="radio" className={`ui-radio ${className}`}/>;
}
