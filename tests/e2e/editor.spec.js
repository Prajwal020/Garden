import { test, expect } from '@playwright/test';
import { installFontRoutes, installVirtualClock } from './helpers/garden-harness.js';

const byAction = (p, name) => p.locator('[data-edit="' + name + '"]');
const edit = (p, key) => p.locator('[data-key="' + key + '"]');
const section = (p, name) => p.locator('.editor summary').filter({hasText:name}).click();
const hash = p => p.evaluate(() => window.__tg.sceneHash);
async function start(p) {
  await installFontRoutes(p);
  await installVirtualClock(p, 0);
  await p.goto(process.env.PW_BASE_URL + '/studio.html');
  await p.evaluate(async () => {
    await document.fonts.load('700 100px ' + window.__tg.F);
    await document.fonts.ready;
  });
}

test('Studio has one Edit button for free type and creative modes', async ({page}) => {
  await start(page);
  const editButton = page.getByRole('button',{name:'Edit garden'});
  await expect(page.locator('[data-tg="top-left"] button')).toHaveCount(1);
  await expect(page.locator('[data-tg="studio"]')).toHaveCount(0);
  await expect(editButton).toHaveText('Edit');
  await editButton.press('Enter');
  await byAction(page,'sample').click();
  await expect(edit(page,'liveText')).toHaveValue('wild type');
  await page.locator('#make-kind').selectOption('card');
  await byAction(page,'close').click();
  await expect(editButton).toBeFocused();
  await editButton.click();
  await expect(page.locator('#make-kind')).toHaveValue('card');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Poster',exact:true}).click();
  await expect(editButton).toBeHidden();
  await page.getByRole('button',{name:'Type',exact:true}).click();
  await expect(editButton).toBeVisible();
});

test('Studio controls compose multiline text, plants, colour and environment with reversible seeds', async ({page}) => {
  await start(page);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.locator('.edit-launch').click();
  await edit(page,'liveText').fill('wild\nroses');
  await edit(page,'align').selectOption('left');
  expect(await page.evaluate(() => new Set(window.__tg.scene.letters.map(l => l.line)).size)).toBe(2);
  const left = await hash(page);
  await section(page,'Plants');
  await page.locator('[data-plant=daisy]').click();
  expect(await hash(page)).not.toBe(left);
  await page.locator('[data-reset=species]').click();
  expect(await hash(page)).toBe(left);
  await edit(page,'length').press('ArrowLeft');
  expect(await hash(page)).not.toBe(left);
  await byAction(page,'undo').click();
  expect(await hash(page)).toBe(left);
  await byAction(page,'redo').click();
  const changed = await hash(page);
  expect(changed).not.toBe(left);
  await section(page,'Environment');
  await byAction(page,'evening').click();
  await edit(page,'butterflies').check();
  await section(page,'Colour');
  await edit(page,'red').fill('#a44150');
  expect(await page.evaluate(() => [window.__tg.state.design.gradient, window.__tg.state.design.butterflies, window.__tg.pal().C.red])).toEqual([76,true,'#a44150']);
  expect(await hash(page)).toBe(changed);
  await section(page,'Output');
  await edit(page,'seed').fill('-23');
  await edit(page,'seed').press('Tab');
  const typed = await hash(page);
  expect(typed).not.toBe(changed);
  await byAction(page,'random').click();
  expect(await hash(page)).not.toBe(typed);
  await byAction(page,'undo').click();
  expect(await hash(page)).toBe(typed);
  await page.locator('[data-reset=seed]').click();
  expect(await hash(page)).toBe(changed);
  await byAction(page,'focus').click();
  await expect(page.getByRole('button',{name:'Projects'})).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('.editor')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Studio timeline scrubs deterministically and respects pause, rate and loop', async ({page}) => {
  await start(page);
  await page.locator('.edit-launch').click();
  const frame = ms => page.evaluate(t => {
    window.__tgClock.set(t);
    window.__tg.frame();
    return window.__tg.cv.toDataURL();
  },ms);
  const first = await frame(800);
  await byAction(page,'play').click();
  expect((await frame(2000)) === first).toBe(true);
  await byAction(page,'restart').click();
  expect((await frame(2100)) !== first).toBe(true);
  await page.getByLabel('Playback position').fill('800');
  expect((await frame(3000)) === first).toBe(true);
  await section(page,'Motion');
  await edit(page,'loop').check();
  await edit(page,'playback').press('ArrowRight');
  await byAction(page,'restart').click();
  await frame(11000);
  expect(await page.evaluate(() => window.__tg.timeline.ms)).toBe(400);
});

test('Studio sheet starts closed, traps focus and fits touch screens in either orientation', async ({browser}) => {
  for (const [width,height] of [[320,700],[390,844],[844,390]]) {
    const page = await browser.newPage({viewport:{width,height},hasTouch:true});
    await start(page);
    await expect(page.locator('[data-tg="top-left"] button')).toHaveCount(1);
    await expect(page.locator('.editor')).toBeHidden();
    await page.getByRole('button',{name:'Edit garden'}).tap();
    const sheet = page.locator('.editor');
    await expect(sheet).toBeVisible();
    await edit(page,'liveText').fill('soft\nrain');
    await sheet.evaluate(el => el.querySelectorAll('details').forEach(d => d.open = true));
    for (const kind of ['garden','letter','card','art']) {
      await sheet.locator('#make-kind').selectOption(kind);
      if (kind === 'art') await sheet.locator('#make-artSize').selectOption('custom');
      expect(await sheet.evaluate(el => {
        const sections = el.querySelector('.sections');
        const controls = [...el.querySelectorAll('button,input,select,summary,textarea')];
        return [el.matches(':modal'), el.scrollWidth <= el.clientWidth, sections.scrollWidth <= sections.clientWidth,
          document.body.scrollWidth <= innerWidth,
          controls.filter(e => !e.closest('[hidden]')).every(e => e.offsetHeight >= 44 && e.offsetWidth >= 44)];
      }), kind).toEqual([true,true,true,true,true]);
    }
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await page.close();
  }
});
