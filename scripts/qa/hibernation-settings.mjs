import assert from 'node:assert/strict';
import { writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createRuntime } from './runtime.mjs';
import { interfaceDriver } from './interface-driver.mjs';
import { eventually } from './service-fixture.mjs';

process.env.ROKKO_PROFILE_QA = '1';
const { launch, output, config } = await createRuntime('.codex/tasks/hibernation-settings');
let browser;
const result = { passed: false, layouts: [] };
try {
  browser = await launch('hibernation-settings', ['--proxy-server=http://127.0.0.1:9']);
  const ui = interfaceDriver(browser);
  const initial = await ui.run('window.rokko.addApp({name:"Layout service",url:"https://settings.rokko.test/"})');
  const id = initial.activeAppId;
  await ui.run(`window.rokko.getSnapshot().then(s=>window.rokko.setPreferences({...s.preferences,hibernation:{...s.preferences.hibernation,excludedServiceIds:[${JSON.stringify(id)}]}}))`);
  for (const language of ['en', 'it']) {
    await ui.run(`window.rokko.getSnapshot().then(s=>window.rokko.setPreferences({...s.preferences,language:${JSON.stringify(language)},theme:'dark'}))`);
    await browser.command('Page.reload');
    await ui.activate('Home');
    await ui.heading(language==='en'?'Your space, your way.':'Il tuo spazio, a modo tuo.');
    await ui.activate(language==='en'?'Organize':'Organizza');
    await ui.activate(language==='en'?'Edit Layout service':'Modifica Layout service');
    await ui.activate(language==='en'?'Configure hibernation':'Configura ibernazione');
    await eventually(() => ui.run('Boolean(document.querySelector(".hibernation-service-page"))'), 'service policy');
    for (const [width,height] of [[1280,800],[820,600]]) {
      await browser.command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      await ui.run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      const layout=await ui.run(`(() => {
        const page=document.querySelector('.hibernation-service-page'), grid=page.querySelector('.hibernation-basics');
        const cards=[...grid.children].map(card=>card.getBoundingClientRect());
        return { count:cards.length, columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,
          topDifference:Math.abs(cards[0].top-cards[1].top),heightDifference:Math.abs(cards[0].height-cards[1].height),
          widthDifference:Math.abs(cards[0].width-cards[1].width),overflow:page.scrollWidth-page.clientWidth,
          introBeforeCards:page.querySelector('.hibernation-introduction').getBoundingClientRect().bottom<=grid.getBoundingClientRect().top,
          excludedNotice:!!page.querySelector('.hibernation-introduction [role=status]'),
          boxedWarning:[...page.querySelectorAll('.ui-card h2')].some(h=>['Before hibernating','Prima di ibernare'].includes(h.textContent)) };
      })()`);
      assert.equal(layout.count,2); assert.equal(layout.columns,width===1280?2:1);
      assert.ok(layout.overflow<=1 && layout.introBeforeCards && layout.excludedNotice && !layout.boxedWarning);
      if(layout.columns===2) assert.ok(layout.topDifference<=1 && layout.heightDifference<=1 && layout.widthDifference<=1);
      result.layouts.push({language,width,height,...layout});
      const shot=await browser.command('Page.captureScreenshot',{format:'png'});
      await writeFile(join(output,`${language}-${width}.png`),Buffer.from(shot.data,'base64'));
    }
  }
  const saved=(await ui.state()).preferences.hibernation;
  await ui.focus('.hibernation-inactivity input[role=switch]'); await ui.key(' ');
  await ui.fill('.hibernation-inactivity input[type=number]','23');
  assert.deepEqual((await ui.state()).preferences.hibernation,saved,'draft must stay local');
  await ui.activate('Salva modifiche');
  await eventually(async()=> (await ui.state()).preferences.hibernation.rules.some(rule=>rule.scope.kind==='service' && rule.scope.id===id && rule.conditions[0]?.minutes===23),'save service policy');
  await ui.fill('.hibernation-inactivity input[type=number]','31'); await ui.activate('Annulla');
  await eventually(()=>ui.run('document.querySelector(".hibernation-inactivity input[type=number]").value==="23"'),'cancel draft');
  result.saveAndCancel=true;
  await browser.command('Emulation.clearDeviceMetricsOverride');
  result.passed=true;
  console.log(JSON.stringify(result,null,2));
} finally {
  await browser?.stop();
  await writeFile(join(output,'result.json'),JSON.stringify(result,null,2));
  await rm(config,{recursive:true,force:true});
}
