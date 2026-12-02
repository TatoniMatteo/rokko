import { normalizeHttpsUrl } from '../security/validation.mjs';
import { workspacePartition } from '../apps/sessions.mjs';
export const accountProviders = {
  google: { name: 'Google', url: 'https://accounts.google.com/' },
  microsoft: { name: 'Microsoft', url: 'https://account.microsoft.com/' },
  custom: { name: 'Custom', url: '' },
};
const keys = (value, allowed) => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).every(key => allowed.includes(key));
const identifier = value => typeof value === 'string' && /^[\w-]{1,128}$/.test(value);
const timestamp = value => Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000;
export function accountInput(input) {
  if (!keys(input, ['username', 'provider', 'url']) || !Object.hasOwn(accountProviders, input.provider) ||
      typeof input.username !== 'string' || !input.username.trim() || input.username.trim().length > 254 ||
      [...input.username].some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) throw new Error('Invalid account details.');
  return { username: input.username.trim(), provider: input.provider,
    url: input.provider === 'custom' ? normalizeHttpsUrl(input.url) : accountProviders[input.provider].url };
}
export function validateAccounts(input = []) {
  if (!Array.isArray(input) || input.length > 300) throw new Error('Invalid account details.');
  const ids = new Set();
  return input.map(item => {
    if (!keys(item, ['id', 'workspaceId', 'username', 'provider', 'url', 'createdAt', 'lastOpenedAt', 'providerId', 'verifiedAt']) ||
        !identifier(item.id) || !identifier(item.workspaceId) || ids.has(item.id) ||
        !timestamp(item.createdAt) || (item.lastOpenedAt !== null &&
          (!timestamp(item.lastOpenedAt) || item.lastOpenedAt < item.createdAt))) throw new Error('Invalid account details.');
    if ((item.providerId !== undefined && !identifier(item.providerId)) ||
        (item.verifiedAt !== undefined && item.verifiedAt !== null &&
          (!timestamp(item.verifiedAt) || item.provider !== 'google' || !identifier(item.providerId)))) {
      throw new Error('Invalid account details.');
    }
    ids.add(item.id);
    return { ...accountInput({ username: item.username, provider: item.provider, url: item.url }),
      id: item.id, workspaceId: item.workspaceId, createdAt: item.createdAt, lastOpenedAt: item.lastOpenedAt,
      ...(item.providerId === undefined ? {} : { providerId: item.providerId }),
      ...(item.verifiedAt === undefined ? {} : { verifiedAt: item.verifiedAt }) };
  });
}
export function workspaceSessionServices(data, workspaceId) {
  if (!data.workspaces.some(workspace => workspace.id === workspaceId)) throw new Error('Unknown workspace');
  return data.apps.filter(service => service.partition === workspacePartition(workspaceId));
}
