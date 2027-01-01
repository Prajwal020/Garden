import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { EDITIONS, installVirtualClock } from './helpers/garden-harness.js';

const btn = (page, name) => page.getByRole('button', { name, exact: true });
const open = page => btn(page, 'Projects').click();
const close = page => btn(page, 'Close projects').click();
const row = (page, name) => page.getByRole('listitem').filter({ hasText: name });
const state = page => page.evaluate(() => window.__tg.state);
const hash = page => page.evaluate(() => window.__tg.sceneHash);
const status = page => page.getByRole('dialog').getByRole('status');
const upload = (page, source) => page.locator('input[type=file]').setInputFiles({
  name: 'garden.json', mimeType: 'application/json', buffer: Buffer.from(source)
});

async function waitForGardenFont(page) {
  await page.evaluate(async () => {
    // Scene hashes include glyph widths. Wait for the engine's font and layout.
    await document.fonts.load('700 100px ' + window.__tg.F);
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(resolve));
  });
}

async function visit(page, edition = 'studio') {
  await installVirtualClock(page, 2000);
  await page.goto(process.env.PW_BASE_URL + '/' + edition + '.html');
  await waitForGardenFont(page);
}

async function save(page, name) {
  await page.locator('#project-name').fill(name);
  await btn(page, 'Save project').click();
  await expect(status(page)).toHaveText('Project saved.');
}

test('each edition can save and reopen both Type and Poster with its own settings', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await installVirtualClock(page, 1200);
  for (const ed of EDITIONS.slice(1)) {
    await page.goto(process.env.PW_BASE_URL + '/' + ed.file + '?tgseed=-777');
    await waitForGardenFont(page);
    await page.keyboard.press('Enter');
    await page.keyboard.type('blue sky');
    const typed = await hash(page);
    await open(page);
    await expect(row(page, 'Draft · blue sky')).toBeVisible();
    await save(page, 'Type save');
    await close(page);
    await btn(page, 'Poster').click();
    await page.locator('[data-tg=p-text]').fill('gold');
    const poster = await hash(page);
    await open(page);
    await expect(row(page, 'Draft · gold')).toBeVisible();
    await save(page, 'Poster save');
    await expect(page.getByRole('listitem')).toHaveCount(2);
    for (const [name, expected] of [['Type save', typed], ['Poster save', poster]]) {
      await btn(row(page, name), 'Open').click();
      await expect(page.getByRole('dialog')).toBeHidden();
      expect(await hash(page), ed.id).toBe(expected);
      expect((await state(page)).seed).toBe(-777);
      await open(page);
    }
    await close(page);
  }
  expect(errors).toEqual([]);
});

