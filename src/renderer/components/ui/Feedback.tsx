import type { ReactNode } from 'react';
import { Spinner } from './Spinner';

export function Feedback({ children, action, kind = 'status', className = '' }: {
  children: ReactNode;
  action?: ReactNode;
  kind?: 'status' | 'loading' | 'error';
  className?: string;
}) {
  if (kind === 'error') {
    return <div role="alert" className={`inline-error ${className}`}><p>{children}</p>{action}</div>;
  }
  return <div className={`loading-status ${className}`}>
    <p role="status">{kind === 'loading' && <Spinner />}{children}</p>{action}
  </div>;
}
