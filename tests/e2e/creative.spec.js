import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import { installFontRoutes, installVirtualClock } from './helpers/garden-harness.js';

const choose = (page, name, value) => page.locator('#make-' + name).selectOption(value);
const at = (page, ms) => page.evaluate(t => { window.__tgClock.set(t); window.__tg.frame(); }, ms);
const state = page => page.evaluate(() => window.__tg.state);
const sceneHash = page => page.evaluate(() => window.__tg.sceneHash);
const output = page => page.locator('.output');
const showOutput = page => page.locator('[data-send]').click();

async function visit(page, path = '/studio.html') {
  await installFontRoutes(page);
  await installVirtualClock(page,0);
  await page.goto(process.env.PW_BASE_URL + path);
  await page.evaluate(() => document.fonts.ready);
}
async function create(page, kind) {
  await visit(page);
  await page.getByRole('button',{name:'Edit garden'}).click();
  await choose(page,'kind',kind);
}
async function link(page) {
  await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await output(page).getByRole('button',{name:'Copy link'}).click();
  const url = output(page).getByLabel('Garden link');
  await expect(url).toBeVisible();
  return new URL(await url.inputValue());
}

test('Living Letter templates stay editable and share a replayable full-screen message', async ({page,context}) => {
  await create(page,'letter');
  const message = page.getByLabel('Message',{exact:true});
  for (const name of ['romantic','birthday','anniversary','congratulations','thanks','custom']) {
    await choose(page,'occasion',name);
    expect((await state(page)).creative.occasion).toBe(name);
    await expect(message).not.toHaveValue('');
  }
  await message.fill('always\nwith you');
  await choose(page,'order','reverse');
  await page.locator('#make-pace').fill('140');
  await showOutput(page);
  await expect(output(page).locator('[name=view]')).toBeChecked();
  const url = await link(page);
  expect(url.hash).toMatch(/^#view&c=/);
  const tab = await context.newPage();
  await visit(tab,url.pathname + url.hash);
  await expect(tab.locator('.recipient-replay')).toBeVisible();
  await expect(tab.locator('[data-tg=modes]')).toBeHidden();
  expect(await state(tab)).toEqual(await state(page));
  await expect.poll(() => sceneHash(tab)).toBe(await sceneHash(page));
  await at(tab,8000);
  const last = await tab.evaluate(()=>window.__tg.cv.toDataURL());
  await tab.mouse.click(400,300);
  expect(await tab.evaluate(()=>window.__tg.timeline.ms)).toBe(0);
  expect((await tab.evaluate(()=>window.__tg.cv.toDataURL())) === last).toBe(false);
  await at(tab,16000);
  expect((await tab.evaluate(()=>window.__tg.cv.toDataURL())) === last).toBe(true);
  await tab.close();
});

test('recipient preview honours reduced motion and tap replay keeps the complete letter visible', async ({browser}) => {
  const page = await browser.newPage({hasTouch:true, viewport:{width:390,height:844}, reducedMotion:'reduce'});
  await visit(page);
  await page.locator('[data-tg=studio-toggle]').tap();
  await choose(page,'kind','letter');
  await page.locator('[data-preview]').tap();
  await expect(page.locator('.recipient-replay')).toBeVisible();
  await page.locator('.recipient-replay').tap();
  expect(await page.evaluate(() => {
    const app = window.__tg;
    return [app.timeline.ms,app.timeline.playing,app.cv.getAnimations().length > 0];
  })).toEqual([8000,false,true]);
  await page.keyboard.press('Escape');
  await expect(page.locator('.editor')).toBeVisible();
  await page.close();
});

async function download(page, format = 'png') {
  await output(page).locator('[name=format]').selectOption(format);
  const pending = page.waitForEvent('download');
  await output(page).getByRole('button',{name:'Download'}).click();
  return readFile(await (await pending).path());
}

test('Greeting card exports its full message and frame at the chosen print dimensions', async ({page}) => {
  await create(page,'letter');
  await choose(page,'occasion','birthday');
  await page.getByLabel('Message',{exact:true}).fill('dear Sam');
  await choose(page,'kind','card');
  expect((await state(page)).liveText).toBe('dear Sam');
  await choose(page,'cardSize','2100x1500');
  await choose(page,'frame','arch');
  await at(page,8000);
  await showOutput(page);
  await expect(output(page).locator('[name=view]')).toBeChecked();
  const png = PNG.sync.read(await download(page));
  expect([png.width,png.height]).toEqual([2100,1500]);
  const svg = (await download(page,'svg')).toString();
  // V2 paints a protective outline and then the fill for each visible letter.
  const letters = [...svg.matchAll(/<text [^>]*fill="([^"]+)"[^>]*>([^<]*)<\/text>/g)];
  for (const outline of [true,false]) {
    const layer = letters.filter(([,fill]) => (fill === 'none') === outline);
    expect(layer.map(([, ,ch]) => ch).join('')).toBe('dearSam');
  }
  expect(svg).toContain('width="2100" height="1500"');
  const colourAt = (x,y) => png.data.readUInt32BE((y*png.width+x)*4);
  // The small flower at the crown of the arch is part of the file.
  expect(colourAt(1050,105)).not.toBe(colourAt(0,0));
  await output(page).getByLabel('Close export').click();
  await choose(page,'frame','line');
  await showOutput(page);
  expect(PNG.sync.read(await download(page)).data.equals(png.data)).toBe(false);
});

test('Wallpaper reflows for device presets and keeps guides out of custom-size exports',async ({page}) => {
  await create(page,'art');
  await page.getByLabel('Garden text',{exact:true}).fill('let the light in');
  const layout = () => page.evaluate(() => {
    const {width,height,letters,S} = window.__tg.scene;
    return {size:width+'x'+height, rows:new Set(letters.map(l => l.line)).size, S,
      plants:letters.reduce((count,l) => count + l.els.length,0)};
  });
  const portrait = await layout();
  await choose(page,'artSize','1920x1080');
  const landscape = await layout();
  expect(landscape.rows).toBeLessThan(portrait.rows);
  expect(landscape.plants).not.toBe(portrait.plants);
  expect(landscape.S).not.toEqual(portrait.S);
  for (const value of ['1080x1350','1500x1500','1800x1200','1170x2532','1290x2796','2048x2732','2560x1440','3840x2160']) {
    await choose(page,'artSize',value);
    expect((await layout()).size).toBe(value);
  }
  await choose(page,'artSize','custom');
  for (const [name,value] of [['width','540'],['height','960']]) {
    const input = page.locator('#make-'+name);
    await input.fill(value);
    await input.press('Tab');
  }
  await at(page,9000);
  const before = await page.evaluate(()=>window.__tg.cv.toDataURL());
  await showOutput(page);
  const clean = PNG.sync.read(await download(page));
  expect([clean.width,clean.height]).toEqual([540,960]);
  await output(page).getByLabel('Close export').click();
  await choose(page,'guide','clock');
  await at(page,9100);
  expect((await page.evaluate(()=>window.__tg.cv.toDataURL())) === before).toBe(false);
  await showOutput(page);
  expect(PNG.sync.read(await download(page)).data.equals(clean.data)).toBe(true);
});

test('Sakura Wind changes with the seasons and shares its winter branches', async ({page,context}) => {
  await visit(page,'/sakura-wind.html');
  await page.keyboard.type('bloom');
  await page.getByRole('button',{name:'Projects',exact:true}).click();
  const season = page.locator('#garden-season');
  const plants = p => p.evaluate(() => [...new Set(window.__tg.scene.letters.flatMap(l => l.els.map(e => e.t)))].sort());
  await expect(season).toHaveValue('spring');
  expect(await plants(page)).toContain('sakura');
  await season.selectOption('summer');
  expect(await plants(page)).toEqual(['leaf','stem']);
  const summer = await sceneHash(page);
  await season.selectOption('autumn');
  expect(await sceneHash(page)).not.toBe(summer);
  await season.selectOption('winter');
  expect(await plants(page)).toEqual(['stem']);
  await page.locator('.projects [data-action=output]').click();
  await output(page).locator('[name=view]').check();
  const url = await link(page);
  const tab = await context.newPage();
  await visit(tab,url.pathname + url.hash);
  await expect.poll(async () => (await state(tab)).season).toBe('winter');
  expect(await plants(tab)).toEqual(['stem']);
  await tab.close();
  await page.goto(process.env.PW_BASE_URL + '/lotus-pond.html');
  await page.getByRole('button',{name:'Projects',exact:true}).click();
  await expect(page.locator('#garden-season')).toHaveCount(0);
});
