import type { ComponentProps, ReactNode } from 'react';
import './Card.css';

export interface CardProps extends ComponentProps<'section'> {
  children: ReactNode;
  padding?: 'normal' | 'compact' | 'none';
}

export function Card({ children, padding = 'normal', className = '', ...props }: CardProps) {
  return <section {...props} data-padding={padding} className={`ui-card ${className}`}>{children}</section>;
}
