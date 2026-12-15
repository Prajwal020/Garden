import { test, expect } from '@playwright/test';
import { EDITIONS } from './helpers/garden-harness.js';

const url = file => process.env.PW_BASE_URL + '/' + file + '?tgtest=1&tgseed=23';
const roles = '[data-tg=cv], [data-tg=pcanvas], .card canvas';

test('reduced motion keeps every garden and Poster still with locally loaded fonts', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  const external = [];
  page.on('request',r => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(process.env.PW_BASE_URL + '/')) external.push(r.url());
  });
  const still = async () => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (let i=0; i<4; i++) await new Promise(requestAnimationFrame);
    });
    const stable = await page.evaluate(async () => {
      const visible = [...document.querySelectorAll('canvas')].filter(c => c.clientWidth);
      const pixels = visible.map(c => c.toDataURL());
      await new Promise(resolve => setTimeout(resolve,180));
      return visible.length && visible.every((c,i) => c.toDataURL() === pixels[i]);
    });
    expect(stable).toBe(true);
  };
  for (const ed of EDITIONS) {
    await page.goto(url(ed.file));
    expect(await page.locator(roles).evaluateAll(nodes => nodes.every(c =>
      c.getAttribute('role') === 'img' && c.getAttribute('aria-label')))).toBe(true);
    if (ed.text) {
      await page.evaluate(text => window.__tg.upd({liveText:text}), ed.text);
      await expect(page.locator('[data-tg=cv]')).toHaveAccessibleName(new RegExp(ed.text));
    }
    const unnamed = await page.evaluate(() =>
      [...document.querySelectorAll('button,input,select,textarea')].filter(el =>
        !el.labels?.length && !el.textContent.trim() && !el.getAttribute('aria-label') &&
        !el.getAttribute('aria-labelledby') && !el.hidden).map(el => el.outerHTML.slice(0,90))
    );
    expect(unnamed,ed.id).toEqual([]);
    await still();
    if (!ed.text) continue;
    await page.getByRole('button',{name:'Poster',exact:true}).press('Enter');
    await page.getByLabel('Poster words').fill('Bloom');
    await expect(page.locator('[data-tg=pcanvas]')).toHaveAccessibleName(/Bloom/);
    await still();
  }
  expect(external).toEqual([]);
});

test('keyboard quality, palette, live save and export feedback', async ({browser}) => {
  const page = await browser.newPage({deviceScaleFactor:3,viewport:{width:640,height:480}});
  await page.goto(url('night-bloom.html'));
  await page.keyboard.type('sky');
  const image = page.locator('[data-tg=cv]');
  await expect(image).toHaveAccessibleName(/sky/);
  await page.getByRole('button',{name:'Invite a butterfly'}).press('Enter');
  await page.getByRole('button',{name:'Plant a flower'}).press('Space');
  expect(await page.evaluate(() => [window.__tg.butterflies.flies.length,window.__tg.planting.blooms.length])).toEqual([1,1]);
  const hash = await page.evaluate(() => window.__tg.sceneHash);
  const projects = page.getByRole('button',{name:'Projects',exact:true});
  await projects.press('Enter');
  const quality = page.getByLabel('Preview quality');
  await quality.focus();
  await expect(quality).toHaveCSS('outline-style','solid');
  for (const [tier,dpr] of [['low',1],['balanced',1.5],['ultra',3],['high',2]]) {
    await quality.selectOption(tier);
    expect(await page.evaluate(() => [window.__tg.dpr,window.__tg.sceneHash])).toEqual([dpr,hash]);
  }
  await page.locator('#project-name').fill('Seedling');
  await page.keyboard.press('Enter');
  await expect(page.locator('.projects[open] [aria-live=polite]')).toHaveText('Project saved.');
  await page.keyboard.press('Escape');
  const palette = page.locator('[data-tg=sw]').nth(1);
  await palette.press('Space');
  await expect(palette).toHaveAttribute('aria-pressed','true');
  await expect(palette).toBeFocused();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button',{name:'PNG',exact:true}).press('Enter');
  await downloaded;
  await expect(page.locator('.project-notice[aria-live=polite]')).toContainText('Download ready');
  await page.close();
});

test('leaving the viewport stops painting and restoring it restarts the loop', async ({page}) => {
  await page.goto(url('sunlit-meadow.html'));
  const ticks = () => page.evaluate(() => window.__tg.lt);
  await page.waitForFunction(() => window.__tg.lt > 0);
  await page.locator('[data-tg=cv]').evaluate(c => { c.style.transform = 'translateY(200vh)'; });
  await page.waitForTimeout(250);
  const off = await ticks();
  await page.waitForTimeout(200);
  expect(await ticks()).toBe(off);
  await page.locator('[data-tg=cv]').evaluate(c => { c.style.transform = ''; });
  await expect.poll(ticks).toBeGreaterThan(off);
});

