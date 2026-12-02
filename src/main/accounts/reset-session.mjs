import { workspaceSessionServices } from '../../shared/accounts/accounts.mjs';
import { workspacePartition } from '../../shared/apps/sessions.mjs';
/** Clear one Chromium partition, after its service views and owned popups are closed. */
export async function resetWorkspaceSession(data, workspaceId, { closeService, getSession }) {
  const services = workspaceSessionServices(data, workspaceId);
  for (const service of services) await closeService(service.id);
  const target = getSession(workspacePartition(workspaceId));
  await target.closeAllConnections();
  await target.clearStorageData();
  await target.clearAuthCache();
  await target.clearCache();
}
