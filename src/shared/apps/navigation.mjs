// Use explicit provider families; guessing the last two hostname labels confuses unrelated .co.uk sites.
const families = [
  ['google.com', 'googlemail.com'],
  ['microsoft.com', 'microsoft365.com', 'office.com', 'office365.com', 'live.com', 'outlook.com'],
  ['slack.com'], ['odoo.com'], ['notion.so', 'notion.com'], ['atlassian.com', 'atlassian.net'],
];
const loginHosts = new Set(['accounts.google.com', 'login.microsoftonline.com', 'login.microsoft.com',
  'login.live.com', 'login.windows.net', 'appleid.apple.com', 'id.atlassian.com', 'auth.atlassian.com', 'login.yahoo.com']);
const within = (host, root) => host === root || host.endsWith('.' + root);
function https(value) {
  if (typeof value !== 'string' || value.length > 65536 || [...value].some(char => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127)) return null;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url : null; }
  catch { return null; }
}
function related(target, base) {
  if (target.port !== base.port) return false;
  if (target.hostname === base.hostname || within(target.hostname, base.hostname)) return true;
  return !target.port && families.some(family => family.some(root => within(base.hostname, root)) &&
    family.some(root => within(target.hostname, root)));
}
export function isMeetingLink(value, depth = 0) {
  if (depth > 3) return false;
  const url = https(value);
  if (!url) return false;
  if (['www.google.com', 'google.com'].includes(url.hostname) && url.pathname === '/url')
    return isMeetingLink(url.searchParams.get('q') ?? url.searchParams.get('url'), depth + 1);
  return url.hostname === 'meet.google.com' ||
    (within(url.hostname, 'zoom.us') && /^\/(?:j|my|wc)\//.test(url.pathname)) ||
    (['teams.microsoft.com', 'teams.live.com'].includes(url.hostname) && /^\/(?:l\/meetup-join|meet)\//.test(url.pathname)) ||
    (within(url.hostname, 'webex.com') && /\/(?:meet|join|m)\//.test(url.pathname));
}
export function isAuthenticationNavigation({ serviceUrl, currentUrl, targetUrl }) {
  const target = https(targetUrl);
  if (!target || isMeetingLink(targetUrl)) return false;
  if (!target.port && loginHosts.has(target.hostname)) return true;
  const bases = [https(serviceUrl), https(currentUrl)].filter(Boolean);
  const oauth = target.searchParams.get('client_id') && target.searchParams.get('response_type');
  const saml = target.searchParams.has('SAMLRequest');
  return Boolean((oauth || saml) && ['redirect_uri', 'redirect_url', 'RelayState'].some(key => {
    const callback = https(target.searchParams.get(key));
    return callback && bases.some(base => related(callback, base));
  }));
}
export function isInternalNavigation({ serviceUrl, currentUrl, targetUrl, redirect = false }) {
  const target = https(targetUrl);
  if (!target || isMeetingLink(targetUrl)) return false;
  // Preserve actual server redirect chains, including federated login, in their current session.
  if (redirect) return true;
  const bases = [https(serviceUrl), https(currentUrl)].filter(Boolean);
  if (bases.some(base => related(target, base))) return true;
  return isAuthenticationNavigation({serviceUrl, currentUrl, targetUrl});
}
