import { Page } from '../components/Page';
import type { SuspensionReason } from '../../shared/hibernation/rules.mjs';
import { suspensionLabel } from '../preferences/service-status';
import { Button } from '../components/ui';
import { useI18n } from '../preferences/i18n';
export function SuspendedServicePage({ onResume, busy,reason }: { onResume: () => void; busy: boolean;reason?:SuspensionReason }) {
  const t = useI18n();
  return (
    <Page className="configuration-page" title={t('Service suspended')}>
      <section className="settings-card">
        <p role="status">{suspensionLabel(reason,t)}</p>
        <p>
          {t(
            'This service is stopped. Its notifications are paused; login data stays on this device. Shared workspace workers may still be used by other services. Restarting Rokko clears manual suspensions; automatic rules are evaluated again.',
          )}
        </p>
        <Button onClick={onResume} disabled={busy} aria-busy={busy}>
          {t('Resume service')}
        </Button>
      </section>
    </Page>
  );
}
