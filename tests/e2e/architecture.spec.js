import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { EDITIONS, installFontRoutes, installVirtualClock } from './helpers/garden-harness.js';

test('standalone pages load from file and every garden supports planting and Poster', async ({ page }) => {
  execFileSync(process.execPath, ['scripts/build.mjs']);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await installFontRoutes(page);
  await installVirtualClock(page, 2500);
  for (const ed of EDITIONS) {
    await page.goto(pathToFileURL('dist/' + ed.file).href);
    await page.evaluate(() => document.fonts.ready);
    expect(errors, ed.id).toEqual([]);
    if (ed.id === 'index') {
      expect(await page.evaluate(() => window.__tgIndex.cards.length)).toBe(7);
      continue;
    }
    await page.mouse.dblclick(460, 350);
    await page.keyboard.type('a');
    const result = await page.evaluate(() => {
      const app = window.__tg;
      window.__tgClock.set(5500);
      app.frame();
      const planted = app.planting.blooms.length;
      const text = app.liveText();
      const g = app.pcv.getContext('2d');
      for (const preset of app.theme.presets) {
        app.upd({ mode: 'poster', preset: preset.id, text: 'a b' });
        const before = JSON.stringify(app.P);
        app.posterDraw(g, 2100);
        if (JSON.stringify(app.P) !== before) throw Error('Mutated ' + preset.id);
      }
      return { planted, text };
    });
    expect(result.planted, ed.id).toBe(1);
    expect(result.text, ed.id).toMatch(/a$/);
    expect(errors, ed.id).toEqual([]);
    await page.getByRole('link', { name: 'Back to gallery' }).click();
    await expect(page).toHaveURL(pathToFileURL('dist/index.html').href);
    // Finish the gallery's font requests before navigating to the next edition.
    await page.evaluate(() => document.fonts.ready);
    expect(errors, ed.id).toEqual([]);
  }
});

test('Back returns to the gallery by keyboard and touch without covering Studio', async ({ browser }) => {
  for (const width of [1280, 390, 320]) {
    const touch = width < 500;
    const page = await browser.newPage({ viewport: { width, height: 720 }, hasTouch: touch });
    await installFontRoutes(page);
    await installVirtualClock(page);
    const base = process.env.PW_BASE_URL;
    await page.goto(base + '/studio.html');
    const back = page.getByRole('link', { name: 'Back to gallery' });
    const box = await back.boundingBox();
    const toggle = await page.locator('[data-tg="studio-toggle"]').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(toggle.x + toggle.width);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    if (touch) await back.tap();
    else await back.press('Enter');
    await expect(page).toHaveURL(base + '/index.html');
    await page.close();
  }
});

test('local tabs share blooms and cursors only when opted in', async ({ context }) => {
  const [first, second, other] = await Promise.all(['?tglocal', '?tglocal', ''].map(async query => {
    const page = await context.newPage();
    await installFontRoutes(page);
    await installVirtualClock(page, 2500);
    await page.goto(process.env.PW_BASE_URL + '/type-garden.html' + query);
    return page;
  }));
  await expect(first.getByText('2 gardeners here')).toBeVisible();
  await first.mouse.move(440, 240);
  await expect(second.locator('.tg-peer')).toBeVisible();
  await first.mouse.dblclick(440, 240);
  await expect.poll(() => second.evaluate(() => window.__tg.planting.blooms.length)).toBe(1);
  expect(await other.evaluate(() => window.__tg.planting.blooms.length)).toBe(0);
  await expect(other.locator('[data-tg="peers"]')).toHaveCount(0);
});

test('registered clover draws through Studio generation and both backends', async ({ page }) => {
  await installFontRoutes(page);
  await installVirtualClock(page, 2500);
  await page.goto(process.env.PW_BASE_URL + '/studio.html');
  // With a paused clock, a frame requested before the font loads is skipped.
  await page.waitForFunction(() => window.__tg.fontReady);
  const result = await page.evaluate(async () => {
    const { speciesRegistry } = await import('/src/core/registry.js');
    const { createSvgBackend } = await import('/src/render/svg-backend.js');
    const { renderScene } = await import('/src/core/scene.js');
    const app = window.__tg;
    const clover = speciesRegistry.get('clover');
    let calls = 0;
    const draw = clover.draw;
    clover.draw = (...args) => { calls++; draw(...args); };
    clover.studioDefault = true;
    app.upd({ species: [clover.id] });
    window.__tgClock.set(6000);
    app.frame();
    const canvasCalls = calls;
    const svg = createSvgBackend(1280, 720, '#fff', 'serif');
    renderScene(app.mainState(), 6000, svg.backend);
    return [canvasCalls, calls - canvasCalls, svg.serialize().includes('<path')];
  });
  expect(result[0]).toBeGreaterThan(0);
  expect(result[1]).toBe(result[0]);
  expect(result[2]).toBe(true);
});