test('save, rename, duplicate, confirm deletion and reopen the same geometry after reload', async ({ page }) => {
  await visit(page);
  await page.keyboard.press('Enter');
  await page.keyboard.type('new leaf');
  await btn(page, 'Edit garden').click();
  await page.locator('.editor summary').filter({hasText:'Plants'}).click();
  await btn(page, 'Daisy').click();
  await page.locator('.editor summary').filter({hasText:'Colour'}).click();
  await page.locator('#edit-red').fill('#cc4455');
  await btn(page, 'Done').click();
  const before = await state(page);
  const original = await hash(page);
  await open(page);
  await save(page, 'New garden');
  await expect(row(page, 'New garden').locator('img')).toHaveJSProperty('complete', true);
  expect(await row(page, 'New garden').locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await btn(row(page, 'New garden'), 'Rename').click();
  await page.getByLabel('New project name').fill('Maple');
  await btn(page, 'Save name').click();
  await btn(row(page, 'Maple'), 'Duplicate').click();
  await btn(row(page, 'Maple copy'), 'Delete').click();
  await btn(page, 'Cancel').click();
  await btn(row(page, 'Maple copy'), 'Delete').click();
  await btn(page, 'Confirm delete').click();
  await expect(row(page, 'Maple copy')).toHaveCount(0);
  await page.reload();
  await open(page);
  await btn(row(page, 'Maple'), 'Open').click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await state(page)).toEqual(before);
  expect(await hash(page)).toBe(original);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('autosave debounces a typing session into a recoverable draft without overwriting a snapshot', async ({ page }) => {
  await visit(page, 'lotus-pond');
  await page.keyboard.type('still');
  await open(page);
  await save(page, 'Pond');
  await close(page);
  await expect(page.getByRole('dialog')).toBeHidden();
  // WebKit can restore focus to Projects, where Space reopens the dialog.
  await page.locator('[data-tg="input"]').pressSequentially(' water');
  await expect(page.locator('[data-tg="cv"]')).toHaveAccessibleName(/still water/);
  const before = await hash(page);
  await expect.poll(() => page.evaluate(async () => {
    const { projectLibrary } = await import('/src/state/projects.js');
    return (await projectLibrary(window.__tg.theme).recent()).map(r => [r.draft, r.config.liveText]);
  })).toEqual([[true, 'still water'], [false, 'still']]);
  await page.reload();
  await open(page);
  await btn(row(page, 'Draft'), 'Open').click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await hash(page)).toBe(before);
});

test('history coalesces slider gestures and ignores non-geometry changes', async ({ page }) => {
  await visit(page);
  const original = await hash(page);
  await page.evaluate(() => { window.firstScene = window.__tg.scene; });
  await page.locator('[data-tg="sw"]').nth(1).click();
  await btn(page, 'Edit garden').click();
  await page.locator('.editor summary').filter({hasText:'Environment'}).click();
  await page.locator('#edit-particles').selectOption('petals');
  await btn(page, 'Done').click();
  await btn(page, 'Edit garden').click();
  await page.locator('.editor summary').filter({hasText:'Plants'}).click();
  expect(await page.evaluate(() => window.firstScene === window.__tg.scene)).toBe(true);
  const range = page.getByRole('slider', { name: 'Vine density' });
  await range.scrollIntoViewIfNeeded();
  const box = await range.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 5, box.y + box.height / 2, { steps: 10 });
  await page.mouse.up();
  const changed = await hash(page);
  expect(changed).not.toBe(original);
  await page.keyboard.press('Control+z');
  expect(await hash(page)).toBe(original);
  await expect(range).toHaveValue('1');
  await page.keyboard.press('Control+Shift+z');
  expect(await hash(page)).toBe(changed);
  await btn(page, 'Regrow garden').click();
  await btn(page, 'Done').click();
  expect(await hash(page)).not.toBe(changed);
  await open(page);
  await btn(page, 'Undo').click();
  expect(await hash(page)).toBe(changed);
  await btn(page, 'Redo').click();
  expect(await hash(page)).not.toBe(changed);
  await btn(page, 'Reset to defaults').click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await hash(page)).toBe(original);
  expect((await state(page)).palette).toBe(0);
});

test('edit timing, clear, wither and retyping leave no randomness in the saved scene', async ({ page }) => {
  await visit(page, 'sakura-wind');
  await page.keyboard.type('pink sky');
  const original = await hash(page);
  await page.keyboard.press('Backspace');
  await page.keyboard.type('y');
  expect(await hash(page)).toBe(original);
  await page.keyboard.press('Enter');
  await page.keyboard.type('pink');
  await page.evaluate(() => { window.__tgClock.set(5830); window.__tg.frame(); });
  await page.keyboard.type(' sky');
  expect(await hash(page)).toBe(original);
  await page.keyboard.press('Control+z');
  expect((await state(page)).liveText).toBe('pink sk');
  await page.keyboard.press('Control+y');
  expect(await hash(page)).toBe(original);
});

