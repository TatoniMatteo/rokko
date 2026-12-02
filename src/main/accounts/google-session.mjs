// Wire fields follow Chromium's google_apis/gaia/list_accounts_response.proto.
// This is a Google browser-session interface, not an OAuth token flow.
const listUrl = 'https://accounts.google.com/ListAccounts?json=standard&laf=b64bin';
export function canonicalGoogleEmail(value) {
  const email = value.trim().toLowerCase();
  const [local, domain] = email.split('@');
  return domain === 'gmail.com' || domain === 'googlemail.com' ? `${local.replaceAll('.', '')}@gmail.com` : email;
}
function fields(bytes) {
  let offset = 0;
  const result = [];
  function integer() {
    let value = 0, multiplier = 1;
    for (let count = 0; count < 8 && offset < bytes.length; count++) {
      const byte = bytes[offset++];
      value += (byte & 127) * multiplier;
      if (!Number.isSafeInteger(value)) throw new Error('Invalid Google session response.');
      if (!(byte & 128)) return value;
      multiplier *= 128;
    }
    throw new Error('Invalid Google session response.');
  }
  while (offset < bytes.length) {
    const tag = integer(), number = Math.floor(tag / 8), type = tag % 8;
    if (!number) throw new Error('Invalid Google session response.');
    if (type === 0) result.push([number, integer()]);
    else if (type === 2) {
      const length = integer();
      if (offset + length > bytes.length) throw new Error('Invalid Google session response.');
      result.push([number, bytes.subarray(offset, offset + length)]); offset += length;
    } else if (type === 1 || type === 5) {
      offset += type === 1 ? 8 : 4;
      if (offset > bytes.length) throw new Error('Invalid Google session response.');
    } else throw new Error('Invalid Google session response.');
  }
  return result;
}
export function parseGoogleAccounts(text) {
  if (typeof text !== 'string' || text.length > 262144 || !/^[A-Za-z0-9+/=\s]*$/.test(text)) {
    throw new Error('Invalid Google session response.');
  }
  const accounts = [], ids = new Set();
  for (const [number, payload] of fields(Buffer.from(text, 'base64'))) {
    if (number !== 1) continue;
    if (!Buffer.isBuffer(payload)) throw new Error('Invalid Google session response.');
    const values = new Map(fields(payload));
    const emailBytes = values.get(3), idBytes = values.get(10);
    if (!Buffer.isBuffer(emailBytes) || !Buffer.isBuffer(idBytes)) continue;
    const email = emailBytes.toString('utf8'), id = idBytes.toString('utf8');
    // Unlike Chromium's backward-compatible default, an explicit valid-session flag is required.
    if (values.get(9) !== 1 || values.get(14) === 1 || values.get(15) === 0) continue;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !/^[\w-]{1,128}$/.test(id) || ids.has(id)) {
      throw new Error('Invalid Google session response.');
    }
    ids.add(id); accounts.push({ email, id });
    if (accounts.length > 100) throw new Error('Invalid Google session response.');
  }
  return accounts;
}
export async function readGoogleAccounts(owner, signal) {
  const response = await owner.fetch(listUrl, { method: 'POST', body: ' ', credentials: 'include',
    headers: { 'content-type': 'application/x-www-form-urlencoded' }, redirect: 'error', cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) });
  if (!response.ok) throw new Error('Could not verify the Google session.');
  return parseGoogleAccounts(await response.text());
}
export function beginGoogleSignIn({ owner, email, openWindow, verify = readGoogleAccounts }) {
  const controller = new AbortController();
  let popup, settled = false, checking = false, scheduled;
  let resolve, reject;
  const result = new Promise((yes, no) => { resolve = yes; reject = no; });
  const timeout = setTimeout(() => finish(new Error('Could not verify the Google session.')), 600000);
  timeout.unref?.();
  function cleanup() {
    clearTimeout(timeout); clearTimeout(scheduled);
    owner.cookies.removeListener('changed', cookiesChanged);
    popup?.webContents.removeListener('did-stop-loading', schedule);
    popup?.webContents.removeListener('did-navigate', schedule);
    popup?.webContents.removeListener('did-navigate-in-page', schedule);
    popup?.webContents.removeListener('destroyed', cancelled);
    popup?.removeListener('closed', cancelled);
    controller.abort();
  }
  function finish(error, account) {
    if (settled) return;
    settled = true; cleanup();
    if (popup && !popup.isDestroyed()) popup.close();
    if (error) reject(error); else resolve(account);
  }
  function cancelled() { finish(new Error('Account sign-in cancelled. No account was added.')); }
  function schedule() {
    if (settled) return;
    clearTimeout(scheduled);
    scheduled = setTimeout(() => { void check(); }, 300);
  }
  function cookiesChanged(_event, cookie) {
    if ((cookie.domain === 'google.com' || cookie.domain === '.google.com' || cookie.domain.endsWith('.google.com')) &&
        /^(?:SID|LSID|SSID|HSID|SAPISID|__Secure-[13]PSID)$/.test(cookie.name)) schedule();
  }
  async function check() {
    if (settled || checking) return;
    checking = true;
    try {
      const accounts = await verify(owner, controller.signal);
      if (settled) return;
      const account = accounts.find(account => canonicalGoogleEmail(account.email) === canonicalGoogleEmail(email));
      if (account) { finish(null, account); return; }
    } catch { /* A navigation or temporary network error is not proof of a completed sign-in. */ }
    finally { checking = false; }
    if (!settled && !popup) {
      try {
        popup = openWindow();
        popup.on('closed', cancelled);
        popup.webContents.on('destroyed', cancelled);
        popup.webContents.on('did-stop-loading', schedule);
        popup.webContents.on('did-navigate', schedule);
        popup.webContents.on('did-navigate-in-page', schedule);
      } catch { finish(new Error('Could not open the Google sign-in window.')); }
    }
    if (!settled) {
      clearTimeout(scheduled);
      scheduled = setTimeout(() => { void check(); }, 2000);
    }
  }
  owner.cookies.on('changed', cookiesChanged);
  void check();
  return { result, cancel: cancelled, check: schedule };
}

/** Reconcile verified identities without removing historical references or changing other workspaces. */
export function mergeGoogleAccounts(current, workspaceId, identities, now, newId) {
  const rows = [...current];
  for (const identity of identities) {
    const index = rows.findIndex(account => account.workspaceId === workspaceId && account.provider === 'google' &&
      (account.providerId === identity.id || canonicalGoogleEmail(account.username) === canonicalGoogleEmail(identity.email)));
    if (index < 0 && rows.length >= 300) throw new Error('Maximum number of accounts reached.');
    const previous = index < 0 ? undefined : rows[index];
    const account = { ...previous, id: previous?.id ?? newId(), workspaceId, username: identity.email,
      provider: 'google', url: 'https://accounts.google.com/', providerId: identity.id,
      createdAt: previous?.createdAt ?? now, lastOpenedAt: previous?.lastOpenedAt ?? null, verifiedAt: now };
    if (index < 0) rows.push(account); else rows[index] = account;
  }
  return rows;
}