test('offline snapshot reopens another edition and exports SVG without the network', async ({page,context}) => {
  await page.goto(url('night-bloom.html'));
  const supported = await page.evaluate(() => 'serviceWorker' in navigator && 'caches' in window);
  test.skip(!supported, 'No service worker support in this engine');
  await page.getByRole('button',{name:'Projects',exact:true}).click();
  await page.getByRole('button',{name:'Save gardens offline'}).click();
  await expect(page.locator('.projects[open] [role=status]')).toContainText('saved for offline',{timeout:20000});
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.goto(url('studio.html'));
  await page.waitForFunction(() => window.__tg?.fontReady);
  const output = await page.evaluate(async () => {
    const {renderFile} = await import('/src/export/output.js');
    const blob = await renderFile(window.__tg,{format:'svg',width:420,height:300,quality:100},new AbortController().signal);
    const text = await blob.text();
    return [document.fonts.check('700 100px Fraunces'),text.includes('data:font/woff2'),text.includes('SIL OPEN FONT LICENSE')];
  });
  expect(output).toEqual([true,true,true]);
});

test('Night Bloom has no broad bright pulses in settled glow and spore samples', async ({page}) => {
  await page.setViewportSize({width:480,height:320});
  await page.goto(url('night-bloom.html'));
  await page.waitForFunction(() => window.__tg?.fontReady);
  const max = await page.evaluate(() => {
    const app = window.__tg;
    const ctx = document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    ctx.canvas.width = 160;
    ctx.canvas.height = 106;
    const linear = Array.from({length:256},(_,i) => i<=10 ? i/3294.6 : ((i/255+.055)/1.055)**2.4);
    const prev = new Float32Array(160*106);
    let worst = 0;
    for (const genVersion of [1,2]) {
      app.upd({liveText:'night glow',genVersion});
      const start = app.now()+6000;
      app.particles.emit({x:240,y:190,S:120,count:90,now:start,rand:app.ambRand});
      for (let i=0; i<72; i++) {
        app._frameDt = 1000/24;
        app.paint(start+i*1000/24,false);
        ctx.drawImage(app.cv,0,0,160,106);
        const pixels = ctx.getImageData(0,0,160,106).data;
        let changed = 0;
        for (let k=0; k<prev.length; k++) {
          const value = .2126*linear[pixels[k*4]]+.7152*linear[pixels[k*4+1]]+.0722*linear[pixels[k*4+2]];
          if (i && Math.abs(prev[k]-value) >= .1) changed++;
          prev[k] = value;
        }
        worst = Math.max(worst,changed/prev.length);
      }
    }
    return worst;
  });
  expect(max).toBeLessThan(.1);
});

test('Type controls meet 4.5 to 1 on all 70 palettes and matching custom colours', async ({page}) => {
  // Read final computed colours without sampling halfway through a CSS transition.
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const ed of EDITIONS.slice(1)) {
    await page.goto(url(ed.file));
    const minimum = await page.evaluate(async () => {
      const { contrast, mix } = await import('/src/render/ink.js');
      const app = window.__tg;
      const hex = css => '#' + css.match(/\d+/g).slice(0,3).map(n => Number(n).toString(16).padStart(2,'0')).join('');
      const ratio = (selector,ground) => {
        const style = getComputedStyle(document.querySelector(selector));
        const bg = style.backgroundColor.endsWith(', 0)') ? ground : hex(style.backgroundColor);
        return contrast(mix(bg,hex(style.color),Number(style.opacity)),bg);
      };
      const choices = app.theme.palettes.map((_,palette) => ({palette}));
      if (app.theme.isStudio) {
        const grey = '#747474';
        choices.push({customColors:{bg:grey,text:grey,red:grey,accent:grey,blue:grey,line:grey}});
      }
      let lowest = 21;
      for (const choice of choices) {
        app.upd(choice);
        const bg = app.pal().bg;
        const modes = hex(getComputedStyle(app.shell.els.modes).backgroundColor);
        lowest = Math.min(lowest,ratio('[data-tg=hints]',bg),ratio('[data-tg=btn]',bg),
          ratio('[data-tg=projects]',bg),ratio('[data-tg=mode-btn][aria-pressed=true]',modes),
          ratio('[data-tg=mode-btn][aria-pressed=false]',modes));
      }
      return lowest;
    });
    expect(minimum,ed.id).toBeGreaterThanOrEqual(4.5);
  }
});
