import { useEffect, useId, useRef, useState } from 'react';
import type { AppSnapshot, WebApp } from '../../shared/contracts/model';
import { WorkspaceSettingsPage } from './WorkspaceSettingsPage';
import { WorkspaceAccountsPage } from './WorkspaceAccountsPage';
import { Button, Card, IconButton } from '../components/ui';
import { Icon } from '../components/Icon';
import { ServiceIcon } from '../components/ServiceIcon';
import { errorMessage, useI18n } from '../preferences/i18n';

export function SettingsWorkspacePanel({ snapshot, onUpdate, onDirty, onEdit, onOpen, onNew, onAdd }: {
  snapshot: AppSnapshot; onUpdate: (value:AppSnapshot)=>void; onDirty:(value:boolean)=>void;
  onEdit:(service:WebApp)=>void; onOpen:(service:WebApp)=>void; onNew:()=>void; onAdd:(workspaceId:string|null)=>void;
}) {
  const t=useI18n();
  const tabsId=useId();
  const tabList=useRef<HTMLDivElement>(null);
  const [selected,setSelected]=useState(snapshot.data.selectedWorkspaceId);
  const [visited,setVisited]=useState([selected]);
  const [drafts,setDrafts]=useState<Record<string,boolean>>({});
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const id=selected==='global'?'global':snapshot.data.workspaces.some(w=>w.id===selected)?selected:snapshot.data.workspaces[0]?.id;
  useEffect(()=>{onDirty(Object.entries(drafts).some(([key,value])=>value && snapshot.data.workspaces.some(w=>w.id===key)));},[drafts,onDirty,snapshot.data.workspaces]);
  useEffect(()=>{
    let alive=true;
    if(id && id!=='global') void window.rokko.refreshWorkspaceAccounts(id).then(value=>{if(alive)onUpdate(value);}).catch(e=>{if(alive)setError(errorMessage(e));});
    return ()=>{alive=false;};
  },[id,onUpdate]);
  async function run(action:()=>Promise<AppSnapshot>) {
    setBusy(true);setError('');
    try {onUpdate(await action());return true;} catch(e){setError(errorMessage(e));return false;} finally{setBusy(false);}
  }
  async function account(action:()=>Promise<AppSnapshot>) {
    setBusy(true);
    try {onUpdate(await action());return true;} finally {setBusy(false);}
  }
  function serviceList(workspaceId:string|null) { return (
          <Card className="workspace-services-section"><header className="account-panel-heading"><h2>{t('Services')}</h2><Button variant="secondary" size="small" onClick={()=>onAdd(workspaceId)}><Icon name="plus"/>{t('Add service')}</Button></header>{snapshot.data.apps.filter(app=>app.workspaceId===workspaceId).map(app=><div className="management-row" key={app.id}>
            <ServiceIcon name={app.name} url={app.url} icon={app.icon}/><span className="row-label">{app.name}</span>
            <Button variant="secondary" size="small" onClick={()=>onOpen(app)}>{t('Open')}</Button>
            <IconButton label={t('Edit {name}',{name:app.name})} onClick={()=>onEdit(app)}><Icon name="settings"/></IconButton>
          </div>)}{!snapshot.data.apps.some(app=>app.workspaceId===workspaceId)&&<p className="page-note">{t('No applications yet.')}</p>}</Card>
  ); }
  return <>
    <h2>{t('Services and accounts')}</h2>
    <div className="workspace-tab-header">
      <div ref={tabList} className="workspace-tabs" role="tablist" tabIndex={-1} aria-label={t('Workspace')} onKeyDown={event=>{
        const tabs=[...tabList.current!.querySelectorAll<HTMLButtonElement>('[role=tab]')];
        const index=tabs.indexOf(document.activeElement as HTMLButtonElement);
        if(index<0 || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
        event.preventDefault();
        const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
        tabs[next].focus();tabs[next].click();
      }}>
        {[...snapshot.data.workspaces.map(w=>({id:w.id,name:w.name})),{id:'global',name:t('Always visible')}].map(workspace=><button type="button" role="tab" key={workspace.id}
          id={`${tabsId}-tab-${workspace.id}`} aria-selected={id===workspace.id} tabIndex={id===workspace.id?0:-1}
          aria-controls={`${tabsId}-panel-${workspace.id}`} onClick={()=>{setSelected(workspace.id);setError('');setVisited(current=>current.includes(workspace.id)?current:[...current,workspace.id]);}}>{workspace.name}</button>)}
      </div>
      <Button variant="secondary" onClick={onNew}>{t('New workspace')}</Button>
    </div>
    {<div hidden={id!=='global'} role="tabpanel" id={`${tabsId}-panel-global`} aria-labelledby={`${tabsId}-tab-global`}>{id==='global' && serviceList(null)}</div>}
    {error && <p role="alert">{t(error)}</p>}
    {snapshot.data.workspaces.map(workspace=><div key={workspace.id} role="tabpanel" id={`${tabsId}-panel-${workspace.id}`} aria-labelledby={`${tabsId}-tab-${workspace.id}`} hidden={workspace.id!==id}>
      {(visited.includes(workspace.id)||workspace.id===id) && <WorkspaceSettingsPage workspace={workspace} data={snapshot.data} busy={busy} onBack={()=>{}}
        onDirty={value=>setDrafts(current=>current[workspace.id]===value?current:{...current,[workspace.id]:value})}
        onSave={name=>{void run(()=>window.rokko.renameWorkspace(workspace.id,name)).then(ok=>{if(ok)setDrafts(current=>({...current,[workspace.id]:false}));});}}
        onRemove={()=>{void run(()=>window.rokko.removeWorkspace(workspace.id));}}
        accounts={onAccountsDirty=><>
          <WorkspaceAccountsPage workspace={workspace} data={snapshot.data} accounts={snapshot.preferences!.workspaceAccounts} busy={busy} onDirty={onAccountsDirty}
            onAdd={input=>account(()=>window.rokko.addWorkspaceAccount(workspace.id,input))}
            onOpen={account=>{void run(()=>window.rokko.openWorkspaceAccount(workspace.id,account));}}
            onForget={accountId=>account(()=>window.rokko.forgetWorkspaceAccount(workspace.id,accountId))}
            onReset={()=>account(()=>window.rokko.resetWorkspaceSession(workspace.id))}/>
          {serviceList(workspace.id)}
        </>}/>}
    </div>)}
  </>;
}
