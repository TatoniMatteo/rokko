import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { beginGoogleSignIn, canonicalGoogleEmail, parseGoogleAccounts, readGoogleAccounts, mergeGoogleAccounts } from '../../src/main/accounts/google-session.mjs';
const field = (number, value) => typeof value === 'number' ? Buffer.from([number * 8, value])
  : Buffer.concat([Buffer.from([number * 8 + 2, Buffer.byteLength(value)]), Buffer.from(value)]);
const wireAccount = (email, id, valid = 1, signedOut = 0, verified = 1) => field(1,
  Buffer.concat([field(3, email), field(10, id), field(9, valid), field(14, signedOut), field(15, verified)]));
const encode = (...accounts) => Buffer.concat(accounts).toString('base64');
const tick = () => new Promise(resolve => setImmediate(resolve));
function context(verify) {
  const owner = { cookies: new EventEmitter() }, popup = new EventEmitter();
  popup.webContents = new EventEmitter();
  let closed = false, opened = 0;
  popup.isDestroyed = () => closed;
  popup.close = () => { closed = true; popup.emit('closed'); };
  const login = beginGoogleSignIn({ owner, email: 'person@gmail.com', verify,
    openWindow: () => { opened++; return popup; } });
  return { owner, popup, login, opened: () => opened, closed: () => closed };
}
test('Google account wire format', () => {
  assert.deepEqual(parseGoogleAccounts(encode(wireAccount('first@gmail.com', 'one'), wireAccount('second@example.com', 'two'))),
    [{ email: 'first@gmail.com', id: 'one' }, { email: 'second@example.com', id: 'two' }]);
  assert.deepEqual(parseGoogleAccounts(encode(wireAccount('a@gmail.com', 'a', 0), wireAccount('b@gmail.com', 'b', 1, 1),
    wireAccount('c@gmail.com', 'c', 1, 0, 0))), []);
  assert.deepEqual(parseGoogleAccounts(''), []);
  for (const body of ['<html>login</html>', 'CA==', 'CgQ=', '!', 'x'.repeat(262145)])
    assert.throws(() => parseGoogleAccounts(body));
  assert.throws(() => parseGoogleAccounts(encode(wireAccount('bad', 'one'))));
  assert.equal(canonicalGoogleEmail(' P.er.son@googlemail.com '), 'person@gmail.com');
  assert.equal(canonicalGoogleEmail('P.er.son@example.com'), 'p.er.son@example.com');
});
test('Google verification uses workspace credentials', async () => {
  const signal = new AbortController().signal;
  const owner = { fetch: async (url, options) => {
    assert.equal(url, 'https://accounts.google.com/ListAccounts?json=standard&laf=b64bin');
    assert.equal(options.credentials, 'include'); assert.equal(options.method, 'POST');
    assert.equal(options.body, ' '); assert.equal(options.redirect, 'error');
    return { ok: true, text: async () => encode(wireAccount('person@gmail.com', 'one')) };
  } };
  assert.equal((await readGoogleAccounts(owner, signal))[0].id, 'one');
  await assert.rejects(readGoogleAccounts({ fetch: async () => ({ ok: false }) }, signal));
});
test('sign-in waits for matching valid identity', async () => {
  let identities = [], done = false;
  const ctx = context(async () => identities);
  ctx.login.result.then(() => { done = true; });
  await tick(); assert.equal(ctx.opened(), 1); assert.equal(done, false);
  identities = [{ email: 'wrong@gmail.com', id: 'wrong' }];
  ctx.login.check(); await new Promise(resolve => setTimeout(resolve, 330));
  assert.equal(done, false);
  identities = [{ email: 'p.er.son@googlemail.com', id: 'right' }];
  ctx.login.check();
  assert.equal((await ctx.login.result).id, 'right');
  assert.equal(ctx.closed(), true); assert.equal(ctx.owner.cookies.listenerCount('changed'), 0);
});
test('cancelled sign-in never completes later', async () => {
  let finish;
  const ctx = context(() => new Promise(resolve => { finish = resolve; }));
  const rejected = assert.rejects(ctx.login.result, /cancelled/);
  ctx.login.cancel();
  finish([{ email: 'person@gmail.com', id: 'late' }]);
  await rejected; await tick(); assert.equal(ctx.opened(), 0);
});
test('closed provider window cancels registration', async () => {
  const ctx = context(async () => []);
  const rejected = assert.rejects(ctx.login.result, /cancelled/);
  await tick(); ctx.popup.close(); await rejected;
  assert.equal(ctx.owner.cookies.listenerCount('changed'), 0);
});
test('existing verified session needs no new window', async () => {
  const ctx = context(async () => [{ email: 'person@gmail.com', id: 'existing' }]);
  assert.equal((await ctx.login.result).id, 'existing'); assert.equal(ctx.opened(), 0);
});
test('verification failure does not add an account', async () => {
  const ctx = context(async () => { throw new Error('network'); });
  const rejected = assert.rejects(ctx.login.result, /cancelled/);
  await tick(); assert.equal(ctx.opened(), 1); ctx.login.cancel(); await rejected;
});

test('discover existing identities without duplicates', () => {
  const legacy = { id: 'legacy', workspaceId: 'work', provider: 'google', username: 'p.er.son@googlemail.com',
    url: 'https://accounts.google.com/', createdAt: 10, lastOpenedAt: 20 };
  const other = { ...legacy, id: 'other', workspaceId: 'other' };
  const identities = [{ email: 'person@gmail.com', id: 'provider-one' }, { email: 'second@gmail.com', id: 'provider-two' }];
  const result = mergeGoogleAccounts([legacy, other], 'work', identities, 100, () => 'new');
  assert.equal(result.length, 3); assert.equal(result[0].id, 'legacy'); assert.equal(result[0].createdAt, 10);
  assert.equal(result[0].lastOpenedAt, 20); assert.equal(result[0].verifiedAt, 100);
  assert.deepEqual(result[1], other); assert.equal(result[2].username, 'second@gmail.com');
  assert.deepEqual(mergeGoogleAccounts(result, 'work', identities, 100, () => assert.fail('duplicate')), result);
  assert.deepEqual(mergeGoogleAccounts(result, 'work', [], 200, () => assert.fail()), result);
});
test('discovery capacity keeps the original register', () => {
  const current = Array.from({length:300}, (_, id) => ({ id: String(id), workspaceId: 'other', provider:'google', username: `${id}@gmail.com` }));
  assert.throws(() => mergeGoogleAccounts(current, 'work', [{email:'new@gmail.com',id:'new'}], 100, () => 'new'), /Maximum/);
  assert.equal(current.length, 300);
});
