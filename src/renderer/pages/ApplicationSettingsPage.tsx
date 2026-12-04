import { useEffect, useState, type ReactNode } from 'react';
import { Page, PageEmbeddingContext } from '../components/Page';
import { DiagnosticsCard } from '../components/DiagnosticsCard';
import { SeedColorPicker } from '../components/SeedColorPicker';
import { Accordion, Button, Card, SelectField } from '../components/ui';
import { defaultPreferences, type Preferences } from '../../shared/preferences/preferences.mjs';
import { errorMessage, useI18n } from '../preferences/i18n';
import fontLicense from '../../../assets/fonts/ONEST-LICENSE.txt?raw';
import iconLicense from '../../../assets/icons/FONT-AWESOME-LICENSE.txt?raw';
import './ApplicationSettingsPage.css';

export type SettingsSection = 'appearance' | 'services' | 'data' | 'help' | 'downloads' | 'resources';
export function ApplicationSettingsPage({ preferences, browserLanguage, busy, dirty, onSave, onCancel, onChange, onDirty, renderSection, initialSection = 'appearance', onSectionChange }: {
  initialSection?: SettingsSection; onSectionChange?: (value:SettingsSection)=>void;
  preferences: Preferences; browserLanguage: string; busy: boolean; dirty: boolean;
  onSave: () => void; onCancel: () => void; onChange: (value: Preferences) => void; onDirty: (value: boolean) => void;
  renderSection: (section: Exclude<SettingsSection,'appearance'>, onDirty: (value: boolean) => void) => ReactNode;
}) {
  const t = useI18n();
  const version=navigator.userAgent.match(/\brokko\/([^\s]+)/i)?.[1];
  const [section, setSection] = useState<SettingsSection>(initialSection);
  const [visited, setVisited] = useState<SettingsSection[]>(['appearance',initialSection].filter((value,index,array)=>array.indexOf(value)===index) as SettingsSection[]);
  const [drafts, setDrafts] = useState<Partial<Record<SettingsSection,boolean>>>({});
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  useEffect(() => { onDirty(dirty || Object.values(drafts).some(Boolean)); }, [dirty, drafts, onDirty]);
  const sections: {id:SettingsSection; label:string}[] = [
    {id:'appearance',label:t('Appearance and interface')}, {id:'services',label:t('Services and accounts')},
    {id:'data',label:t('Data and maintenance')},
    {id:'help',label:t('Information and help')}, {id:'downloads',label:t('Downloads')}, {id:'resources',label:t('Resource usage')},
  ];
  function select(id: SettingsSection) {
    setSection(id); onSectionChange?.(id); setVisited(current => current.includes(id) ? current : [...current,id]);
    requestAnimationFrame(() => { const heading=document.querySelector<HTMLElement>(`#settings-${id} h2`); if(heading){ heading.tabIndex=-1; heading.focus(); } });
  }
  async function exportProfile() {
    setExporting(true);
    setExportStatus('');
    try {
      if (await window.rokko.exportProfile())
        setExportStatus('Configuration exported to the chosen folder. Keep these files private.');
    } catch (error) {
      setExportStatus(errorMessage(error));
    } finally {
      setExporting(false);
    }
  }
  return <Page className="application-settings-page" title={t('Settings')} description={t('Make Rokko yours.')} busy={busy}>
    <div className="settings-layout">
      <nav className="settings-navigation" aria-label={t('Settings')}>
        {sections.map((item,index) => <div key={item.id}>
          {index===4 && <p className="settings-navigation-label">{t('Tools')}</p>}
          <button type="button" aria-label={item.label} aria-current={section===item.id?'page':undefined} aria-controls={`settings-${item.id}`} onClick={() => select(item.id)}>{item.label}{(item.id==='appearance'?dirty:drafts[item.id]) && <span aria-label={t('Unsaved changes')}> •</span>}</button>
        </div>)}
      </nav>
      <div className="settings-content">
        <section id="settings-appearance" className="settings-section" hidden={section!=='appearance'} aria-label={t('Appearance and interface')}>
          <h2>{t('Appearance and interface')}</h2>
          <form className="settings-grid preference-grid" onSubmit={event => {event.preventDefault();onSave();}}>
        <Card className="full-width theme-studio" aria-labelledby="theme-studio-title">
          <h2 id="theme-studio-title">{t('Theme Studio')}</h2>
          <p className="page-note">
            {t('Preview your colors. Save to apply them, or cancel to keep your current settings.')}
          </p>
          <div className="theme-preview" aria-label={t('Theme preview')}>
            <div>
              <strong>{t('Your space, your way.')}</strong>
              <p>{t('All your services. Just the workspaces you need.')}</p>
            </div>
            <span className="theme-preview-accent">{t('Accent')}</span>
          </div>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => {
              const defaults = defaultPreferences();
              onChange({ ...preferences, theme: defaults.theme, seed: defaults.seed });
            }}
          >
            {t('Reset theme')}
          </Button>
        <div className="theme-controls">
          <div>
            <SelectField label={t('Theme')}
              id="theme"
              value={preferences.theme}
              disabled={busy}
              onChange={(e) =>
                onChange({ ...preferences, theme: e.target.value as Preferences['theme'] })
              }
            >
              <option value="system">{t('Follow system')}</option>
              <option value="light">{t('Light')}</option>
              <option value="dark">{t('Dark')}</option>
            </SelectField>
          </div>
          <SeedColorPicker
            value={preferences.seed}
            disabled={busy}
            onChange={(seed) => onChange({ ...preferences, seed })}
          />
        </div>
        </Card>
        <Card className="full-width"><h2>{t('Layout and language')}</h2><div className="settings-grid">
        <div>
          <SelectField label={t('Dock position')}
            id="dock-position"
            value={preferences.dock}
            disabled={busy}
            onChange={(e) =>
              onChange({ ...preferences, dock: e.target.value as Preferences['dock'] })
            }
          >
            <option value="left">{t('Left')}</option>
            <option value="right">{t('Right')}</option>
            <option value="top">{t('Top')}</option>
            <option value="bottom">{t('Bottom')}</option>
          </SelectField>
        </div>
        <div>
          <SelectField label={t('Application and service language')}
            id="language"
            value={preferences.language}
            disabled={busy}
            onChange={(e) =>
              onChange({ ...preferences, language: e.target.value as Preferences['language'] })
            }
          >
            <option value="it">Italiano</option>
            <option value="en">English</option>
          </SelectField>
        </div>
        </div></Card>
        <div className="full-width page-actions settings-save-actions">
          <Button type="submit" disabled={busy || !dirty} aria-busy={busy}>
            {t('Save changes')}
          </Button>
          <Button variant="secondary" disabled={busy || !dirty} onClick={onCancel}>
            {t('Cancel')}
          </Button>
          <span className="page-note" role="status">
            {t(dirty ? 'Preview — changes are not saved yet.' : 'Your settings are saved.')}
          </span>
        </div>
        {!dirty && browserLanguage !== preferences.language && (
          <Card className="full-width" role="status">
            <h2>{t('Restart required')}</h2>
            <p className="page-note">
              {t(
                'Restart Rokko to apply the new browser language to all services. Unsaved drafts may be lost.',
              )}
            </p>
            <Button variant="secondary" disabled={busy} onClick={() => void window.rokko.restart()}>
              {t('Restart Rokko')}
            </Button>
          </Card>
        )}
          </form>
        </section>
        <PageEmbeddingContext value={true}>
          {visited.filter(id=>id!=='appearance').map(id => <section key={id} id={`settings-${id}`} className="settings-section" hidden={section!==id} aria-label={sections.find(item=>item.id===id)!.label}>
            {(id!=='resources' && id!=='downloads' || section===id) && renderSection(id as Exclude<SettingsSection,'appearance'>, value => setDrafts(current=>current[id]===value?current:{...current,[id]:value}))}
            {id==='data' && <>
        <Card className="full-width">
          <h2>{t('Configuration backup')}</h2>
          <p className="page-note">
            {t(
              'Export your current services, workspaces and preferences before a downgrade. Cookies and account credentials are not included.',
            )}
          </p>
          <Button
            variant="secondary"
            disabled={busy || exporting}
            aria-busy={exporting}
            onClick={() => void exportProfile()}
          >
            {t('Export configuration')}
          </Button>
          {exportStatus && <p role="status">{t(exportStatus)}</p>}
        </Card>
        <DiagnosticsCard />
            </>}
            {id==='help' && <>
        <Card className="full-width">
          <h2>{t('About Rokko')}</h2>
          {version && <p className="page-note">Rokko {version}</p>}
          <p className="page-note">
            {t('Local configuration. Accounts stay in Chromium sessions.')}
          </p>
          <p className="page-note">
            {t(
              'Rokko changes language immediately. Services use the browser language at startup; account preferences may take precedence.',
            )}
          </p>
          <Accordion variant="plain" title={t('Font and icon licenses')}>
            <h3>Onest · SIL OFL 1.1</h3>
            <pre className="license">{fontLicense}</pre>
            <h3>Font Awesome Free 6.7.2</h3>
            <pre className="license">{iconLicense}</pre>
          </Accordion>
        </Card>
            </>}
          </section>)}
        </PageEmbeddingContext>
      </div>
    </div>
  </Page>;
}
