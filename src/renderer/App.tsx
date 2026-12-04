import { DocumentationLink } from './components/DocumentationLink';
import { SettingsDataPanel } from './pages/SettingsDataPanel';
import { SettingsWorkspacePanel } from './pages/SettingsWorkspacePanel';
import { PageNavigationContext } from './components/Page';
import { WorkspaceAccountsPage } from './pages/WorkspaceAccountsPage';
import { DocumentationPage } from './pages/DocumentationPage';
import { mergeLifecycleSnapshot } from '../shared/apps/lifecycle.mjs';
import { HibernationPage } from './pages/HibernationPage';
import { SplitSurface, SplitToolbar } from './components/SplitSurface';
import { ServiceTools } from './components/ServiceTools';
import { ExternalLinkDialog } from './components/ExternalLinkDialog';
import { ConfigurationPage } from './pages/ConfigurationPage';
import { QuickSwitchPage } from './pages/QuickSwitchPage';
import { PermissionsPage } from './pages/PermissionsPage';
import { DownloadsPage } from './pages/DownloadsPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { SuspendedServicePage } from './pages/SuspendedServicePage';
import { RecoveryPage } from './pages/RecoveryPage';
import { ServiceControlsPage } from './pages/ServiceControlsPage';
import { ServiceErrorPage } from './pages/ServiceErrorPage';
import { useServiceViewport } from './hooks/useServiceViewport';
import { KeyboardShortcutsPage } from './pages/KeyboardShortcutsPage';
import { Button } from './components/ui';
import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react';
import type {
  ContextMenuRequest,
  AppSnapshot,
  AppInput,
  AppLoadState,
  ExternalLinkRequest,
  WebApp,
  Workspace,
} from '../shared/contracts/model';
import { sharesWorkspace } from '../shared/apps/sessions.mjs';
import { loadError } from '../shared/apps/load-errors.mjs';
import type { ServiceTemplate } from '../shared/services/service-catalog.mjs';
import { CatalogPage } from './pages/CatalogPage';
import { AppSettingsPage } from './pages/AppSettingsPage';
import { WorkspaceSettingsPage } from './pages/WorkspaceSettingsPage';
import { RamboxImportPage } from './pages/RamboxImportPage';
import { DesignStyles } from './components/ui/DesignStyles';
import { Icon } from './components/Icon';
import { Dock } from './components/Dock';
import { ThemedTooltip } from './components/ThemedTooltip';
import { ManagementPage } from './pages/ManagementPage';
import { DashboardPage } from './pages/DashboardPage';
import { ApplicationSettingsPage, type SettingsSection } from './pages/ApplicationSettingsPage';
import { defaultPreferences, orderedCards } from '../shared/preferences/preferences.mjs';
import type { Preferences } from '../shared/preferences/preferences.mjs';
import { LanguageContext, translate, errorMessage } from './preferences/i18n';

const initial: AppSnapshot = {
  data: {
    version: 1,
    workspaces: [{ id: 'personal', name: 'Personal' }],
    apps: [],
    selectedWorkspaceId: 'personal',
  },
  activeAppId: null,
  externalLinkRequests: [],
};

type Page =
  | 'documentation'
  | 'hibernation'
  | 'configuration'
  | 'quick'
  | 'permissions'
  | 'downloads'
  | 'resources'
  | 'home'
  | 'catalog'
  | 'app'
  | 'workspace'
  | 'manage'
  | 'import'
  | 'shortcuts'
  | 'dashboard'
  | 'settings'
  | 'controls'
  | 'services'
  | 'workspaces';
