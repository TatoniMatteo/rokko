import { HibernationIllustration } from '../components/HibernationIllustration';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';
import type { SuspensionReason } from '../../shared/hibernation/rules.mjs';
import { suspensionLabel } from '../preferences/service-status';
import { Button } from '../components/ui';
import { useI18n } from '../preferences/i18n';
import './SuspendedServicePage.css';
export function SuspendedServicePage({ onResume, busy,reason }: { onResume: () => void; busy: boolean;reason?:SuspensionReason }) {
  const t = useI18n();
  return (
    <Page className="configuration-page suspended-page" title={t('Service suspended')} eyebrow={<HibernationIllustration/>}>
      <section className="suspended-content">
        <p role="status">{suspensionLabel(reason,t)}</p>
        <p className="suspended-description">
          {t(
            'This service is stopped. Its notifications are paused; login data stays on this device. Shared workspace workers may still be used by other services. Restarting Rokko clears manual suspensions; automatic rules are evaluated again.',
          )}
        </p>
        <Button onClick={onResume} disabled={busy} aria-busy={busy}>
          <Icon name="resume"/>{t('Resume service')}
        </Button>
      </section>
    </Page>
  );
}
