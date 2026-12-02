// Test-only Google browser-session fixture. Never packaged or used by the normal entry.
const { app } = require('electron');
if (process.env.ROKKO_PROFILE_QA !== '1' || !/^profile-/.test(require('node:path').basename(process.env.XDG_CONFIG_HOME || ''))) {
  throw new Error('Use the isolated qa:accounts runner');
}
const field = (number, value) => typeof value === 'number' ? Buffer.from([number * 8, value])
  : Buffer.concat([Buffer.from([number * 8 + 2, Buffer.byteLength(value)]), Buffer.from(value)]);
app.on('session-created', owner => {
  const fetch = owner.fetch.bind(owner);
  owner.fetch = async (url, options) => {
    if (url !== 'https://accounts.google.com/ListAccounts?json=standard&laf=b64bin') return fetch(url, options);
    const cookies = await owner.cookies.get({ url: 'https://login.rokko.test/' });
    const accounts = cookies.filter(cookie => cookie.name.startsWith('qa_google_')).map(cookie => field(1,
      Buffer.concat([field(3, cookie.value), field(10, cookie.name.slice(10)), field(9, 1), field(15, 1)])));
    return new Response(Buffer.concat(accounts).toString('base64'), { status: 200 });
  };
  owner.webRequest.onBeforeRequest({ urls: ['https://accounts.google.com/*'] }, (details, callback) => {
    callback({ redirectURL: details.url.includes('/AddSession') ? 'https://login.rokko.test/' : 'https://accounts.rokko.test/' });
  });
});
require('./profile-entry.cjs');
