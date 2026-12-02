import { Page } from '../components/Page';
import type { FormEvent, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { AccountModal } from '../components/AccountModal';
import { Button, TextField } from '../components/ui';
import { useI18n, errorMessage } from '../preferences/i18n';
import type { AppData, Workspace } from '../../shared/contracts/model';
import { validTitle } from '../../shared/security/validation.mjs';
import './workspace-settings.css';

interface WorkspaceSettingsPageProps {
  workspace?: Workspace;
  data: AppData;
  busy: boolean;
  accountsLoading?: boolean;
  onSave: (name: string) => void;
  onRemove: () => void;
  onBack: () => void;
  accounts: (onDirty: (dirty: boolean) => void) => ReactNode;
  onDirty: (dirty: boolean) => void;
  removalRequested?: number;
}

export function WorkspaceSettingsPage({
  workspace,
  data,
  busy,
  accountsLoading = false,
  onSave,
  onRemove,
  onBack,
  accounts,
  onDirty,
  removalRequested,
}: WorkspaceSettingsPageProps) {
  const t = useI18n();
  const [name, setName] = useState(workspace?.name ?? '');
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const [nameError, setNameError] = useState('');
  const [accountsDirty, setAccountsDirty] = useState(false);
  useEffect(() => {
    if (removalRequested)
      requestAnimationFrame(() => {
        document.getElementById('workspace-removal')?.scrollIntoView({ block: 'nearest' });
        document.getElementById('workspace-remove-button')?.focus();
      });
  }, [removalRequested]);
  const count = data.apps.filter((app) => app.workspaceId === workspace?.id).length;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      validTitle(name);
      setNameError('');
      onSave(name);
    } catch (e) {
      setNameError(t(errorMessage(e)));
      document.getElementById('workspace-name')?.focus();
    }
  }

  return (
    <Page className="workspace-settings-page" title={workspace ? workspace.name : t('Create workspace')} description={t('Manage workspace details and connected accounts in one place.')} onBack={onBack} busy={busy}>
      <div className="workspace-settings-content">
        <form className="workspace-identity" noValidate onSubmit={handleSubmit}>
          <TextField
            label={t('Workspace name')}
            id="workspace-name"
            disabled={busy}
            error={nameError}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              onDirty(event.target.value !== (workspace?.name ?? '') || accountsDirty);
            }}
            required
            maxLength={48}
            autoFocus={!workspace}
          />
          <div className="page-actions">
            <Button className="primary" type="submit" aria-busy={busy} disabled={busy}>
              {workspace ? t('Save workspace') : t('Create workspace')}
            </Button>
          </div>
        </form>
        {workspace && accounts(dirty => {
          setAccountsDirty(dirty);
          onDirty(name !== workspace.name || dirty);
        })}
        {workspace && (
          <section id="workspace-removal" className="settings-card danger-zone">
            <h2>{t('Remove workspace')}</h2>
            {data.workspaces.length <= 1 ? (
              <p className="page-note">
                {t('Keep at least one workspace. Create another before removing this one.')}
              </p>
            ) : (
              <>
                <p className="page-note">{t('Removing this workspace also removes its {count} services from Rokko.', { count })}</p>
                <Button id="workspace-remove-button" variant="danger-button" disabled={busy || accountsLoading}
                  onClick={() => setConfirmRemoval(true)}>{t('Remove workspace')}</Button>
              </>
            )}
          </section>
        )}
      </div>
      {workspace && confirmRemoval && <AccountModal title={t('Remove workspace')} onCancel={() => { if (!busy) setConfirmRemoval(false); }}>
        <h2>{t('Remove {name}?', { name: workspace.name })}</h2>
        <p>{t('This removes the workspace and its {count} services from Rokko. Other workspaces and global services are kept.', { count })}</p>
        <div className="page-actions"><Button variant="secondary" disabled={busy} onClick={() => setConfirmRemoval(false)}>{t('Cancel')}</Button>
          <Button variant="danger-button" disabled={busy || accountsLoading} aria-busy={busy} onClick={onRemove}>{t('Remove workspace and services')}</Button></div>
      </AccountModal>}
    </Page>
  );
}
