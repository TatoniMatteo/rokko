import { createContext, useContext, type ReactNode } from 'react';
import { Button } from './ui';
import { useI18n } from '../preferences/i18n';
import './page.css';

export const PageEmbeddingContext = createContext(false);

export const PageNavigationContext = createContext<{ onBack?: () => void; disabled?: boolean }>({});

export function Page({ title, description, eyebrow, className = '', onBack, busy = false, children, role }: {
  title: string; description?: ReactNode; eyebrow?: ReactNode; className?: string;
  onBack?: () => void; busy?: boolean; children: ReactNode; role?: 'alert';
}) {
  const t = useI18n();
  const navigation = useContext(PageNavigationContext);
  const embedded = useContext(PageEmbeddingContext);
  const back = onBack ?? navigation.onBack;
  if (embedded) return <section className={`settings-embedded-page ${className}`} role={role} aria-label={title}>
    <header className="settings-embedded-heading"><h2>{title}</h2>{description && <p>{description}</p>}</header>
    {children}
  </section>;
  return <div className={`settings-page base-page ${className}`} role={role}>
    <header className={`page-heading${back ? ' page-heading-with-back' : ''}`}>
      <div className="page-heading-copy">
        {eyebrow && <div className="page-note">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {back && <Button variant="secondary" className="page-back-button" disabled={busy || navigation.disabled} onClick={back}>{t('Back')}</Button>}
    </header>
    {children}
  </div>;
}
