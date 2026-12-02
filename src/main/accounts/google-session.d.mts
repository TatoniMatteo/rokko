export interface GoogleSessionAccount { email: string; id: string }
export function canonicalGoogleEmail(value: string): string;
export function parseGoogleAccounts(text: unknown): GoogleSessionAccount[];
export function readGoogleAccounts(owner: Pick<Electron.Session, 'fetch'>, signal: AbortSignal): Promise<GoogleSessionAccount[]>;
export function beginGoogleSignIn(options: {
  owner: Pick<Electron.Session, 'fetch' | 'cookies'>; email: string; openWindow: () => Electron.BrowserWindow;
  verify?: (owner: Pick<Electron.Session, 'fetch' | 'cookies'>, signal: AbortSignal) => Promise<GoogleSessionAccount[]>;
}): { result: Promise<GoogleSessionAccount>; cancel: () => void; check: () => void };

export function mergeGoogleAccounts(current: import('../../shared/accounts/accounts.mjs').WorkspaceAccount[],
  workspaceId: string, identities: GoogleSessionAccount[], now: number,
  newId: () => string): import('../../shared/accounts/accounts.mjs').WorkspaceAccount[];
