import { Page } from '../components/Page';
import { Button } from '../components/ui';
import { useI18n } from '../preferences/i18n';

interface ServiceErrorPageProps {
  failure: { title: string; message: string };
  onRetry: () => void;
  onBrowser: () => void;
  onEdit: () => void;
}

export function ServiceErrorPage({ failure, onRetry, onBrowser, onEdit }: ServiceErrorPageProps) {
  const t = useI18n();
  return (
    <Page className="configuration-page service-error" title={t(failure.title)} description={t(failure.message)} role="alert">
      <div className="page-actions">
        <Button className="primary" onClick={onRetry}>
          {t('Try again')}
        </Button>
        <Button variant="secondary" className="secondary" onClick={onBrowser}>
          {t('Open in browser')}
        </Button>
        <Button variant="secondary" className="secondary" onClick={onEdit}>
          {t('Edit application')}
        </Button>
      </div>
    </Page>
  );
}