export function App() {
  const [snapshot, updateSnapshot] = useState<AppSnapshot>(initial);
  const [externalLinkRequests, setExternalLinkRequests] = useState<ExternalLinkRequest[]>([]);
  const setSnapshot=useCallback((value:SetStateAction<AppSnapshot>)=>updateSnapshot(previous=>{
    const next=typeof value==='function'?value(previous):value;
    return mergeLifecycleSnapshot(previous,next);
  }),[]);
  const [appStates, setAppStates] = useState<Record<string, AppLoadState>>({});
  const [page, setPage] = useState<Page>('dashboard');
  const quickReturn = useRef<Page>('dashboard');
  const quickOrigin = useRef<HTMLElement | null>(null);
  const restoreQuickFocus = useRef(false);
  const [managementWorkspace, setManagementWorkspace] = useState<string | undefined>();
  const [editReturn, setEditReturn] = useState<Page>('services');
  const [removalRequested, setRemovalRequested] = useState(0);
  const [hibernationServiceId, setHibernationServiceId] = useState<string | null>(null);
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [editingWorkspaceId, setEditingWorkspaceId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AppInput>({ name: '', url: '', workspaceId: 'personal' });
  const [draftKey, setDraftKey] = useState('custom');
  const [catalogWorkspace, setCatalogWorkspace] = useState<string | null | undefined>();
  const [previewUrl, setPreviewUrl] = useState('');
  const appDrafts = useRef(new Map<string, AppInput>());
  const [error, setError] = useState('');
  const [dismissedNotices, setDismissedNotices] = useState('');
  const noticeKey = (snapshot.profileNotices ?? []).join('\n');
  const [busy, setBusy] = useState(false);
  const [accountsRefreshing, setAccountsRefreshing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const draftBaseline = useRef('');
  const navigationOrigin = useRef<HTMLElement | null>(null);
  const [pendingNavigation, setPendingNavigation] = useState<(() => void) | null>(null);
  const active = snapshot.data.apps.find((app) => app.id === snapshot.activeAppId);
  const secondary = snapshot.data.apps.find(a=>a.id===snapshot.preferences?.split.secondaryId && a.id!==active?.id && (!a.workspaceId || !snapshot.preferences?.hiddenWorkspaces.includes(a.workspaceId)));
  const appState = active ? appStates[active.id] : undefined;
  const serviceSuspended = Boolean(active && snapshot.suspendedIds?.includes(active.id));
  const failure = appState?.status === 'failed' ? loadError(appState.error ?? -2) : null;
  const editingApp = snapshot.data.apps.find((app) => app.id === editingAppId);
  const editingWorkspace = snapshot.data.workspaces.find(
    (workspace) => workspace.id === editingWorkspaceId,
  );
  const savedPreferences = snapshot.preferences ?? defaultPreferences();
  useEffect(() => {
    if (page !== 'workspace' || !editingWorkspaceId) return;
    let cancelled = false;
    setAccountsRefreshing(true);
    void window.rokko.refreshWorkspaceAccounts(editingWorkspaceId)
      .then(value => { if (!cancelled) setSnapshot(value); })
      .catch(error => { if (!cancelled) setError(errorMessage(error)); })
      .finally(() => { if (!cancelled) setAccountsRefreshing(false); });
    return () => { cancelled = true; setAccountsRefreshing(false); };
  }, [page, editingWorkspaceId, setSnapshot]);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>('appearance');
  const [preferencesDraft, setPreferencesDraft] = useState<Preferences | null>(null);
  const preferences = page === 'settings' && preferencesDraft ? preferencesDraft : savedPreferences;
  useEffect(() => {
    if (page !== 'settings') setPreferencesDraft(null);
  }, [page]);
  const contentRef = useServiceViewport(
    page,
    preferences.dock,
    snapshot.activeAppId,
    snapshot.data.selectedWorkspaceId,
    Boolean(active),
  );
  const t = (message: string, values?: Record<string, string | number>) =>
    translate(preferences.language, message, values);
  const [systemDark, setSystemDark] = useState(matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const change = () => setSystemDark(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    document.documentElement.lang = preferences.language;
  }, [preferences.language]);

  useEffect(() => window.rokko.onExternalLinkRequests(setExternalLinkRequests), []);
  useEffect(() => {
    void window.rokko
      .getSnapshot()
      .then((value) => {
        setSnapshot(value);
        setExternalLinkRequests(value.externalLinkRequests ?? []);
        setAppStates(value.appStates ?? {});
        setPage(value.activeAppId ? 'home' : 'dashboard');
      })
      .catch((e) => setError(errorMessage(e)));
  }, [setSnapshot]);
  useEffect(
    () =>
      window.rokko.onAppState((id, state) =>
        setAppStates((previous) => {
          const next = { ...previous };
          if (state) next[id] = state;
          else delete next[id];
          return next;
        }),
      ),
    [],
  );
  useEffect(
    () =>
      window.rokko.onSnapshot((value) => {
        setSnapshot(value);
        setPage(value.activeAppId ? 'home' : 'dashboard');
      }),
    [setSnapshot],
  );
  useEffect(()=>window.rokko.onLifecycle(state=>setSnapshot(previous=>({...previous,...state}))),[setSnapshot]);
  const run = useCallback(async (action: () => Promise<AppSnapshot>, nextPage?: Page) => {
    setBusy(true);
    setError('');
    try {
      setSnapshot(await action());
      if (nextPage) {
        setDirty(false);
        setPendingNavigation(null);
        setPage(nextPage === 'manage' ? 'services' : nextPage);
      }
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, [setSnapshot]);
  useEffect(() => {
    const online = () => {
      void window.rokko.recoverConnections().catch(() => {});
    };
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, []);
  useEffect(
    () =>
      window.rokko.onPermissions((permissionState) =>
        setSnapshot((previous) => ({ ...previous, permissionState })),
      ),
    [setSnapshot],
  );
  const browserAction = async (action: () => Promise<void>): Promise<void> => {
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  function requestNavigation(action: () => void) {
    if (dirty) {
      navigationOrigin.current =
        contentRef.current?.querySelector<HTMLInputElement>('input:not([type=checkbox]),select') ??
        null;
      setPendingNavigation(() => action);
    } else {
      setPendingNavigation(null);
      action();
    }
  }
  function navigate(nextPage: Page, workspaceId?: string | null) {
    requestNavigation(() => {
      setError('');
      if (nextPage === 'catalog') setCatalogWorkspace(page === 'app' ? catalogWorkspace : workspaceId);
      setPage(nextPage === 'manage' ? 'services' : nextPage);
    });
  }
  function openQuickSwitch() {
    if (page === 'quick' || document.querySelector('dialog[open]')) return;
    requestNavigation(() => {
      quickReturn.current = page;
      quickOrigin.current = document.activeElement as HTMLElement | null;
      setPage('quick');
    });
  }
  function closeQuickSwitch() {
    restoreQuickFocus.current = true;
    setPage(quickReturn.current);
  }
  useEffect(() => window.rokko.onQuickSwitch(openQuickSwitch));
  useEffect(() => {
    if (!restoreQuickFocus.current || page === 'quick') return;
    restoreQuickFocus.current = false;
    if (page === 'home') void window.rokko.focusService();
    else {
      const origin = quickOrigin.current;
      (origin?.isConnected ? origin : origin?.id ? document.getElementById(origin.id) : null)?.focus();
    }
  }, [page]);
  function openApp(template?: ServiceTemplate, existing?: WebApp, remove = false) {
    requestNavigation(() => {
      setRemovalRequested((value) => (remove ? value + 1 : 0));
      const key = `${template?.id ?? 'custom'}${catalogWorkspace === undefined ? '' : ':' + (catalogWorkspace ?? 'global')}`;
      setEditReturn(
        page === 'workspaces' || page === 'services' || page === 'dashboard' ? page : 'services',
      );
      setEditingAppId(existing?.id ?? null);
      setDraftKey(key);
      const value = existing
        ? {
            name: existing.name,
            url: existing.url,
            workspaceId: existing.workspaceId,
            icon: existing.icon,
            notificationOrigin: existing.notificationOrigin,
            shareWorkspaceSession: sharesWorkspace(existing),
          }
        : (appDrafts.current.get(key) ?? {
            name: template?.name ?? '',
            url: template?.url ?? '',
            workspaceId: catalogWorkspace === undefined ? snapshot.data.selectedWorkspaceId : catalogWorkspace,
            shareWorkspaceSession: true,
          });
      setDraft(value);
      draftBaseline.current = JSON.stringify(value);
      setDirty(false);
      setPreviewUrl(existing?.url ?? template?.url ?? '');
      setPage('app');
    });
  }
  function changeDraft(value: AppInput) {
    setDraft(value);
    setDirty(JSON.stringify(value) !== draftBaseline.current);
    if (!editingAppId) appDrafts.current.set(draftKey, value);
  }
  function openWorkspace(workspace?: Workspace, remove = false) {
    requestNavigation(() => {
      setRemovalRequested((value) => (remove ? value + 1 : 0));
      setDirty(false);
      setEditReturn(page === 'dashboard' ? 'dashboard' : 'workspaces');
      setEditingWorkspaceId(workspace?.id ?? null);
      setPage('workspace');
    });
  }
  async function saveApp() {
    if (
      await run(
        () =>
          editingAppId ? window.rokko.updateApp(editingAppId, draft) : window.rokko.addApp(draft),
        editingAppId ? editReturn : 'home',
      )
    )
      appDrafts.current.delete(draftKey);
  }
  const savePreferences = (value: Preferences) =>
    run(() =>
      window.rokko.setPreferences({
        ...value,
        cardOrder: value.cardOrder.filter(
          (id) => id === 'global' || snapshot.data.workspaces.some((w) => w.id === id),
        ),
        hiddenWorkspaces: value.hiddenWorkspaces.filter((id) =>
          snapshot.data.workspaces.some((w) => w.id === id),
        ),
      }),
    );
  function manageServices(workspaceId?: string) {
    setManagementWorkspace(workspaceId);
    navigate('services');
  }
  async function openService(service: WebApp) {
    if (service.workspaceId && preferences.hiddenWorkspaces.includes(service.workspaceId)) {
      if (
        !(await savePreferences({
          ...preferences,
          hiddenWorkspaces: preferences.hiddenWorkspaces.filter((id) => id !== service.workspaceId),
        }))
      )
        return;
    }
    await run(() => window.rokko.selectApp(service.id), 'home');
  }
  function openHibernation(serviceId: string | null = null) {
    requestNavigation(() => {
      setHibernationServiceId(serviceId);
      setPage('hibernation');
      setError('');
    });
  }
  async function contextMenu(input: ContextMenuRequest) {
    try {
      const action = await window.rokko.showContextMenu(input);
      if (!action) return;
      const service = snapshot.data.apps.find((a) => a.id === input.id);
      const workspace = snapshot.data.workspaces.find((w) => w.id === input.id);
      if (input.kind === 'service' && service) {
        if (action === 'open')
          requestNavigation(() => {
            void openService(service);
          });
        else if (action === 'suspend') await run(() => window.rokko.suspendService(service.id));
        else if (action === 'resume')
          requestNavigation(() => {
            void (async () => {
              if (await run(() => window.rokko.resumeService(service.id))) await openService(service);
            })();
          });
        else if (action === 'hibernation') openHibernation(service.id);
        else if (action === 'controls')
          requestNavigation(() => {
            void run(() => window.rokko.selectApp(service.id), 'controls');
          });
        else if (action === 'remove') openApp(undefined, service, true);
        else if (action === 'edit') openApp(undefined, service);
        else if (action === 'browser')
          await browserAction(() => window.rokko.openExternal(service.url));
      } else if (action === 'services') manageServices(input.id);
      else if (workspace && action === 'remove') openWorkspace(workspace, true);
      else if (workspace && action === 'reorder') navigate('dashboard');
      else if (workspace && action === 'edit') openWorkspace(workspace);
      else if (workspace && (action === 'hide' || action === 'show'))
        await savePreferences({
          ...preferences,
          hiddenWorkspaces:
            action === 'show'
              ? preferences.hiddenWorkspaces.filter((id) => id !== workspace.id)
              : [...new Set([...preferences.hiddenWorkspaces, workspace.id])],
        });
    } catch (error) {
      setError(errorMessage(error));
    }
  }


  if (snapshot.recovery)
    return (
      <LanguageContext value={preferences.language}>
        <DesignStyles
          seed={preferences.seed}
          dark={preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark)}
        />
        <ThemedTooltip />
        <div className="app-shell">
          <main className="work-area">
              <div className="web-content" ref={contentRef}>
              <RecoveryPage
                recovery={snapshot.recovery}
                busy={busy}
                error={error}
                onRecover={(action) => void run(() => window.rokko.recoverProfile(action), 'home')}
              />
            </div>
            {externalLinkRequests[0] && (
              <ExternalLinkDialog
                key={externalLinkRequests[0].id}
                request={externalLinkRequests[0]}
                onResolve={action => {
                  void window.rokko
                    .resolveExternalLinkRequest(externalLinkRequests[0].id, action)
                    .catch(error => setError(errorMessage(error)));
                }}
              />
            )}
          </main>
        </div>
      </LanguageContext>
    );
  return (
    <LanguageContext value={preferences.language}>
      <DesignStyles
        seed={preferences.seed}
        dark={preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark)}
      />
      <ThemedTooltip overService={page === 'home' && snapshot.activeAppId !== null} />
      <div className={`app-shell dock-${preferences.dock}`}>
        <Dock
          data={snapshot.data}
          lifecycle={{...snapshot,appStates}}
          preferences={preferences}
          disabled={busy}
          activeId={snapshot.activeAppId}
          page={page}
          onHome={() =>
            requestNavigation(() => {
              void run(() => window.rokko.selectApp(null), 'dashboard');
            })
          }
          onSettings={() => navigate('settings')}
          onSearch={openQuickSwitch}
          onApp={(id) =>
            requestNavigation(() => {
              void run(() => window.rokko.selectApp(id), 'home');
            })
          }
          onMoveApp={(id, target, after) => run(() => window.rokko.moveApp(id, target, after))}
          onMoveWorkspace={(id, target, after) => {
            const order = orderedCards(snapshot.data, savedPreferences).filter(value => value !== id);
            order.splice(order.indexOf(target) + (after ? 1 : 0), 0, id);
            return savePreferences({ ...savedPreferences, cardOrder: order });
          }}
          onContext={(input) => void contextMenu(input)}
        />
        <main className="work-area">
          {page !== 'permissions' && Boolean(snapshot.permissionState?.requests.length) && (
            <section className="inline-confirm" role="status">
              <p>{t('A service is requesting device access.')}</p>
              <Button variant="secondary" onClick={() => navigate('permissions')}>
                {t('Review permissions')}
              </Button>
            </section>
          )}
          {noticeKey && noticeKey !== dismissedNotices && (
            <section className="inline-confirm" role="status">
              {(snapshot.profileNotices ?? []).map((message) => (
                <p key={message}>{t(message)}</p>
              ))}
              <Button variant="secondary" onClick={() => setDismissedNotices(noticeKey)}>
                {t('Dismiss')}
              </Button>
            </section>
          )}
          {pendingNavigation && (
            <section className="inline-confirm" aria-labelledby="unsaved-title">
              <h2 id="unsaved-title">{t('Unsaved changes')}</h2>
              <p>{t('Leave this page without saving your changes?')}</p>
              <div className="page-actions">
                <Button
                  autoFocus
                  onClick={() => {
                    setPendingNavigation(null);
                    requestAnimationFrame(() => navigationOrigin.current?.focus());
                  }}
                >
                  {t('Continue editing')}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    const action = pendingNavigation;
                    setPendingNavigation(null);
                    setDirty(false);
                    if (page === 'app' && !editingAppId) appDrafts.current.delete(draftKey);
                    setPreferencesDraft(null);
                    action();
                  }}
                >
                  {t('Discard changes')}
                </Button>
              </div>
            </section>
          )}
          {error && (
            <div role="alert" className="inline-error">
              <p>{t(error)}</p>
              <button
                className="icon-btn"
                aria-label={t('Dismiss error')}
                onClick={() => setError('')}
              >
                <Icon name="close" size={15} />
              </button>
            </div>
          )}
          {page === 'home' && active && secondary && <SplitToolbar primary={active} secondary={secondary}
            onClose={()=>void run(()=>window.rokko.setSplit(null,savedPreferences.split.ratio))} />}
          <PageNavigationContext value={{ disabled: busy, onBack: page === 'home' || page === 'dashboard' ? undefined : () =>
            navigate(page === 'app' ? editingAppId ? editReturn : 'catalog' : page === 'workspace' ? editReturn : active ? 'home' : 'dashboard') }}>
          <div className="web-content" ref={contentRef}>
            {page === 'quick' && <QuickSwitchPage data={snapshot.data}
              onClose={closeQuickSwitch} onCommand={navigate}
              onService={service => void openService(service)}
              onWorkspace={workspace => void run(() => window.rokko.selectWorkspace(workspace.id), 'dashboard')} />}
            {(page === 'dashboard' || (page === 'home' && !active)) && (
              <DashboardPage
                data={snapshot.data}
                preferences={preferences}
                onNewWorkspace={() => openWorkspace()}
                onCatalog={() => navigate('catalog')}
                onImport={() => navigate('import')}
                onOrganize={(id) => manageServices(id)}
              />
            )}
            {(page === 'services' || page === 'workspaces') && (
              <ManagementPage
                key={page + (managementWorkspace ?? '')}
                mode={page}
                onMode={navigate}
                onMove={(mode, id, target, after) => {
                  if (mode === 'services') return run(() => window.rokko.moveApp(id, target, after));
                  const order = orderedCards(snapshot.data, savedPreferences).filter(value => value !== id);
                  order.splice(order.indexOf(target) + (after ? 1 : 0), 0, id);
                  return savePreferences({ ...savedPreferences, cardOrder: order });
                }}
                onContext={(input) => void contextMenu(input)}
                data={snapshot.data}
                preferences={preferences}
                initialWorkspace={managementWorkspace}
                busy={busy}
                onOpen={(service) => void openService(service)}
                onEditApp={(service) => openApp(undefined, service)}
                onEditWorkspace={openWorkspace}
                onCatalog={() => navigate('catalog')}
                onNewWorkspace={() => openWorkspace()}
                onVisibility={(workspace) =>
                  void savePreferences({
                    ...preferences,
                    hiddenWorkspaces: preferences.hiddenWorkspaces.includes(workspace.id)
                      ? preferences.hiddenWorkspaces.filter((id) => id !== workspace.id)
                      : [...preferences.hiddenWorkspaces, workspace.id],
                  })
                }
              />
            )}
            {page === 'settings' && (
              <ApplicationSettingsPage
                initialSection={settingsSection} onSectionChange={setSettingsSection}
                preferences={preferences}
                browserLanguage={snapshot.browserLanguage ?? preferences.language}
                busy={busy}
                dirty={Boolean(preferencesDraft) && (['theme','seed','dock','language'] as const).some(key => preferences[key] !== savedPreferences[key])}
                onChange={(value) => {
                  setPreferencesDraft(value);
                  setDirty(JSON.stringify(value) !== JSON.stringify(savedPreferences));
                }}
                onSave={() => {
                  void savePreferences({ ...savedPreferences, theme:preferences.theme, seed:preferences.seed, dock:preferences.dock, language:preferences.language }).then((saved) => {
                    if (saved) {
                      setPreferencesDraft(null);
                      setDirty(false);
                    }
                  });
                }}
                onCancel={() => {
                  setPreferencesDraft(null);
                  setDirty(false);
                  setError('');
                  setPendingNavigation(null);
                }}
                onDirty={setDirty}
                renderSection={(section,onSectionDirty) => {
                  if(section==='services') return <SettingsWorkspacePanel snapshot={snapshot} onUpdate={setSnapshot} onDirty={onSectionDirty}
                    onEdit={service=>openApp(undefined,service)} onOpen={service=>{void openService(service);}} onNew={()=>openWorkspace()} onAdd={workspaceId=>navigate('catalog',workspaceId)}/>;
                  if(section==='data') return <SettingsDataPanel snapshot={snapshot} onImported={setSnapshot} onDirty={onSectionDirty}/>;
                  if(section==='help') return <><DocumentationLink onOpen={()=>navigate('documentation')}/><KeyboardShortcutsPage/></>;
                  if(section==='downloads') return <DownloadsPage services={snapshot.data.apps}/>;
                  return <ResourcesPage services={snapshot.data.apps} workspaces={snapshot.data.workspaces}/>;
                }}
              />
            )}
            {page === 'controls' && active && (
              <ServiceControlsPage
                onHibernation={() => openHibernation(active.id)}
                name={active.name}
                tools={<ServiceTools snapshot={{...snapshot,appStates}} onUpdate={setSnapshot}/>}
                suspended={serviceSuspended}
                onPermissions={() => navigate('permissions')}
                onDownloads={() => navigate('downloads')}
                onSuspend={() =>
                  void run(
                    () =>
                      serviceSuspended
                        ? window.rokko.resumeService(active.id)
                        : window.rokko.suspendService(active.id),
                    'home',
                  )
                }
                canGoBack={appState?.canGoBack}
                canGoForward={appState?.canGoForward}
                onBack={() => {
                  void browserAction(() => window.rokko.goBack());
                  navigate('home');
                }}
                onForward={() => {
                  void browserAction(() => window.rokko.goForward());
                  navigate('home');
                }}
                onReload={() => {
                  void browserAction(() => window.rokko.reload());
                  navigate('home');
                }}
                onBrowser={() =>
                  void browserAction(() => window.rokko.openExternal(appState?.url ?? active.url))
                }
                onEdit={() => openApp(undefined, active)}
              />
            )}
            {page === 'home' && active && !secondary && serviceSuspended && (
              <SuspendedServicePage
                reason={snapshot.suspensionReasons?.[active.id]}
                busy={busy}
                onResume={() => void run(() => window.rokko.resumeService(active.id), 'home')}
              />
            )}
            {page === 'home' && active && !secondary && !serviceSuspended && failure && (
              <ServiceErrorPage
                failure={failure}
                onRetry={() => void browserAction(() => window.rokko.reload())}
                onBrowser={() =>
                  void browserAction(() => window.rokko.openExternal(appState?.url ?? active.url))
                }
                onEdit={() => openApp(undefined, active)}
              />
            )}
            {page === 'permissions' && (
              <PermissionsPage
                state={snapshot.permissionState ?? { requests: [], grants: [] }}
                services={snapshot.data.apps}
                onRevoke={(id) => void run(() => window.rokko.revokePermissions(id))}
              />
            )}
            {page === 'home' && active && secondary && <SplitSurface key={active.id+secondary.id} snapshot={{...snapshot,appStates}} primary={active} secondary={secondary} onUpdate={setSnapshot} onError={e=>setError(errorMessage(e))}/>}
            {page === 'hibernation' && (
              <HibernationPage
                key={hibernationServiceId ?? 'general'}
                service={snapshot.data.apps.find(service => service.id === hibernationServiceId)}
                snapshot={snapshot}
                busy={busy}
                onDirty={setDirty}
                onSave={policy => run(() => window.rokko.setPreferences({ ...savedPreferences, hibernation: policy }))}
              />
            )}
            {page === 'configuration' && <ConfigurationPage onImported={setSnapshot} />}
            {page === 'downloads' && <DownloadsPage services={snapshot.data.apps} />}
            {page === 'resources' && (
              <ResourcesPage
                services={snapshot.data.apps}
                workspaces={snapshot.data.workspaces}
              />
            )}
            {page === 'documentation' && <DocumentationPage onBack={() => navigate('settings')} />}
            {page === 'shortcuts' && <KeyboardShortcutsPage />}
            {page === 'import' && (
              <RamboxImportPage data={snapshot.data} onImported={setSnapshot} />
            )}
            {page === 'catalog' && <CatalogPage onChoose={(template) => openApp(template)} />}
            {page === 'app' && (
              <AppSettingsPage
                key={editingAppId ?? draftKey}
                app={editingApp}
                onHibernation={() => editingApp && openHibernation(editingApp.id)}
                draft={draft}
                onDraft={changeDraft}
                workspaces={snapshot.data.workspaces}
                removalRequested={removalRequested}
                previewUrl={previewUrl}
                busy={busy}
                onError={setError}
                onSave={() => void saveApp()}
                onBack={() => navigate(editingAppId ? editReturn : 'catalog')}
                onRemove={() => {
                  if (editingAppId)
                    void run(() => window.rokko.removeApp(editingAppId), editReturn);
                }}
              />
            )}
            {page === 'workspace' && (
              <WorkspaceSettingsPage
                key={editingWorkspaceId ?? 'new'}
                workspace={editingWorkspace}
                accountsLoading={accountsRefreshing}
                data={snapshot.data}
                removalRequested={removalRequested}
                busy={busy}
                onDirty={setDirty}
                onBack={() => navigate(editReturn)}
                onSave={(name) =>
                  void run(
                    () =>
                      editingWorkspaceId
                        ? window.rokko.renameWorkspace(editingWorkspaceId, name)
                        : window.rokko.addWorkspace(name),
                    editReturn,
                  )
                }
                accounts={onAccountsDirty => editingWorkspace ? (
                  <WorkspaceAccountsPage key={editingWorkspace.id} workspace={editingWorkspace} data={snapshot.data}
                    accounts={savedPreferences.workspaceAccounts} busy={busy || accountsRefreshing} onDirty={onAccountsDirty}
                    onAdd={async input => { setBusy(true); try { setSnapshot(await window.rokko.addWorkspaceAccount(editingWorkspace.id, input)); return true; } finally { setBusy(false); } }}
                    onOpen={id => { void run(() => window.rokko.openWorkspaceAccount(editingWorkspace.id, id)); }}
                    onForget={async id => { setBusy(true); try { setSnapshot(await window.rokko.forgetWorkspaceAccount(editingWorkspace.id, id)); return true; } finally { setBusy(false); } }}
                    onReset={async () => { setBusy(true); try { setSnapshot(await window.rokko.resetWorkspaceSession(editingWorkspace.id)); return true; } finally { setBusy(false); } }} />
                ) : null}
                onRemove={() => {
                  if (editingWorkspaceId)
                    void run(
                      () => window.rokko.removeWorkspace(editingWorkspaceId),
                      editReturn,
                    );
                }}
              />
            )}
          </div>
          </PageNavigationContext>
          {externalLinkRequests[0] && (
            <ExternalLinkDialog
              key={externalLinkRequests[0].id}
              request={externalLinkRequests[0]}
              onResolve={action => {
                void window.rokko
                  .resolveExternalLinkRequest(externalLinkRequests[0].id, action)
                  .catch(error => setError(errorMessage(error)));
              }}
            />
          )}
        </main>
      </div>
    </LanguageContext>
  );
}
