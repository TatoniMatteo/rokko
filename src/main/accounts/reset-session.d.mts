import type { AppData } from '../../shared/contracts/model';
export function resetWorkspaceSession(data: AppData, workspaceId: string, dependencies: {
  closeService: (id: string) => Promise<void>;
  getSession: (partition: string) => Pick<Electron.Session, 'closeAllConnections' | 'clearStorageData' | 'clearAuthCache' | 'clearCache'>;
}): Promise<void>;
