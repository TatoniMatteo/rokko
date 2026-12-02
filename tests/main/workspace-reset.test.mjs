import test from 'node:test';
import assert from 'node:assert/strict';
import { resetWorkspaceSession } from '../../src/main/accounts/reset-session.mjs';
const data = { workspaces: [{ id: 'work' }, { id: 'other' }], apps: [
  { id: 'one', partition: 'persist:rokko-workspace-work' },
  { id: 'two', partition: 'persist:rokko-workspace-work' },
  { id: 'other', partition: 'persist:rokko-workspace-other' },
  { id: 'private', partition: 'persist:rokko-private' },
] };
test('reset only clears the selected partition after closing its views', async () => {
  const calls = [];
  const session = Object.fromEntries(['closeAllConnections', 'clearStorageData', 'clearAuthCache', 'clearCache']
    .map(method => [method, async () => calls.push(method)]));
  await resetWorkspaceSession(data, 'work', {
    closeService: async id => calls.push(id), getSession: partition => { calls.push(partition); return session; },
  });
  assert.deepEqual(calls, ['one', 'two', 'persist:rokko-workspace-work',
    'closeAllConnections', 'clearStorageData', 'clearAuthCache', 'clearCache']);
});
test('invalid workspace and failed teardown never clear storage', async () => {
  const dependencies = { closeService: async () => { throw new Error('close failed'); },
    getSession: () => assert.fail('storage must not be touched') };
  await assert.rejects(resetWorkspaceSession(data, 'missing', dependencies), /Unknown workspace/);
  await assert.rejects(resetWorkspaceSession(data, 'work', dependencies), /close failed/);
});
test('storage failures are reported', async () => {
  await assert.rejects(resetWorkspaceSession(data, 'work', { closeService: async () => {}, getSession: () => ({
    closeAllConnections: async () => {}, clearStorageData: async () => { throw new Error('clear failed'); },
  }) }), /clear failed/);
});
