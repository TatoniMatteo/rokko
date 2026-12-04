import { useI18n } from '../preferences/i18n';
export function DocumentationLink({ onOpen }: { onOpen:()=>void }) {
  const t=useI18n();
  return <button type="button" className="settings-documentation-row" onClick={onOpen}>
    <span><strong>{t('User guide')}</strong><small>{t('Practical help, available offline.')}</small></span><span aria-hidden="true">→</span>
  </button>;
}
