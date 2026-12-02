import test from 'node:test';
import assert from 'node:assert/strict';
import { appInput, updateApp, renameWorkspace, removeWorkspace, reorderApp } from '../../src/shared/apps/registry.mjs';

const state = () => ({ version: 1, selectedWorkspaceId: 'a',
  workspaces: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], apps: [
    { id: '1', name: 'One', url: 'https://one.example/', workspaceId: 'a', partition: 'persist:rokko-1' },
    { id: '2', name: 'Two', url: 'https://two.example/', workspaceId: 'b', partition: 'persist:rokko-2' },
    { id: '3', name: 'Three', url: 'https://three.example/', workspaceId: 'a', partition: 'persist:rokko-3' }
  ] });

test('edit and move app', () => {
  const original = state();
  const updated = updateApp(original, '1', { name: 'Work', url: 'new.example', workspaceId: 'b' });
  const app = updated.apps.find(item => item.id === '1');
  assert.equal(app.url, 'https://new.example/');
  assert.equal(app.partition, 'persist:rokko-1');
  assert.deepEqual(updated.apps.filter(item => item.workspaceId === 'b').map(item => item.id), ['2', '1']);
  assert.equal(original.apps[0].name, 'One');
  assert.throws(() => updateApp(original, 'missing', {}));
  assert.throws(() => appInput(original, { name: 'X', url: 'file:///etc/passwd' }));
  assert.throws(() => appInput(original, { name: 'X', url: 'https://example.com', workspaceId: 'missing' }));
});

test('workspace deletion', () => {
  assert.equal(renameWorkspace(state(), 'a', ' New ').workspaces[0].name, 'New');
  const original = state();
  const removed = removeWorkspace(original, 'a');
  assert.equal(removed.selectedWorkspaceId, 'b');
  assert.deepEqual(removed.apps, [original.apps[1]]);
  assert.equal(original.apps.length, 3);
  assert.equal(removeWorkspace(original, 'b').selectedWorkspaceId, 'a');
  assert.throws(() => removeWorkspace(original, 'missing'));
  assert.throws(() => removeWorkspace(removed, 'b'));
  assert.throws(() => renameWorkspace(original, 'missing', 'X'));
  assert.throws(() => renameWorkspace(original, 'a', ''));
});
test('workspace-local ordering', () => {
  const reordered = reorderApp(state(), '3', -1);
  assert.deepEqual(reordered.apps.map(item => item.id), ['3', '2', '1']);
  assert.equal(reordered.apps[1].workspaceId, 'b');
  assert.deepEqual(reorderApp(reordered, '3', 1), state());
  assert.deepEqual(reorderApp(state(), '1', -1), state());
  assert.throws(() => reorderApp(state(), '1', 0));
  assert.throws(() => reorderApp(state(), 'missing', 1));
});

test('registry rejects unexpected fields', () => {
  for(const extra of [{partition:'persist:rokko-other'},{id:'override'},{script:'alert(1)'}]) {
    assert.throws(()=>appInput(state(),{name:'Example',url:'https://example.com/',...extra}));
  }
  assert.throws(()=>appInput(state(),[]));
  assert.throws(()=>appInput(state(),{name:'\ud800',url:'https://example.com/'}));
});
