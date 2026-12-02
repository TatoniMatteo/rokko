import type { Preferences } from '../preferences/preferences.mjs';
import type { ImportRequest, ImportService } from '../import/rambox.mjs';
export interface WebApp {
  id: string;
  name: string;
  url: string;
  workspaceId: string | null;
  partition: string;
  icon?: string;
  notificationOrigin?: string;
}
export interface AppInput { name: string; url: string; workspaceId?: string | null; shareWorkspaceSession?: boolean; icon?: string | null; notificationOrigin?: string | null }
export interface Workspace { id: string; name: string }
export interface AppData {
  version: 1;
  workspaces: Workspace[];
  apps: WebApp[];
  selectedWorkspaceId: string;
}
export interface ProfileRecovery { kind: 'future' | 'legacy' | 'corrupt'; canRestore: boolean }
export type MediaCapability = 'camera'|'microphone'|'screen';
export interface PermissionPrompt {id:string;appId:string;origin:string;capabilities:MediaCapability[];sources?:{id:string;name:string}[]}
export interface PermissionState {requests:PermissionPrompt[];grants:{appId:string;origin:string;capabilities:MediaCapability[]}[]}
export interface ServiceLifecycle {
  lifecycleRevision:number;
  loadedIds:string[];suspendedIds:string[];
  suspensionReasons:Record<string,import('../hibernation/rules.mjs').SuspensionReason>;
}
export interface AppSnapshot {
  lifecycleRevision?:number;
  suspensionReasons?:ServiceLifecycle['suspensionReasons'];
  loadedIds?: string[];
  permissionState?: PermissionState;
  suspendedIds?: string[];
  recovery?: ProfileRecovery;
  profileNotices?: string[];
  data: AppData;
  activeAppId: string | null;
  appStates?: Record<string, AppLoadState>;
  notificationCounts?: Record<string, number>;
  externalLinkRequests?: ExternalLinkRequest[];
  preferences?: Preferences;
  browserLanguage?: string;
}
export interface ExternalLinkRequest {
  id: string;
  appId: string;
  serviceName: string;
  url: string;
  label: string;
  canOpenInApp: boolean;
}
export interface AppLoadState {
  status: 'loading' | 'ready' | 'failed';
  url: string;
  canGoBack: boolean;
  canGoForward: boolean;
  error?: number | 'blocked' | 'crashed';
}
export interface DownloadInfo {id:string;serviceId:string;filename:string;canCancel:boolean;received:number;total:number;state:'progressing'|'interrupted'|'completed'|'cancelled'}
export interface ServiceResourceUsage {
  id: string;
  processId: number | null;
  cpuPercent: number;
  memoryBytes: number;
  sharedWith: string[];
}
export interface ResourceUsageSnapshot {
  sampledAt: number;
  processCount: number;
  total: { cpuPercent: number; memoryBytes: number };
  services: ServiceResourceUsage[];
}
export interface ViewBounds { x: number; y: number; width: number; height: number }
export interface ContextMenuRequest { kind: 'service' | 'workspace' | 'global'; id: string }
export type ContextMenuAction = 'open' | 'suspend' | 'resume' | 'hibernation' | 'edit' | 'reload' | 'browser' | 'services' | 'hide' | 'show' | 'controls' | 'remove' | 'reorder';
export interface RokkoAPI {
  refreshWorkspaceAccounts(workspaceId: string): Promise<AppSnapshot>;
  cancelWorkspaceAccountLogin(workspaceId: string): Promise<void>;
  checkWorkspaceAccountLogin(workspaceId: string): Promise<void>;
  addWorkspaceAccount(workspaceId: string, input: import('../accounts/accounts.mjs').WorkspaceAccountInput): Promise<AppSnapshot>;
  openWorkspaceAccount(workspaceId: string, accountId: string): Promise<AppSnapshot>;
  forgetWorkspaceAccount(workspaceId: string, accountId: string): Promise<AppSnapshot>;
  resetWorkspaceSession(workspaceId: string): Promise<AppSnapshot>;
  onLifecycle(callback:(state:ServiceLifecycle)=>void):()=>void;
  setSplit(secondaryId:string|null,ratio:number):Promise<AppSnapshot>;
  previewSplitRatio(ratio:number):void;
  controlService(id:string,action:'mute'|'unmute'|'reload'|'reset-permissions'|'clear-cache'):Promise<AppSnapshot>;

  exportConfiguration(): Promise<boolean>;
  readConfiguration(): Promise<import('../import/configuration.mjs').Configuration|null>;
  importConfiguration(input:import('../import/configuration.mjs').Configuration,options:import('../import/configuration.mjs').ConfigurationImportOptions):Promise<AppSnapshot & {importSummary:{added:number;skipped:number}}>;

  onQuickSwitch(callback: () => void): () => void;
  onExternalLinkRequests(callback: (requests: ExternalLinkRequest[]) => void): () => void;
  resolveExternalLinkRequest(id: string, action: 'cancel' | 'external' | 'internal'): Promise<void>;
  focusService(): Promise<void>;
  onPermissions(callback:(state:PermissionState)=>void):()=>void;
  respondPermission(id:string,allow:boolean,source?:string):Promise<void>;
  revokePermissions(id:string):Promise<AppSnapshot>;
  suspendService(id: string): Promise<AppSnapshot>;
  resumeService(id: string): Promise<AppSnapshot>;
  recoverConnections(): Promise<void>;
  getDownloads(): Promise<DownloadInfo[]>;
  getResourceUsage(): Promise<ResourceUsageSnapshot>;
  cancelDownload(id:string): Promise<void>;
  onDownloads(callback:(downloads:DownloadInfo[])=>void):()=>void;
  exportDiagnostics(): Promise<boolean>;
  clearDiagnostics(): Promise<void>;
  recoverProfile(action: 'restore' | 'new'): Promise<AppSnapshot>;
  exportProfile(): Promise<boolean>;
  onServiceIcon(callback: (url: string, icon: string) => void): () => void;
  showContextMenu(input: ContextMenuRequest): Promise<ContextMenuAction | null>;
  setPreferences(input: Preferences): Promise<AppSnapshot>;
  moveApp(id: string, targetId: string, after: boolean): Promise<AppSnapshot>;
  restart(): Promise<void>;
  readRambox(port: number, token: string): Promise<ImportService[]>;
  importRambox(input: ImportRequest): Promise<AppSnapshot>;
  onAppState(callback: (id: string, state: AppLoadState | null) => void): () => void;
  onSnapshot(callback: (snapshot: AppSnapshot) => void): () => void;
  getSnapshot(): Promise<AppSnapshot>;
  addApp(input: AppInput): Promise<AppSnapshot>;
  addWorkspace(name: string): Promise<AppSnapshot>;
  selectWorkspace(id: string): Promise<AppSnapshot>;
  selectApp(id: string | null): Promise<AppSnapshot>;
  removeApp(id: string): Promise<AppSnapshot>;
  updateApp(id: string, input: AppInput): Promise<AppSnapshot>;
  renameWorkspace(id: string, name: string): Promise<AppSnapshot>;
  removeWorkspace(id: string): Promise<AppSnapshot>;
  reorderApp(id: string, direction: -1 | 1): Promise<AppSnapshot>;
  testNotification(id: string): Promise<void>;
  getServiceIcon(url: string): Promise<string | null>;
  updateBounds(bounds: ViewBounds): void;
  setDockTooltip(bounds: ViewBounds | null): void;
  setOverlayOpen(open: boolean): void;
  goBack(): Promise<void>;
  goForward(): Promise<void>;
  reload(): Promise<void>;
  openExternal(url: string): Promise<void>;
}
