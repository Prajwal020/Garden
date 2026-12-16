import { test, expect } from '@playwright/test';
import { EDITIONS, installFontRoutes, installVirtualClock } from './helpers/garden-harness.js';

const button = (page,name) => page.getByRole('button',{name,exact:true});
async function visit(page) {
  await installFontRoutes(page);
  await installVirtualClock(page,2000);
}
const frame = (page,t) => page.evaluate(ms => {
  const a = window.__tg;
  window.__tgClock.set(ms);
  a.frame();
  return (a.state.mode === 'type' ? a.cv : a.pcv).toDataURL();
},t);
const hash = page => page.evaluate(()=>window.__tg.sceneHash);

test('V2 reuses open blooms while the wind moves them and refreshes them after palette changes', async ({page}) => {
  await visit(page);
  await page.goto(process.env.PW_BASE_URL+'/sakura-wind.html?tgseed=14');
  await page.waitForFunction(()=>window.__tg.fontReady);
  const result = await page.evaluate(() => {
    const a = window.__tg;
    a.upd({liveText:'sakura wind'},null,{snap:true});
    const hash = a.sceneHash;
    const draw = a.g.drawImage;
    const stamps = new Map();
    a.g.drawImage = function(image,...args) {
      stamps.set(image,this.getTransform());
      return draw.call(this,image,...args);
    };
    const sample = t => {
      stamps.clear();
      a.paint(t,false);
      return new Map(stamps);
    };
    a.setQuality('balanced');
    const first = sample(8000);
    const next = sample(8300);
    a.upd({palette:(a.state.palette+1)%a.theme.palettes.length});
    const recoloured = sample(8300);
    a.setQuality('high');
    return {
      count:first.size,
      reused:[...first.keys()].every(image=>next.has(image)),
      moving:[...first].some(([image,m])=>next.get(image)?.e !== m.e),
      refreshed:recoloured.size > 0 && [...first.keys()].every(image=>!recoloured.has(image)),
      high:sample(8300).size,
      sameScene:hash === a.sceneHash
    };
  });
  expect(result.count).toBeGreaterThan(0);
  expect(result).toMatchObject({reused:true,moving:true,refreshed:true,high:0,sameScene:true});
});

test('every edition starts in v2, switches to v1 and restores v2 in Type and Poster', async ({page}) => {
  await visit(page);
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  for (const ed of EDITIONS.slice(1)) {
    await page.goto(process.env.PW_BASE_URL + '/' + ed.file);
    await page.evaluate(async () => {
      await document.fonts.load('700 100px '+window.__tg.F);
      await document.fonts.ready;
    });
    await page.keyboard.press('Enter');
    await page.keyboard.type('grow');
    const current = await hash(page);
    await button(page,'Projects').click();
    const style = page.locator('#garden-version');
    await expect(style).toHaveValue('2');
    await style.selectOption('1');
    const original = await hash(page);
    expect(original).not.toBe(current);
    const painted = await frame(page,7200);
    await page.keyboard.press('Control+z');
    expect(await hash(page)).toBe(current);
    expect((await frame(page,7200)) === painted).toBe(false);
    await page.keyboard.press('Control+Shift+z');
    expect(await hash(page)).toBe(original);
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Backspace');
    await frame(page,7300);
    await page.keyboard.type('w');
    expect(await hash(page)).toBe(current);
    await button(page,'Poster').click();
    const first = await frame(page,8000);
    expect((await frame(page,8560)) === first).toBe(false);
    expect((await frame(page,8000)) === first).toBe(true);
    expect(errors,ed.id).toEqual([]);
  }
});

for (const version of [1,2]) test(`saved v${version} cards reopen with their generator and new mobile sessions use v2`, async ({browser}) => {
  const p = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await visit(p);
  await p.goto(process.env.PW_BASE_URL+'/studio.html');
  if (version === 1) {
    await button(p,'Projects').tap();
    await p.locator('#garden-version').selectOption('1');
  }
  await p.locator('[data-tg=studio-toggle]').tap();
  await p.locator('#make-kind').selectOption('card');
  await p.locator('#make-occasion').selectOption('romantic');
  await p.locator('[data-edit=close]').tap();
  await p.evaluate(()=>document.fonts.ready);
  const expected = await hash(p);
  await button(p,'Projects').tap();
  await p.locator('#project-name').fill('Rose card');
  await button(p,'Save project').tap();
  await expect(p.getByText('Project saved.',{exact:true})).toBeVisible();
  await p.reload();
  await button(p,'Projects').tap();
  await expect(p.locator('#garden-version')).toHaveValue('2');
  await button(p.getByRole('listitem').filter({hasText:'Rose card'}),'Open').tap();
  await expect.poll(()=>hash(p)).toBe(expected);
  expect(await p.evaluate(()=>window.__tg.state.genVersion)).toBe(version);
  await p.close();
});
