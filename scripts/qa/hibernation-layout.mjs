import assert from 'node:assert/strict';
import { writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createRuntime } from './runtime.mjs';
import { interfaceDriver } from './interface-driver.mjs';
import { eventually } from './service-fixture.mjs';

process.env.ROKKO_PROFILE_QA = '1';
const { launch, output, config } = await createRuntime('.codex/tasks/hibernation-layout');
let browser;
const result = { passed: false, layouts: [] };
try {
  browser = await launch('hibernation-layout', ['--proxy-server=http://127.0.0.1:9']);
  const ui = interfaceDriver(browser);
  await ui.run('window.rokko.getSnapshot().then(s=>window.rokko.setPreferences({...s.preferences,language:"en"}))');
  await browser.command('Page.reload');
  await ui.heading('Your space, your way.');
  await ui.activate('Add application'); await ui.activate('Custom service');
  await ui.focus('.icon-settings>summary'); await ui.key('Enter');
  await eventually(() => ui.run('document.querySelector(".icon-settings").open'), 'icon accordion opens');
  assert.equal(await ui.run('getComputedStyle(document.querySelector(".icon-settings>summary")).listStyleType'), 'none');
  await ui.key(' ');
  await eventually(() => ui.run('!document.querySelector(".icon-settings").open'), 'icon accordion closes');
  await ui.activate('Settings'); await ui.heading('Settings');
  await ui.focus('.ui-accordion[data-variant=plain]>summary'); await ui.key('Enter');
  await eventually(() => ui.run('document.querySelector("pre.license").getBoundingClientRect().height>0'), 'licenses visible');
  result.accordions = true;
  const snapshot = await ui.run('window.rokko.addApp({name:"Layout service",url:"https://layout.rokko.test/"})');
  await ui.run(`window.rokko.suspendService(${JSON.stringify(snapshot.activeAppId)})`);
  for (const dock of ['left', 'right', 'top', 'bottom']) {
    for (const theme of ['light', 'dark']) {
      await ui.run(`window.rokko.getSnapshot().then(s=>window.rokko.setPreferences({...s.preferences,dock:${JSON.stringify(dock)},theme:${JSON.stringify(theme)}}))`);
      await browser.command('Page.reload');
      await ui.heading('Service suspended');
      for (const [width, height] of [[820,560],[1280,800]]) {
        await browser.command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
        await ui.run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
        const layout = await ui.run(`(() => {
          const page=document.querySelector('.suspended-page'), heading=page.querySelector('.page-heading');
          const body=page.querySelector('.suspended-content'), text=page.querySelector('.suspended-description');
          const p=page.getBoundingClientRect(), h=heading.getBoundingClientRect(), b=body.getBoundingClientRect();
          const title=page.querySelector('h1').getBoundingClientRect(), button=body.querySelector('button').getBoundingClientRect();
          const padding=parseFloat(getComputedStyle(page).paddingTop)+parseFloat(getComputedStyle(page).paddingBottom);
          return { horizontal:Math.abs((title.left+title.right-button.left-button.right)/2),
            vertical:Math.abs((h.top+b.bottom)/2-(p.top+page.clientHeight/2)),
            fits:b.bottom-h.top<=page.clientHeight-padding,
            top:h.top-p.top, overflow:page.scrollWidth-page.clientWidth,
            textVisible:text.getBoundingClientRect().height>0 && getComputedStyle(text).visibility==='visible',
            accordion:!!body.querySelector('details'), text:text.textContent };
        })()`);
        assert.ok(layout.horizontal<=1, JSON.stringify({dock,theme,width,height,layout}));
        assert.ok(!layout.fits || layout.vertical<=2, JSON.stringify({dock,theme,width,height,layout}));
        assert.ok(layout.top>=0 && layout.overflow<=1 && layout.textVisible && !layout.accordion);
        assert.ok(layout.text.includes('Restarting Rokko clears manual suspensions'));
        result.layouts.push({ dock, theme, width, height, ...layout });
        if (width===1280 && dock==='left') {
          const shot=await browser.command('Page.captureScreenshot',{format:'png'});
          await writeFile(join(output,`suspended-${theme}.png`),Buffer.from(shot.data,'base64'));
        }
      }
    }
  }
  result.passed = true;
  console.log(JSON.stringify(result,null,2));
} finally {
  await browser?.stop();
  await writeFile(join(output,'result.json'),JSON.stringify(result,null,2));
  await rm(config,{recursive:true,force:true});
}
