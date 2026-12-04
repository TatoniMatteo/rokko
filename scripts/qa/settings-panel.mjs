import assert from 'node:assert/strict';
import { writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createRuntime } from './runtime.mjs';
import { interfaceDriver } from './interface-driver.mjs';
import { eventually } from './service-fixture.mjs';
process.env.ROKKO_PROFILE_QA='1';
const {launch,output,config}=await createRuntime('.codex/tasks/settings-panel');
let browser;
const result={passed:false};
try {
 browser=await launch('settings-panel',['--proxy-server=http://127.0.0.1:9']);
 const ui=interfaceDriver(browser);
 const second=await ui.run('window.rokko.addWorkspace("Work")');
 const workspace=second.data.selectedWorkspaceId;
 await ui.run('window.rokko.getSnapshot().then(s=>window.rokko.setPreferences({...s.preferences,language:"en",theme:"light"}))');
 await browser.command('Page.reload'); await ui.activate('Settings');
 await ui.select('#theme','dark');
 await ui.activate('Save changes');
 await eventually(async()=>(await ui.state()).preferences.theme==='dark','save appearance');
 await ui.activate('Services and accounts');
 await ui.fill('#settings-services input[id$=workspace-name]','Unfinished workspace name');
 await ui.activate('Data and maintenance');
 assert.ok(await ui.run('Boolean(document.querySelector("#settings-data #rambox-file"))'));
 await ui.fill('#rambox-token','temporary-test-token');
 await ui.activate('Information and help');
 assert.ok(await ui.run('Boolean(document.querySelector("#settings-help .settings-documentation-row"))'));
 await ui.activate('Data and maintenance');
 assert.equal(await ui.run('document.querySelector("#rambox-token").value'),'temporary-test-token');
 await ui.fill('#rambox-token','');
 await ui.activate('Downloads'); await ui.activate('Resource usage');
 await ui.activate('Services and accounts');
 assert.equal(await ui.run('document.querySelector("#settings-services [id$=workspace-name]").value'),'Unfinished workspace name');
 await ui.focus('#settings-services [role=tab][aria-selected=true]'); await ui.key('ArrowLeft'); await ui.key('ArrowRight');
 assert.equal(await ui.run('[...document.querySelectorAll("input[id$=workspace-name]")].find(e=>e.getClientRects().length).value'),'Unfinished workspace name');
 await ui.activate('Home');
 await eventually(()=>ui.run('document.body.innerText.includes("Unsaved changes")'),'leave guard');
 await ui.activate('Continue editing'); await ui.activate('Save workspace');
 await eventually(async()=>(await ui.state()).data.workspaces.find(w=>w.id===workspace).name==='Unfinished workspace name','save workspace');
 result.workspaceDraft=true;
 for(const label of ['Appearance and interface','Services and accounts','Data and maintenance','Information and help','Downloads','Resource usage']) {
  await ui.activate(label);
  assert.equal(await ui.run('document.querySelectorAll("h1").length'),1);
  assert.equal(await ui.run('[...document.querySelectorAll(".settings-section")].filter(e=>!e.hidden).length'),1);
  for(const [width,height] of [[1280,800],[820,600]]) {
   await browser.command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await ui.run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
   assert.ok(await ui.run('document.querySelector(".application-settings-page").scrollWidth-document.querySelector(".application-settings-page").clientWidth<=1'),label+' overflow');
  }
 }
 await browser.command('Emulation.clearDeviceMetricsOverride');await ui.activate('Appearance and interface');
 const shot=await browser.command('Page.captureScreenshot',{format:'png'});await writeFile(join(output,'appearance.png'),Buffer.from(shot.data,'base64'));
 result.sections=true;result.passed=true;console.log(JSON.stringify(result,null,2));
} finally {await browser?.stop();await writeFile(join(output,'result.json'),JSON.stringify(result,null,2));await rm(config,{recursive:true,force:true});}
