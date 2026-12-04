import { AccountModal } from '../components/AccountModal';
import { useContext, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { AppData, Workspace } from '../../shared/contracts/model';
import type { WorkspaceAccount, WorkspaceAccountInput } from '../../shared/accounts/accounts.mjs';
import { accountInput, accountProviders, workspaceSessionServices } from '../../shared/accounts/accounts.mjs';
import { Button, TextField, SelectField } from '../components/ui';
import { LanguageContext, useI18n, errorMessage } from '../preferences/i18n';
import { Icon } from '../components/Icon';
import { ServiceIcon } from '../components/ServiceIcon';
import './workspace-accounts.css';

export function WorkspaceAccountsPage({ workspace, data, accounts, busy, onAdd, onOpen, onForget, onReset, onDirty }: {
  workspace: Workspace; data: AppData; accounts: WorkspaceAccount[]; busy: boolean;
  onAdd: (input: WorkspaceAccountInput) => Promise<boolean>;
  onOpen: (id: string) => void; onForget: (id: string) => Promise<boolean>;
  onReset: () => Promise<boolean>; onDirty: (dirty: boolean) => void;
}) {
  const t = useI18n();
  const language = useContext(LanguageContext);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [confirmation, setConfirmation] = useState<'reset' | WorkspaceAccount | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const confirmationOrigin = useRef<HTMLElement | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const services = workspaceSessionServices(data, workspace.id);
  const rows = accounts.filter(account => account.workspaceId === workspace.id);
  const label = (account: WorkspaceAccount) => account.provider === 'custom'
    ? new URL(account.url).hostname : accountProviders[account.provider].name;
  const filtered = rows.filter(account => `${account.username} ${label(account)}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const date = (value: number | null) => value === null ? t('Not opened from Rokko')
    : new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(value);
  useEffect(() => { if (confirmation) cancel.current?.focus(); }, [confirmation]);
  function ask(value: 'reset' | WorkspaceAccount) {
    confirmationOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setError(''); setConfirmation(value);
  }
  function dismiss(forgot = false) {
    setConfirmation(null);
    requestAnimationFrame(() => { (forgot ? search.current : confirmationOrigin.current)?.focus(); });
  }
  function cancelAdd() {
    void window.rokko.cancelWorkspaceAccountLogin(workspace.id);
    setAdding(false); setUsername(''); setError(''); onDirty(false);
  }
  async function add(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(''); setStatus('');
    let input: WorkspaceAccountInput;
    try { input = accountInput({ username, provider: 'google' }); }
    catch (error) {
      setError(errorMessage(error));
      nameInput.current?.focus();
      return;
    }
    try { if (await onAdd(input)) {
      setAdding(false);
      setUsername(''); onDirty(false);
      setStatus('Account connected.');
    } } catch (error) { setError(errorMessage(error)); }
  }
  async function confirm() {
    if (!confirmation || busy) return;
    const reset = confirmation === 'reset';
    setError('');
    try {
    const ok = reset ? await onReset() : await onForget(confirmation.id);
    if (ok) {
      dismiss(!reset);
      setStatus(reset ? 'Workspace session reset. Sign in again through provider management.' : 'Reference removed. Provider logins are unchanged.');
    }
    } catch (error) { setError(errorMessage(error)); }
  }
  return <div className="workspace-accounts-panel">
    <header className="account-panel-heading"><div>
      <h2><Icon name="account"/> {t('Workspace accounts')}</h2><p>{t('One workspace session, multiple accounts per provider.')}</p></div>
      <div className="page-actions"><Button disabled={busy} onClick={() => { setError(''); setAdding(true); }}>{t('Add account')}</Button>
</div></header>
    <p className="page-note">{t('Connect multiple Google accounts to this workspace. An account appears only after its session is verified.')}</p>
    {busy && <p role="status">{t('Updating workspace accounts…')}</p>}
    {status && <p role="status">{t(status)}</p>}
    <section className="account-register">
      <div className="account-filter"><TextField ref={search} type="search" label={t('Search accounts')} value={query}
        onChange={event => setQuery(event.target.value)} />{query && <Button variant="secondary" onClick={() => {
          setQuery(''); search.current?.focus();
        }}>{t('Clear search')}</Button>}</div>
      <div className="page-actions"><p className="page-note" role="status">{t('{count} accounts', { count: filtered.length })}</p><Button variant="secondary" disabled={busy} onClick={() => ask('reset')}>{t('Reset workspace session')}</Button></div>
      <div className="account-table-scroll" role="region" aria-label={t('Configured accounts')}>
        <table className="account-table"><thead><tr>
          {[t('Account / username'), t('Account type'), t('Added to Rokko'), t('Last session verification'),
            t('Login duration / expiry'), t('Actions')].map(title => <th scope="col" key={title}>{title}</th>)}
        </tr></thead><tbody>{filtered.map(account => <tr key={account.id}>
          <th scope="row">{account.username}</th><td><span className="account-provider"><ServiceIcon name={label(account)} url={account.url} /><span>{label(account)}</span></span></td><td>{date(account.createdAt)}</td>
          <td>{account.verifiedAt ? date(account.verifiedAt) : t('Not verified')}</td><td>{t('Not available')}</td>
          <td aria-label={t('Actions')}><div className="account-row-actions"><button type="button" className="icon-btn" aria-label={t('Manage {account} at provider', { account: account.username })}
            data-tooltip={t('Manage at provider')} disabled={busy} onClick={() => onOpen(account.id)}><Icon name="settings" size={15}/></button>
            <button type="button" className="icon-btn" aria-label={t('Forget reference for {account}', { account: account.username })}
            data-tooltip={t('Forget reference')} disabled={busy} onClick={() => ask(account)}><Icon name="close" size={15}/></button></div></td>
        </tr>)}</tbody></table>
      </div>
      {!busy && !filtered.length && <p>{t(rows.length ? 'No matching accounts. Try another name or provider.'
        : 'No connected accounts yet. Choose Add account to sign in.')}</p>}
      <p className="page-note">{t('Verification records the last successful check, not a live login status. Google does not provide session duration or expiry.')}</p>
    </section>
    {adding && <AccountModal title={t('Add workspace account')} onCancel={cancelAdd}><h2>{t('Add workspace account')}</h2><form className="account-add-form" noValidate onSubmit={event => void add(event)}>
      <TextField ref={nameInput} label={t('Google account email')} type="email" autoComplete="email" error={error ? t(error) : undefined}
        value={username} maxLength={254} required disabled={busy}
        onChange={event => { setUsername(event.target.value); onDirty(Boolean(event.target.value)); }} />
      <div><SelectField label={t('Account type')} id="account-provider" defaultValue="google" disabled={busy}>
        <option value="google">Google</option><option disabled value="microsoft">Microsoft</option><option disabled value="custom">{t('Other provider')}</option>
      </SelectField></div>
      <p className="page-note">{t('Automatic verification is currently available for Google. Other providers are not available for new connections yet.')}</p>
      {busy && <p role="status">{t('Complete Google sign-in in the provider window. Verification is automatic.')}</p>}
      <div className="page-actions">
        {!busy && <Button type="submit" disabled={!username.trim()}>{t('Sign in with Google')}</Button>}
        {busy && <Button variant="secondary" onClick={() => { void window.rokko.checkWorkspaceAccountLogin(workspace.id); }}>{t('Check session again')}</Button>}
        <Button variant="secondary" onClick={cancelAdd}>{t('Cancel')}</Button>
      </div>
    </form></AccountModal>}
    {confirmation && <AccountModal title={t('Confirm account action')} onCancel={() => { if (!busy) dismiss(); }}>
      <h2>{t(confirmation === 'reset' ? 'Reset this workspace session?' : 'Forget this account reference?')}</h2>
      <p>{confirmation === 'reset' ? workspace.name : confirmation.username}</p>
      <p>{t(confirmation === 'reset'
        ? 'Shared services and their popups will close. Calls and downloads stop, and unsaved drafts may be lost. All accounts in this workspace session will need to sign in again. Account labels and configured services are kept.'
        : 'This removes only the label from Rokko. Connected Google accounts can be discovered again when you reopen this page. To disconnect an account, use provider management first.')}</p>
      {confirmation === 'reset' && <ul>{services.map(service => <li key={service.id}>{service.name}</li>)}</ul>}
      {error && <p role="alert" className="field-error">{t(error)}</p>}
      <div className="page-actions"><Button ref={cancel} variant="secondary" disabled={busy} onClick={() => dismiss()}>{t('Cancel')}</Button>
        <Button variant="danger-button" disabled={busy} aria-busy={busy} onClick={() => void confirm()}>
          {t(confirmation === 'reset' ? 'Reset workspace session' : 'Forget reference')}</Button></div>
    </AccountModal>}
  </div>;
}
