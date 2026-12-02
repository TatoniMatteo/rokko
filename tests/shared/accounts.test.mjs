import test from 'node:test';
import assert from 'node:assert/strict';
import { accountInput, validateAccounts, workspaceSessionServices } from '../../src/shared/accounts/accounts.mjs';
import { defaultPreferences, validatePreferences } from '../../src/shared/preferences/preferences.mjs';
const account = (id = 'one') => ({ id, workspaceId: 'work', username: 'person@example.com',
  provider: 'google', url: 'https://accounts.google.com/', createdAt: 100, lastOpenedAt: null });
test('multiple identities share one provider', () => {
  const rows = validateAccounts([account(), { ...account('two'), username: 'second@example.com' }]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].url, rows[1].url);
  assert.throws(() => validateAccounts([account(), account()]));
});
test('custom account input', () => {
  assert.deepEqual(accountInput({ username: ' Work ', provider: 'custom', url: 'https://login.example.com' }),
    { username: 'Work', provider: 'custom', url: 'https://login.example.com/' });
  for (const url of ['file:///etc/passwd', 'http://example.com', 'https://user:password@example.com'])
    assert.throws(() => accountInput({ username: 'Work', provider: 'custom', url }));
  for (const patch of [{ username: '' }, { provider: '__proto__' }, { password: 'secret' }, { username: 'x\ny' }])
    assert.throws(() => accountInput({ username: 'Work', provider: 'google', ...patch }));
});
test('old preferences and account timestamps', () => {
  const old = defaultPreferences(); delete old.workspaceAccounts;
  assert.deepEqual(validatePreferences(old).workspaceAccounts, []);
  assert.deepEqual(validatePreferences({ ...old, workspaceAccounts: [account()] }).workspaceAccounts, [account()]);
  for (const patch of [{ createdAt: -1 }, { lastOpenedAt: 99 }, { token: 'secret' }, { workspaceId: '../work' }])
    assert.throws(() => validateAccounts([{ ...account(), ...patch }]));
});
test('workspace session selection excludes private and global services', () => {
  const data = { workspaces: [{ id: 'work' }, { id: 'other' }], apps: [
    { id: 'shared', workspaceId: 'work', partition: 'persist:rokko-workspace-work' },
    { id: 'private', workspaceId: 'work', partition: 'persist:rokko-private' },
    { id: 'other', workspaceId: 'other', partition: 'persist:rokko-workspace-other' },
    { id: 'global', workspaceId: null, partition: 'persist:rokko-global' },
  ] };
  assert.deepEqual(workspaceSessionServices(data, 'work').map(service => service.id), ['shared']);
  assert.throws(() => workspaceSessionServices(data, 'missing'));
});

test('verified account metadata', () => {
  const verified = { ...account(), providerId: 'google-identity', verifiedAt: 200 };
  assert.deepEqual(validateAccounts([verified]), [verified]);
  assert.equal(validateAccounts([{ ...verified, verifiedAt: null }])[0].verifiedAt, null);
  for (const patch of [{ verifiedAt: -1 }, { providerId: undefined }, { provider: 'microsoft' }])
    assert.throws(() => validateAccounts([{ ...verified, ...patch }]));
});
