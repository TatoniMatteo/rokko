import test from 'node:test';
import assert from 'node:assert/strict';
import { isInternalNavigation, isMeetingLink, isAuthenticationNavigation } from '../../src/shared/apps/navigation.mjs';
const decide = (targetUrl, options = {}) => isInternalNavigation({serviceUrl:'https://mail.google.com/',currentUrl:'https://mail.google.com/inbox',targetUrl,...options});
test('service pages and provider families', () => {
  for (const url of ['https://mail.google.com/mail/u/1/', 'https://accounts.google.com/ServiceLogin',
    'https://chat.google.com/', 'https://calendar.google.com/']) assert.equal(decide(url), true, url);
  assert.equal(decide('https://tenant.sharepoint.com/', {serviceUrl:'https://outlook.office.com/'}), false);
  assert.equal(decide('https://outlook.live.com/', {serviceUrl:'https://outlook.office.com/'}), true);
  assert.equal(decide('https://auth.service.example/login', {serviceUrl:'https://service.example/'}), true);
});
test('login continuation uses the current page', () => {
  assert.equal(decide('https://id.company.example/consent', {currentUrl:'https://id.company.example/login'}), true);
  assert.equal(decide('https://mail.google.com/callback', {currentUrl:'https://id.company.example/consent'}), true);
  assert.equal(decide('https://third-party.example/auth', {redirect:true}), true);
  assert.equal(decide('http://third-party.example/auth', {redirect:true}), false);
});
test('custom OAuth and SAML callbacks', () => {
  const base='https://sso.company.example/authorize?client_id=client&response_type=code&redirect_uri=';
  assert.equal(decide(base+encodeURIComponent('https://mail.google.com/callback')), true);
  assert.equal(decide(base+encodeURIComponent('https://unrelated.example/callback')), false);
  assert.equal(decide('https://sso.company.example/saml?SAMLRequest=request&RelayState='+encodeURIComponent('https://mail.google.com/callback')), true);
  assert.equal(decide('https://sso.company.example/login?redirect_uri=https://mail.google.com/'), false);
});
test('external links and lookalike domains', () => {
  for (const url of ['https://example.com/', 'https://accounts.google.com.evil.example/',
    'https://notgoogle.com/', 'mailto:person@example.com', 'tel:+3901234567', 'http://mail.google.com/',
    'file:///etc/passwd','javascript:alert(1)','https://user:password@mail.google.com/']) assert.equal(decide(url), false, url);
  assert.equal(decide('https://another.co.uk/', {serviceUrl:'https://service.co.uk/',currentUrl:'https://service.co.uk/'}), false);
  assert.equal(decide('https://mail.google.com:8443/'), false);
});
test('long authentication URLs stay internal', () => {
  assert.equal(decide('https://accounts.google.com/signin?state='+'x'.repeat(5000)), true);
  assert.equal(decide('https://accounts.google.com/\n'), false);
});

test('meeting links use the browser', () => {
  for (const url of ['https://meet.google.com/abc-defg-hij','https://us02web.zoom.us/j/123','https://teams.microsoft.com/l/meetup-join/123']) {
    assert.equal(isMeetingLink(url), true); assert.equal(decide(url), false); assert.equal(decide(url,{redirect:true}), false);
  }
  assert.equal(isMeetingLink('https://meet.google.com.evil.example/call'), false);
  assert.equal(isMeetingLink('https://www.google.com/url?q='+encodeURIComponent('https://meet.google.com/abc')), true);
});
test('authentication opens in the service', () => {
  assert.equal(isAuthenticationNavigation({serviceUrl:'https://chat.google.com/',currentUrl:'https://chat.google.com/',targetUrl:'https://accounts.google.com/signin'}), true);
  assert.equal(isAuthenticationNavigation({serviceUrl:'https://chat.google.com/',currentUrl:'https://chat.google.com/',targetUrl:'https://calendar.google.com/'}), false);
});
