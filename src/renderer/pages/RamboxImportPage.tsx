import { Page } from '../components/Page';
import { Accordion, Checkbox, Button, TextField } from '../components/ui';
import { useI18n } from '../preferences/i18n';
import { useEffect, useState } from 'react';
import type { AppData, AppSnapshot } from '../../shared/contracts/model';
import { parseRamboxMetadata, type ImportService } from '../../shared/import/rambox.mjs';

interface Row extends ImportService { selected: boolean; destination: string }
export function RamboxImportPage({ data, onImported, onDirty }: { data: AppData; onImported: (value: AppSnapshot) => void; onDirty?: (value:boolean)=>void }) {
  const t = useI18n();
  const [rows, setRows] = useState<Row[]>([]);
  const [token, setToken] = useState('');
  const [port, setPort] = useState('7822');
  const [destination, setDestination] = useState('');
  const [newName, setNewName] = useState('Rambox');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [imported, setImported] = useState<number | null>(null);
  useEffect(()=>onDirty?.(Boolean(token||loaded)),[token,loaded,onDirty]);
  const selected = rows.filter(row => row.selected);
  const patch = (index: number, value: Partial<Row>) => setRows(current =>
    current.map((row, i) => i === index ? { ...row, ...value } : row));
  function preview(services: ImportService[]) {
    setRows(services.map(service => ({ ...service, selected: true, destination: '' })));
    setDestination(''); setLoaded(true); setImported(null);
  }
  const options = <><option value="">{t("Choose a workspace…")}</option><option value="new">{t("Create a new workspace")}</option><option value="global">{t("Always visible · no workspace")}</option>
    {data.workspaces.map(w => <option value={w.id} key={w.id}>{w.name}</option>)}</>;
  async function apply() {
    setBusy(true); setError('');
    try {
      const result = await window.rokko.importRambox({ services: selected.map(row => ({ name: row.name,
        url: row.url, workspaceId: row.destination === 'new' || row.destination === 'global' ? null : row.destination,
        ...(row.destination === 'global' ? { global: true } : {}) })),
        ...(selected.some(row => row.destination === 'new') ? { newWorkspaceName: newName } : {}) });
      onImported(result); setImported(selected.length); setRows([]); setLoaded(false);
    } catch { setError(t("Import failed. Check names, HTTPS URLs, destinations and the 100-application limit. No partial import was saved.")); }
    finally { setBusy(false); }
  }
  return <Page className="configuration-page" title={t("Import from Rambox")} description={t("Bring your applications over. Your accounts stay in Rambox.")}>
    {imported !== null && <section className="settings-card" role="status"><h2>{t(imported === 1 ? '{count} application imported' : '{count} applications imported', { count: imported })}</h2>
      <p>{t("Open each service when you are ready and sign in. Notifications require a new permission.")}</p>
      <p className="page-note">{t("Nothing was opened automatically. Repeating the import creates additional accounts.")}</p></section>}
    {error && <p className="page-note" role="alert">{error}</p>}
    {!loaded ? <section className="settings-card"><h2>{t("Connect to Rambox")}</h2>
      <p className="page-note">{t("In Rambox, open Settings → Advanced and temporarily enable Model Context Protocol. Paste its temporary token below. Only the service list is read; cookies, passwords and sessions stay in Rambox.")}</p>
      <form className="settings-form import-connect" onSubmit={async event => {
        event.preventDefault(); setBusy(true); setError('');
        try { preview(await window.rokko.readRambox(Number(port), token)); }
        catch { setError(t("Could not read services. Check the local port and token in Rambox.")); }
        finally { setToken(''); setBusy(false); }
      }}>
        <TextField label={t("Local port")} id="rambox-port" type="number" min="1024" max="65535"
          value={port} disabled={busy} onChange={e => setPort(e.target.value)} required/>
        <TextField label={t("Temporary MCP token")} id="rambox-token" type="password" autoComplete="off"
          value={token} disabled={busy} maxLength={1024} onChange={e => setToken(e.target.value)} required/>
        <Button type="submit" className="primary" aria-busy={busy} disabled={busy}>{busy ? t("Reading") : t("Read services")}</Button>
      </form><p className="page-note">{t("The token is used in memory for this connection and is never saved by Rokko. Disable MCP in Rambox as soon as the preview appears.")}</p>
      <label htmlFor="rambox-file">{t("Or open a saved Rokko service list")}</label><input id="rambox-file" type="file"
        accept="application/json,.json" disabled={busy} onChange={async e => {
          const file = e.target.files?.[0]; if (!file) return;
          setError(''); setBusy(true);
          try {
            if (file.size > 1048576) throw new Error();
            preview(parseRamboxMetadata(JSON.parse(await file.text())));
          } catch { setError(t("Unsupported service list. Choose a Rokko service list smaller than 1 MiB.")); }
          finally { e.target.value = ''; setBusy(false); }
        }}/><p className="page-note">{t("Native Rambox export files are not supported by this reader.")}</p>
    </section> : <><section className="settings-card"><h2>{t("Choose applications and destinations")}</h2>
      <p className="page-note" role="status">{t(rows.length === 1 ? '{count} service' : '{count} services', { count: rows.length })}{' · '}{t('Disable MCP in Rambox now. This source provides services without workspace names: choose a destination below.')}</p>
      <label htmlFor="import-destination">{t("Workspace for all services")}</label><select id="import-destination" value={destination}
        disabled={busy} onChange={e => { setDestination(e.target.value);
          setRows(current => current.map(row => ({ ...row, destination: e.target.value }))); }}>{options}</select>
      {rows.some(row => row.destination === 'new') && <><label htmlFor="import-workspace-name">{t("New workspace name")}</label>
        <input id="import-workspace-name" value={newName} maxLength={48} disabled={busy} required onChange={e => setNewName(e.target.value)}/></>}
      <div className="page-actions"><button className="text-button" disabled={busy}
        onClick={() => setRows(current => current.map(row => ({ ...row, selected: true })))}>{t("Select all")}</button>
        <button className="text-button" disabled={busy}
          onClick={() => setRows(current => current.map(row => ({ ...row, selected: false })))}>{t("Select none")}</button></div>
    </section><form className="settings-form import-preview" onSubmit={e => { e.preventDefault(); void apply(); }}>
      {rows.map((row, index) => <section className="settings-card import-row" key={row.sourceId}>
        <div className="import-row-header"><label className="notification-toggle" htmlFor={`import-selected-${index}`} aria-label={row.name || t('service')}><Checkbox id={`import-selected-${index}`} checked={row.selected} disabled={busy}
          onChange={e => patch(index, { selected: e.target.checked })}/><span><strong>{row.name || t('service')}</strong><small>{row.url}</small></span></label>
          <div><label htmlFor={`import-workspace-${index}`}>{t("Workspace")}</label><select id={`import-workspace-${index}`} value={row.destination}
            required={row.selected} disabled={busy || !row.selected} onChange={e => patch(index, { destination: e.target.value })}>{options}</select></div>
        </div>
        <Accordion variant="plain" title={t('Edit details')}><div className="import-row-fields">
          <TextField label={t("Application name")} id={`import-name-${index}`} value={row.name}
            required={row.selected} maxLength={48} disabled={busy || !row.selected} onChange={e => patch(index, { name: e.target.value })}/>
          <TextField label={t("Website URL (HTTPS)")} id={`import-url-${index}`} value={row.url}
            required={row.selected} maxLength={2048} disabled={busy || !row.selected} onChange={e => patch(index, { url: e.target.value })}/>
        </div></Accordion>
        {data.apps.some(app => app.url === row.url) && <p className="page-note">{t("An account already uses this URL. Importing this service creates a separate account.")}</p>}
      </section>)}
      <div className="page-actions"><Button type="submit" className="primary" aria-busy={busy} disabled={busy || !selected.length || selected.some(row => !row.destination)}>
        {busy ? t("Importing") : t(selected.length === 1 ? 'Import {count} application' : 'Import {count} applications', { count: selected.length })}</Button>
        <Button variant="secondary" type="button" className="secondary" disabled={busy} onClick={() => { setRows([]); setLoaded(false); }}>{t("Cancel import")}</Button></div>
    </form></>}
  </Page>;
}
