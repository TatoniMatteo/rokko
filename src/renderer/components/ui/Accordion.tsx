import type { ComponentProps, ReactNode } from 'react';
import './Accordion.css';

export interface AccordionProps extends Omit<ComponentProps<'details'>, 'title'> {
  title: ReactNode;
  description?: ReactNode;
  variant?: 'outlined' | 'plain';
}

/** Keeps native disclosure and keyboard behavior; only its presentation is shared. */
export function Accordion({ title, description, variant = 'outlined', className = '', children, ...props }: AccordionProps) {
  return <details {...props} className={`ui-accordion ${className}`} data-variant={variant}>
    <summary className="ui-accordion-summary">
      <span className="ui-accordion-label"><span className="ui-accordion-title">{title}</span>
        {description && <span className="ui-accordion-description">{description}</span>}</span>
      <svg className="ui-accordion-chevron" aria-hidden="true" focusable="false" viewBox="0 0 20 20" fill="none">
        <path d="m7 4 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </summary>
    <div className="ui-accordion-body">{children}</div>
  </details>;
}