test('Poster JSON exports, rejects invalid files without changing the scene, then restores and migrates', async ({ page }) => {
  await visit(page, 'night-bloom');
  await btn(page, 'Poster').click();
  await page.locator('[data-tg=p-text]').fill('starry');
  await page.locator('[data-tg=p-preset]').nth(2).click();
  const original = await hash(page);
  await open(page);
  const download = page.waitForEvent('download');
  await btn(page, 'Export JSON').click();
  const json = await readFile(await (await download).path(), 'utf8');
  const config = JSON.parse(json);
  expect(config).toEqual(await state(page));
  expect(config.genVersion).toBe(2);
  for (const [source, message] of [
    ['{broken', 'invalid JSON'], [' '.repeat(65537), '64 KB'],
    [JSON.stringify({ ...config, schemaVersion: 88 }), 'Unsupported project version'],
    [JSON.stringify({ ...config, genVersion: 33 }), 'Unsupported generator version'],
    [JSON.stringify({ ...config, edition: 'studio' }), 'original garden edition']
  ]) {
    await upload(page, source);
    await expect(status(page)).toContainText(message);
    expect(await hash(page)).toBe(original);
  }
  await btn(page, 'Reset to defaults').click();
  await open(page);
  await upload(page, json);
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await hash(page)).toBe(original);
  await expect(page.locator('[data-tg=p-text]')).toHaveValue('starry');
  await open(page);
  const { liveText, genVersion, ...legacy } = config;
  await upload(page, JSON.stringify({ ...legacy, schemaVersion: 1 }));
  await expect(page.getByRole('dialog')).toBeHidden();
  expect((await state(page)).liveText).toBe('starry');
  expect((await state(page)).genVersion).toBe(1);
});

test('bad stored data is recoverable and a stale draft cannot overwrite a saved project', async ({ page }) => {
  await visit(page);
  const original = await hash(page);
  const records = await page.evaluate(async () => {
    const { projectLibrary } = await import('/src/state/projects.js');
    const app = window.__tg;
    const db = projectLibrary(app.theme);
    const draft = { config: app.state, name: 'My draft', thumbnail: app.thumbnail(), draft: true };
    const id = await db.save(draft);
    await db.rename(id, 'Keep');
    await db.save({ ...draft, id, config: { ...app.state, seed: 101 } });
    const rows = await db.recent();
    await db.save({ name: 'Damaged', config: { schemaVersion: 100 }, thumbnail: '' });
    return rows.map(r => [r.name, r.config.seed]);
  });
  expect(records).toEqual([['My draft', 101], ['Keep', 23]]);
  await open(page);
  await btn(row(page, 'Damaged'), 'Open').click();
  await expect(status(page)).toContainText('Unsupported project version');
  expect(await hash(page)).toBe(original);
  await btn(row(page, 'Damaged'), 'Delete').click();
  await btn(page, 'Confirm delete').click();
  await expect(row(page, 'Damaged')).toHaveCount(0);
});

for (const error of ['SecurityError', 'QuotaExceededError']) {
  test('handles ' + error + ' and keeps JSON export available', async ({ page }) => {
    await page.addInitScript(reason => {
      const fail = () => { throw new DOMException('Storage test', reason); };
      if (reason === 'SecurityError') Object.defineProperty(window, 'indexedDB', { get: fail });
      else IDBObjectStore.prototype.put = fail;
    }, error);
    await visit(page);
    await open(page);
    await page.locator('#project-name').fill('test');
    await btn(page, 'Save project').click();
    await expect(status(page)).toContainText(error === 'SecurityError' ? 'unavailable' : 'storage is full');
    const download = page.waitForEvent('download');
    await btn(page, 'Export JSON').click();
    expect((await download).suggestedFilename()).toBe('studio.garden.json');
    await close(page);
    await page.keyboard.type('a');
    expect((await state(page)).liveText).toBe('studioa');
  });
}

test('mobile Projects works with touch and keeps the gallery and Studio controls accessible', async ({ browser }) => {
  for (const width of [320, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: true });
    await visit(page);
    const toggle = page.locator('[data-tg=studio-toggle]');
    const back = page.getByRole('link', { name: 'Back to gallery' });
    const projects = btn(page, 'Projects');
    const boxes = await Promise.all([toggle, back, projects, btn(page, 'Type')].map(el => el.boundingBox()));
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].x).toBeGreaterThanOrEqual(boxes[i-1].x + boxes[i-1].width);
    await projects.tap();
    await save(page, 'Long name '.repeat(5).trim());
    const dialog = page.getByRole('dialog');
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.close();
  }
});
