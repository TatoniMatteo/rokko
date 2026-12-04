import { Page } from '../components/Page';
import { Switch, Button, TextField, IconButton, SelectField } from '../components/ui';
import { useState } from 'react';
import type { AppData, ContextMenuRequest, WebApp, Workspace } from '../../shared/contracts/model';
import { orderedCards, type Preferences } from '../../shared/preferences/preferences.mjs';
import { Icon } from '../components/Icon';
import { ServiceIcon } from '../components/ServiceIcon';
import { WorkspaceMark } from '../components/Dock';
import { useI18n } from '../preferences/i18n';

export function ManagementPage({ mode, data, preferences, initialWorkspace, busy, onOpen, onEditApp,
  onEditWorkspace, onVisibility, onCatalog, onNewWorkspace, onContext, onMode, onMove }: {
  onContext: (input: ContextMenuRequest) => void; mode: 'services' | 'workspaces'; data: AppData; preferences: Preferences; initialWorkspace?: string;
  busy: boolean; onOpen: (app: WebApp) => void; onEditApp: (app: WebApp) => void;
  onEditWorkspace: (workspace: Workspace) => void; onVisibility: (workspace: Workspace) => void;
  onCatalog: () => void; onNewWorkspace: () => void;
  onMove: (mode: 'services' | 'workspaces', id: string, target: string, after: boolean) => Promise<unknown>;
  onMode: (mode: 'services' | 'workspaces') => void;
}) {
  const t = useI18n();
  const [announcement, setAnnouncement] = useState('');
  const [query, setQuery] = useState('');
  const [workspace, setWorkspace] = useState(initialWorkspace ?? 'all');
  const matches = (name: string) => name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  const workspaceName = (id: string | null) => data.workspaces.find(w => w.id === id)?.name ?? t('Always visible');
  const services = data.apps.filter(a => (workspace === 'all' || a.workspaceId === (workspace === 'global' ? null : workspace)) &&
    matches(a.name + ' ' + a.url + ' ' + workspaceName(a.workspaceId)));
  const workspaces = orderedCards(data, preferences).flatMap(id => data.workspaces.filter(w => w.id === id && matches(w.name)));
  function moveButtons(id: string, name: string, ids: string[]) {
    const index = ids.indexOf(id);
    return <span className="sort-move-actions">{[-1, 1].map(offset => <IconButton key={offset}
      label={t(offset < 0 ? 'Move {name} up' : 'Move {name} down', { name })}
      disabled={busy || !ids[index + offset]} onClick={() => {
        void onMove(mode, id, ids[index + offset], offset > 0).then(result => {
          if (result !== false) setAnnouncement(t('{name} moved to position {position} of {count}', { name, position: index + offset + 1, count: ids.length }));
        });
      }}><span aria-hidden="true">{offset < 0 ? '↑' : '↓'}</span></IconButton>)}</span>;
  }
  return <Page className="management-page" eyebrow={<Icon name={mode === 'services' ? 'services' : 'workspace'} size={24}/>} title={t('Organize')} description={t(mode === 'services' ? 'Manage every service, including hidden workspaces and global apps.' : 'Manage workspace names, accounts and visibility in one place.')}><div className="page-actions dashboard-actions">
    <Button className="primary" onClick={mode === 'services' ? onCatalog : onNewWorkspace}><Icon name="plus"/>
      {t(mode === 'services' ? 'Add application' : 'New workspace')}</Button></div>
    <nav className="management-tabs" aria-label={t('Organize')}>
      <button type="button" aria-current={mode === 'services' ? 'page' : undefined}
        onClick={() => onMode('services')}>{t('Services')}</button>
      <button type="button" aria-current={mode === 'workspaces' ? 'page' : undefined}
        onClick={() => onMode('workspaces')}>{t('Workspaces')}</button>
    </nav>
    <section className="settings-card"><div className="management-filters"><div>
      <TextField label={t('Search')} id="management-search" type="search" value={query}
        onChange={e => setQuery(e.target.value)} placeholder={t('Search by name…')}/></div>
      {mode === 'services' && <div><SelectField label={t('Workspace')} id="management-workspace" value={workspace} onChange={e => setWorkspace(e.target.value)}>
          <option value="all">{t('All workspaces')}</option><option value="global">{t('Always visible')}</option>
          {data.workspaces.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </SelectField></div>}</div>
      <span className="sr-only" role="status">{announcement}</span><div className="management-list">{mode === 'services' ? services.map(a => <div className="management-row" key={a.id} data-service-id={a.id}
        onContextMenu={event => { event.preventDefault(); onContext({ kind: 'service', id: a.id }); }}>
        <ServiceIcon name={a.name} url={a.url} icon={a.icon}/><div className="row-label"><strong>{a.name}</strong>
          <small>{workspaceName(a.workspaceId)} · {new URL(a.url).hostname}</small></div>
        {moveButtons(a.id, a.name, services.filter(service => service.workspaceId === a.workspaceId).map(service => service.id))}
        <Button variant="secondary" className="secondary compact" disabled={busy} aria-label={t('Open {name}', { name: a.name })} onClick={() => onOpen(a)}>{t('Open')}</Button>
        <IconButton disabled={busy} label={t('Edit {name}', { name: a.name })} onClick={() => onEditApp(a)}><Icon name="more"/></IconButton>
      </div>) : workspaces.map(w => <div className="management-row" key={w.id} data-workspace-id={w.id}
        onContextMenu={event => { event.preventDefault(); onContext({ kind: 'workspace', id: w.id }); }}>
        <WorkspaceMark name={w.name} index={data.workspaces.indexOf(w)}/><div className="row-label"><strong>{w.name}</strong>
          <small>{t(data.apps.filter(a => a.workspaceId === w.id).length === 1 ? '{count} service' : '{count} services',
            { count: data.apps.filter(a => a.workspaceId === w.id).length })}</small></div>
        {moveButtons(w.id, w.name, workspaces.map(workspace => workspace.id))}
        <label className="visibility-control"><span className="sr-only">{t('Show {name} in dock', { name: w.name })}</span>
          <Switch checked={!preferences.hiddenWorkspaces.includes(w.id)} disabled={busy}
            onChange={() => onVisibility(w)}/></label>
        <IconButton disabled={busy} label={t('Edit workspace {name}', { name: w.name })} onClick={() => onEditWorkspace(w)}><Icon name="more"/></IconButton>
      </div>)}</div>
      {!(mode === 'services' ? services : workspaces).length && <div className="empty-state" role="status"><p>{t('No results.')}</p><Button variant="tertiary" onClick={() => { setQuery(''); setWorkspace('all'); }}>{t('Reset filters')}</Button></div>}
    </section></Page>;
}
