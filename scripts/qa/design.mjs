import assert from 'node:assert/strict';
import { writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createRuntime } from './runtime.mjs';
import { interfaceDriver } from './interface-driver.mjs';
import { eventually, serviceFixture } from './service-fixture.mjs';
import { connect } from './cdp.mjs';
import { contrast } from '../../src/shared/preferences/theme.mjs';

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
  async function checkDockTooltip(overService = false) {
    const { preferences } = await ui.state();
    const trigger = '.fixed-card .dock-btn[aria-label="Ricerca rapida"]';
    try {
      for (const dock of overService ? ['top'] : ['top', 'right', 'bottom', 'left']) {
        await ui.run(`window.rokko.setPreferences(${JSON.stringify({
          ...preferences, dock, language: 'it', theme: 'dark',
        })})`);
        await browser.command('Page.reload');
        await eventually(() => ui.run(`Boolean(document.querySelector('.app-shell.dock-${dock}'))`), dock);
        if (await ui.run('Boolean(document.querySelector(".fixed-card.is-collapsed"))')) {
          await ui.focus('.fixed-collapse-toggle');
          await ui.key('Enter');
        }
        for (const [width, height] of dock === 'top' && !overService ? [[820, 600], [1440, 900]] : [[0, 0]]) {
          if (width) {
            await browser.command('Emulation.setDeviceMetricsOverride', {
              width, height, deviceScaleFactor: 1, mobile: false,
            });
          }
          const target = JSON.stringify(trigger);
          assert.deepEqual(await ui.run(`(() => {
            const button = document.querySelector(${target}).getBoundingClientRect();
            const rail = document.querySelector('.dock').getBoundingClientRect();
            const orientation = document.querySelector('.dock').getAttribute('aria-orientation');
            return [button.width, button.height, orientation === 'horizontal' ? rail.height : rail.width];
          })()`), [44, 44, 64], 'dock touch target and rail');
          const point = await eventually(() => ui.run(`(() => {
            const button = document.querySelector(${target});
            if (!button?.checkVisibility() || button.closest('[inert]')) return null;
            const rect = button.getBoundingClientRect();
            const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
            return document.elementFromPoint(x, y)?.closest('button') === button ? { x, y } : null;
          })()`), 'quick switch trigger');
          const tooltip = JSON.stringify(`.app-tooltip-dock-${dock}[role="tooltip"]`);
          const show = () => eventually(() => ui.run(
            `document.querySelector(${tooltip})?.textContent === 'Ricerca rapida'`,
          ), 'quick switch tooltip');
          await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
          await show();
          await ui.run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
          const name = `dock-tooltip-${overService ? 'service' : dock}-${width || 'native'}`;
          const shot = await browser.command('Page.captureScreenshot', { format: 'png' });
          await writeFile(join(output, name + '.png'), Buffer.from(shot.data, 'base64'));
          const geometry = await ui.run(`(() => {
            const tooltip = document.querySelector(${tooltip});
            const button = document.querySelector(${target});
            const rect = tooltip.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(tooltip);
            const lines = new Set([...range.getClientRects()].map(line => line.top)).size;
            const clone = tooltip.cloneNode(true);
            Object.assign(clone.style, { width: 'max-content', maxWidth: 'none', whiteSpace: 'nowrap', visibility: 'hidden' });
            document.body.append(clone);
            const intrinsic = clone.getBoundingClientRect().width;
            clone.remove();
            return { lines, intrinsic, width: rect.width,
              inside: rect.left >= 7 && rect.right <= innerWidth - 7 &&
                rect.top >= 7 && rect.bottom <= innerHeight - 7,
              belowTrigger: rect.top >= button.getBoundingClientRect().bottom };
          })()`);
          assert.ok(geometry.lines === 1 && geometry.width >= geometry.intrinsic - 1 &&
            geometry.inside && (dock !== 'top' || geometry.belowTrigger), name + ': ' + JSON.stringify(geometry));
          if (overService) {
            const preview = await eventually(async () => (await client.send('Target.getTargets')).targetInfos
              .find(target => target.url.startsWith('data:text/html,') && target.url.includes('data%3Aimage%2Fpng')),
            'native tooltip preview');
            const { sessionId } = await client.send('Target.attachToTarget', { targetId: preview.targetId, flatten: true });
            try {
              await eventually(async () => (await client.send('Runtime.evaluate', {
                expression: 'Boolean(document.images[0]?.naturalWidth)',
                returnByValue: true,
              }, sessionId)).result.value, 'native tooltip image');
              const nativeShot = await client.send('Page.captureScreenshot', { format: 'png' }, sessionId);
              await writeFile(join(output, 'dock-tooltip-service-preview.png'), Buffer.from(nativeShot.data, 'base64'));
            } finally {
              await client.send('Target.detachFromTarget', { sessionId });
            }
          }
          await ui.key('Escape');
          await eventually(() => ui.run(`!document.querySelector(${tooltip})`), 'dock tooltip dismissed');
          await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
          await ui.focus(trigger);
          await show();
          await ui.key('Escape');
          await eventually(() => ui.run(`!document.querySelector(${tooltip})`), 'focused dock tooltip dismissed');
          await ui.key('Tab');
          if (width === 820) {
            const longLabel = 'Ricerca rapida ' + 'etichetamoltolunga'.repeat(12);
            await ui.run(`document.querySelector(${target}).dataset.tooltip = ${JSON.stringify(longLabel)}`);
            await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
            await eventually(() => ui.run(`document.querySelector(${tooltip})?.textContent === ${JSON.stringify(longLabel)}`),
              'long dock tooltip');
            assert.ok(await ui.run(`(() => {
              const element = document.querySelector(${tooltip});
              const rect = element.getBoundingClientRect();
              return rect.width <= 240 && rect.left >= 7 && rect.right <= innerWidth - 7 &&
                element.scrollWidth <= element.clientWidth;
            })()`), 'long dock tooltip overflow');
            await ui.run(`document.querySelector(${target}).dataset.tooltip = 'Ricerca rapida'`);
            await ui.key('Escape');
            await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
          }
          await browser.command('Emulation.clearDeviceMetricsOverride');
        }
      }
    } finally {
      await browser.command('Emulation.clearDeviceMetricsOverride');
      await ui.run(`window.rokko.setPreferences(${JSON.stringify(preferences)})`);
      await browser.command('Page.reload');
    }
  }
  await checkDockTooltip();
  result.dockTooltip = true;
  await ui.heading('Your space, your way.');
  assert.ok(await ui.run(`(async () => {
    await document.fonts.ready;
    const heading = document.querySelector('.page-heading h1');
    const button = document.querySelector('.dashboard-actions button');
    return document.fonts.check('14px "Inter Variable"') &&
      [...document.fonts].some(font => font.family === 'Inter Variable' && font.status === 'loaded') &&
      getComputedStyle(heading).fontSize === '24px' &&
      button.getBoundingClientRect().height >= 44 &&
      getComputedStyle(button.querySelector('.workspace-icon')).maskImage.includes('add-');
  })()`), 'local design font, type scale, target and SVG');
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
      const palette = await ui.run(`(() => {
        const style = getComputedStyle(document.documentElement);
        const roles = ['bg','panel','panel2','accent-container','text','muted','accent','on-accent',
          'accent-hover','focus','border','danger','success'];
        return Object.fromEntries(roles.map(role => [role, style.getPropertyValue('--' + role)]));
      })()`);
      for (const surface of ['bg', 'panel', 'panel2', 'accent-container']) {
        for (const role of ['text', 'muted', 'accent', 'danger', 'success'])
          assert.ok(contrast(palette[role], palette[surface]) >= 4.5, `${seed}/${theme}: ${role} on ${surface}`);
        for (const role of ['focus', 'border'])
          assert.ok(contrast(palette[role], palette[surface]) >= 3, `${seed}/${theme}: ${role} on ${surface}`);
      }
      for (const role of ['accent', 'accent-hover'])
        assert.ok(contrast(palette['on-accent'], palette[role]) >= 4.5, `${seed}/${theme}: button label on ${role}`);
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
  await ui.activate(service.name);
  await fixture.ready(service.url);
  await checkDockTooltip(true);
  result.nativeDockTooltip = true;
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
