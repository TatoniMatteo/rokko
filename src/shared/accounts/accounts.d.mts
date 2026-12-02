import type { AppData, WebApp } from '../contracts/model';
export interface WorkspaceAccountInput { username: string; provider: 'google' | 'microsoft' | 'custom'; url?: string }
export interface WorkspaceAccount extends WorkspaceAccountInput {
  providerId?: string; verifiedAt?: number | null;
  id: string; workspaceId: string; url: string; createdAt: number; lastOpenedAt: number | null;
}
export const accountProviders: Record<WorkspaceAccountInput['provider'], { name: string; url: string }>;
export function accountInput(input: unknown): WorkspaceAccountInput & { url: string };
export function validateAccounts(input?: unknown): WorkspaceAccount[];
export function workspaceSessionServices(data: AppData, workspaceId: string): WebApp[];
