import assert from 'node:assert/strict';
import { writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createRuntime } from './runtime.mjs';
import { interfaceDriver } from './interface-driver.mjs';
import { eventually, serviceFixture } from './service-fixture.mjs';
import { connect } from './cdp.mjs';

process.env.ROKKO_PROFILE_QA = '1';
const { launch, output, config } = await createRuntime('.codex/tasks/design-qa');
let browser, client, fixture;
const result = { passed: false, screens: [], layouts: [] };
try {
  browser = await launch('design', ['--force-renderer-accessibility', '--proxy-server=http://127.0.0.1:9']);
  client = await connect(browser.browserUrl);
  fixture = await serviceFixture(client);
  const ui = interfaceDriver(browser);
  result.runtime = await browser.command('Browser.getVersion');
  await ui.run('window.rokko.getSnapshot().then(s=>window.rokko.setPreferences({...s.preferences,language:"en"}))');
  await browser.command('Page.reload');
  await ui.heading('Your space, your way.');
  async function capture(name) {
    await eventually(() => ui.run('Boolean(document.querySelector(".base-page h1"))'), name + ' rendered');
    await ui.run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
    const { nodes } = await browser.command('Accessibility.getFullAXTree');
    for (const node of nodes.filter(node => !node.ignored && ['button','textbox','combobox','switch'].includes(node.role?.value))) {
      assert.ok(node.name?.value, name + ': unnamed control');
    }
    const geometry = await ui.run(`(() => {
      const page=document.querySelector('.base-page');
      const heading=page?.querySelector('.page-heading');
      return { overflow:page ? page.scrollWidth-page.clientWidth : 0,
        heading:heading?.getBoundingClientRect().width,
        max:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--page-width')) };
    })()`);
    assert.ok(geometry.overflow <= 1, `${name}: horizontal overflow ${geometry.overflow}`);
    assert.ok(geometry.heading <= geometry.max + 1, `${name}: heading escaped reading width`);
    const shot = await browser.command('Page.captureScreenshot', { format: 'png' });
    await writeFile(join(output, name + '.png'), Buffer.from(shot.data, 'base64'));
    result.screens.push(name);
    for (const [width, height, zoom] of [[820,600,1],[820,600,2],[1440,900,1]]) {
      await browser.command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await ui.run(`document.documentElement.style.zoom=${zoom}`);
      const overflow = await ui.run('document.querySelector(".base-page").scrollWidth-document.querySelector(".base-page").clientWidth');
      assert.ok(overflow <= 1, `${name}: overflow at ${width}/${zoom}: ${overflow}`);
    }
    await ui.run('document.documentElement.style.zoom=1');
    await browser.command('Emulation.clearDeviceMetricsOverride');

  }
  await capture('dashboard-empty');
  await ui.run('window.rokko.addWorkspace("Research with a deliberately long workspace name")');
  const workspaceId = (await ui.state()).data.selectedWorkspaceId;
  for (const name of ['Research', 'Team knowledge and communication']) {
    await ui.run(`window.rokko.addApp(${JSON.stringify({ name, url: 'https://design.rokko.test/' + encodeURIComponent(name), workspaceId })})`);
  }
  await browser.command('Page.reload');
  await ui.activate('Home');
  await capture('dashboard');
  await ui.activate('Organize');
  await capture('management');
  await ui.focus('.sort-move-actions button:not(:disabled)');
  await eventually(() => ui.run('Boolean(document.querySelector("[role=tooltip]"))'), 'tooltip');
  await ui.key('Escape');
  await eventually(() => ui.run('!document.querySelector("[role=tooltip]")'), 'tooltip dismissed');
  result.tooltipEscape = true;
  const before = (await ui.state()).data.apps.map(app => app.id);
  await ui.activate('Move Research down');
  await eventually(async () => (await ui.state()).data.apps[1].id === before[0], 'pointer/keyboard reorder');
  result.reorder = true;
  await ui.fill('#management-search', 'no matching service');
  await ui.activate('Reset filters');
  assert.equal(await ui.run('document.querySelector("#management-search").value'), '');
  await ui.activate('Workspaces');
  await capture('workspaces');
  await ui.activate('Edit workspace Research with a deliberately long workspace name');
  await capture('workspace-accounts');
  await ui.activate('Add account');
  assert.ok(await ui.run('document.activeElement.closest("dialog[open]") !== null'));
  for (let index = 0; index < 12; index++) {
    await ui.key('Tab');
    assert.ok(await ui.run('document.activeElement.closest("dialog[open]") !== null'), 'modal focus escaped');
  }
  await capture('account-dialog');
  await ui.key('Escape');
  assert.equal(await ui.run('document.querySelector("dialog[open]")'), null);
  assert.equal(await ui.run('document.activeElement.textContent.trim()'), 'Add account');
  result.dialog = true;
  await ui.activate('Home');
  await ui.activate('Add application');
  await capture('catalog');
  await ui.activate('Custom service');
  await capture('service-form');
  await ui.activate('Settings');
  for (const [label, name] of [
    ['Services and accounts', 'workspace-settings'],
    ['Data and maintenance', 'data'], ['Information and help', 'help'],
    ['Downloads', 'downloads'], ['Resource usage', 'resources'],

  ]) {
    await ui.activate(label);
    await capture(name);
    await ui.activate('Settings');
  }
  for (const seed of ['#245dc5', '#16857b', '#bf4b6c']) {
    for (const theme of ['light', 'dark']) {
      await ui.run(`window.rokko.getSnapshot().then(s=>window.rokko.setPreferences({...s.preferences,seed:${JSON.stringify(seed)},theme:${JSON.stringify(theme)}}))`);
      await browser.command('Page.reload');
      await ui.activate('Settings');
      await capture(`${theme}-${seed.slice(1)}`);
    }
  }
  for (const [width, height] of [[820,600],[1024,768],[1280,800],[1440,900],[1920,1080]]) {
    for (const zoom of [1,1.25,1.5,2]) {
      await browser.command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await ui.run(`document.documentElement.style.zoom=${zoom}`);
      const overflow = await ui.run('document.querySelector(".base-page").scrollWidth-document.querySelector(".base-page").clientWidth');
      assert.ok(overflow <= 1, JSON.stringify({ width, height, zoom, overflow }));
      result.layouts.push({ width, height, zoom, overflow });
    }
  }
  await ui.run('document.documentElement.style.zoom=1');
  await browser.command('Emulation.clearDeviceMetricsOverride');
  await ui.activate('Quick switch');
  await capture('quick-switch');
  await ui.key('Escape');
  const service = (await ui.state()).data.apps[0];
  await ui.run(`window.rokko.suspendService(${JSON.stringify(service.id)})`);
  await ui.activate(service.name);
  await ui.heading('Service suspended');
  await capture('suspended');
  for (const theme of ['light', 'dark']) {
    await ui.run(`window.rokko.getSnapshot().then(s=>window.rokko.setPreferences({...s.preferences,seed:'#245dc5',theme:${JSON.stringify(theme)}}))`);
    await browser.command('Page.reload');
    await ui.heading('Service suspended');
    await capture('suspended-' + theme);
    assert.ok(await ui.run(`(() => {
      const icon=document.querySelector('[data-rokko-icon=resume]');
      return icon && !icon.hasAttribute('color') &&
        getComputedStyle(icon.querySelector('g')).stroke===getComputedStyle(icon.closest('button')).color &&
        document.querySelector('.suspended-illustration').getBoundingClientRect().width <= 280;
    })()`), 'themed illustration and filled-button icon');
  }
  result.themedAssets = true;
  assert.equal(await ui.run('document.querySelector(".suspended-content details")'), null);
  assert.ok(await ui.run('document.querySelector(".suspended-description").getBoundingClientRect().height > 0'));
  result.passed = true;
  console.log(JSON.stringify(result, null, 2));
} finally {
  await fixture?.detach();
  client?.close();
  await browser?.stop();
  await writeFile(join(output, 'result.json'), JSON.stringify(result, null, 2));
  await rm(config, { recursive: true, force: true });
}
