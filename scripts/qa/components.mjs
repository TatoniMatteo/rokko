import assert from 'node:assert/strict';
import { writeFile, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { createRuntime } from './runtime.mjs';
import { interfaceDriver } from './interface-driver.mjs';
import { eventually } from './service-fixture.mjs';

process.env.ROKKO_PROFILE_QA = '1';
const { launch, output, config } = await createRuntime('.codex/tasks/components-qa');
let browser;
const result = { passed: false };
try {
  await build({ configFile: false, root: resolve('scripts/qa/components-fixture'), base: './',
    plugins: [react()], logLevel: 'error', build: { outDir: join(output, 'fixture'), emptyOutDir: true } });
  browser = await launch('components');
  const app = interfaceDriver(browser);
  const savedTheme = (await app.state()).preferences.theme;
  await app.activate('Impostazioni');
  await app.select('#theme', 'dark');
  assert.equal((await app.state()).preferences.theme, savedTheme, 'theme preview must stay a draft');
  assert.ok(await app.run('document.querySelector("#theme").getBoundingClientRect().height >= 44'));
  await app.activate('Annulla');
  assert.equal(await app.run('document.querySelector("#theme").value'), savedTheme);
  await app.activate('Home');
  await app.heading('Il tuo spazio, a modo tuo.');
  await app.activate('Organizza');
  await app.focus('.management-tabs button:nth-child(2)'); await app.key('Enter');
  await app.focus('.management-row>.icon-btn:last-child'); await app.key('Enter');
  await app.activate('Aggiungi account');
  await app.run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
  assert.ok(await app.run('Boolean(document.querySelector(".account-modal[open]"))'));
  await app.focus('#account-provider');
  assert.ok(await app.run('document.querySelector("#account-provider").classList.contains("ui-field-control")'));
  await app.key('Escape');
  await eventually(() => app.run('!document.querySelector(".account-modal[open]")'), 'account dialog closed');
  assert.equal(await app.run('document.activeElement.textContent.trim()'), 'Aggiungi account');
  result.applicationFields = true;
  await browser.command('Page.navigate', { url: pathToFileURL(join(output, 'fixture/index.html')).href });
  const ui = interfaceDriver(browser);
  await eventually(() => ui.run('Boolean(document.querySelector("#component-fixture"))'), 'isolated controls');
  const field = await ui.run(`(() => {
    const input=document.querySelector('#name');
    return { label:document.querySelector('label[for=name]').textContent,
      messages:input.getAttribute('aria-describedby').split(' ').map(id=>document.getElementById(id)?.textContent),
      invalid:input.getAttribute('aria-invalid'), height:input.getBoundingClientRect().height };
  })()`);
  assert.deepEqual(field.messages, ['Existing description', 'Use a clear name', 'Name is required']);
  assert.equal(field.label, 'Name');
  assert.equal(field.invalid, 'true');
  assert.ok(field.height >= 44, 'field must work outside settings pages');
  await ui.select('#destination', 'personal');
  assert.equal(await ui.run('document.querySelector("#destination").value'), 'personal');
  result.fields = true;
  assert.equal(await ui.run('document.querySelector("#mixed").indeterminate'), true);
  assert.equal(await ui.run('document.querySelector("#mixed").getAttribute("aria-checked")'), 'mixed');
  await ui.focus('#mixed'); await ui.key(' ');
  assert.equal(await ui.run('document.querySelector("#mixed").indeterminate'), false);
  await ui.focus('#fixed-mixed'); await ui.key(' ');
  assert.deepEqual(await ui.run('({checked:document.querySelector("#fixed-mixed").checked,mixed:document.querySelector("#fixed-mixed").indeterminate})'), { checked:false, mixed:true });
  await ui.focus('#radio-one'); await ui.key('ArrowRight');
  assert.deepEqual(await ui.run('[...document.querySelectorAll("input[name=choice]")].map(input=>input.checked)'), [false,true]);
  result.selection = true;
  const width = await ui.run('document.querySelector("#submit").getBoundingClientRect().width');
  await ui.activate('Save changes');
  await eventually(() => ui.run('document.querySelector("#submit").disabled'), 'busy submit');
  await ui.run('document.querySelector("#submit").click()');
  assert.equal(await ui.run('document.querySelector("#submissions").textContent'), '1');
  assert.equal(await ui.run('document.querySelector("#submit").getBoundingClientRect().width'), width);
  const { nodes } = await browser.command('Accessibility.getFullAXTree');
  assert.ok(nodes.some(node => !node.ignored && node.role?.value === 'button' && node.name?.value === 'Save changes'));
  assert.equal(await ui.run(`document.querySelector('[aria-label="Loading action"]').disabled`), true);
  result.busyActions = true;
  await ui.activate('Open dialog');
  await eventually(() => ui.run('document.activeElement?.id === "dialog-name"'), 'initial dialog focus');
  for (let index = 0; index < 8; index++) {
    await ui.key('Tab');
    assert.equal(await ui.run('Boolean(document.activeElement.closest("dialog[open]"))'), true);
  }
  await ui.key('Escape');
  assert.equal(await ui.run('document.querySelector("dialog").open'), true);
  await ui.focus('#dismissible'); await ui.key(' '); await ui.key('Escape');
  await eventually(() => ui.run('!document.querySelector("dialog").open'), 'dismissible dialog');
  assert.equal(await ui.run('document.activeElement.id'), 'open-dialog');
  await ui.activate('Open dialog'); await ui.activate('Close dialog');
  await eventually(() => ui.run('!document.querySelector("dialog").open'), 'controlled close');
  assert.equal(await ui.run('document.activeElement.id'), 'open-dialog');
  await ui.activate('Open dialog'); await ui.activate('Done');
  await eventually(() => ui.run('!document.querySelector("dialog").open && document.querySelector("#dialog-state").textContent==="closed"'), 'native form close and state');
  await ui.activate('Open dialog');
  await eventually(() => ui.run('document.querySelector("dialog").open'), 'reopen after native close');
  await ui.activate('Close dialog');
  await ui.activate('Open mounted dialog');
  await ui.run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
  assert.equal(await ui.run('document.querySelector("dialog[open]")?.getAttribute("aria-label") === "Mounted dialog"'), true);
  await ui.activate('Close mounted dialog');
  result.dialog = true;
  result.passed = true;
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser?.stop();
  await writeFile(join(output, 'result.json'), JSON.stringify(result, null, 2));
  await rm(config, { recursive: true, force: true });
}
