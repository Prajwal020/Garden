import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { installVirtualClock } from './helpers/garden-harness.js';

const EXPECTED_NOTICE = 'This typeface cannot draw some of these characters; a fallback font is used';
const SCRIPTS = [
  { name: 'Kannada', sample: 'ಕನ್ನಡ', followUp: ' a' },
  { name: 'Devanagari', sample: 'नमस्ते', followUp: ' x' },
  { name: 'Cyrillic', sample: 'Привет', followUp: '!' }
];

async function visit(page, path = '/type-garden.html') {
  await installVirtualClock(page, 2000);
  await page.goto(process.env.PW_BASE_URL + path);
  await page.evaluate(async () => {
    await document.fonts.load('700 100px ' + window.__tg.F);
    await document.fonts.ready;
  });
}

test('Latin typing leaves fallback font notice hidden', async ({ page }) => {
  await visit(page);
  await page.keyboard.type('garden & café');
  const notice = page.locator('[data-tg="font-notice"]');
  await expect(notice).toBeHidden();
  await expect(notice).toHaveText('');
});

test('non-Latin scripts show a non-blocking notice without crashing in Type, Poster and SVG', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

  await visit(page, '/type-garden.html');
  const notice = page.locator('[data-tg="font-notice"]');

  for (const { name, sample, followUp } of SCRIPTS) {
    await page.keyboard.press('Enter');
    await expect(notice).toBeHidden();
    // Wait for keydown's synthetic-input guard timer to reset before IME insertion.
    await page.evaluate(() => new Promise(r => setTimeout(r, 20)));

    // Simulate non-Latin input into the hidden typing field (as IME/keyboard commits).
    await page.evaluate(text => {
      const inp = document.querySelector('[data-tg="input"]');
      inp.value = '\u200b' + text;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    }, sample);

    await expect(notice, name).toBeVisible();
    await expect(notice, name).toHaveText(EXPECTED_NOTICE);
    expect(await notice.evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none');

    // Typing after the notice remains unblocked.
    await page.keyboard.type(followUp);
    expect(await page.evaluate(() => window.__tg.state.liveText)).toBe(sample + followUp);

    await page.evaluate(() => { window.__tgClock.set(6000); window.__tg.frame(); });
    const hasDrawnPixels = await page.evaluate(() => {
      const g = window.__tg.cv.getContext('2d', { willReadFrequently: true });
      const data = g.getImageData(0, 0, window.__tg.cv.width, window.__tg.cv.height).data;
      let nonBg = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] || data[i + 1] || data[i + 2]) nonBg++;
      return nonBg > 100;
    });
    expect(hasDrawnPixels, name).toBe(true);

    // Real SVG download stays valid with finite paths and UTF-8 glyphs.
    const pendingSvg = page.waitForEvent('download');
    await page.getByRole('button', { name: 'SVG', exact: true }).click();
    const svgFile = await pendingSvg;
    expect(await svgFile.failure()).toBeNull();
    const svg = await readFile(await svgFile.path(), 'utf8');
    expect(svg, name).toContain('<svg ');
    expect(svg, name).not.toMatch(/NaN|Infinity/);

    // Switch to Poster mode with the same script cleanly.
    await page.getByRole('button', { name: 'Poster', exact: true }).click();
    await page.locator('[data-tg="p-text"]').fill(sample);
    await expect(notice, name + ' Poster').toHaveText(EXPECTED_NOTICE);
    await page.evaluate(() => { window.__tgClock.set(7000); window.__tg.frame(); });
    await page.getByRole('button', { name: 'Type', exact: true }).click();

    // Wither and clear restore hidden state.
    await page.keyboard.press('Backspace');
    expect(await page.evaluate(() => Array.from(window.__tg.state.liveText).length)).toBe(Array.from(sample + followUp).length - 1);
    await page.keyboard.press('Enter');
    await expect(notice, name + ' cleared').toBeHidden();
  }

  expect(errors).toEqual([]);
});

test('Studio editor shows inline non-Latin notice without blocking controls', async ({ page }) => {
  await visit(page, '/studio.html');
  await page.getByRole('button', { name: 'Edit garden' }).click();
  const box = page.locator('[data-key="liveText"]');
  const inlineNotice = page.locator('.font-notice-inline');
  await expect(inlineNotice).toBeHidden();

  await box.fill('ನಮಸ್ಕಾರ\nनमस्ते\nПривет');
  await expect(inlineNotice).toBeVisible();
  await expect(inlineNotice).toHaveText(EXPECTED_NOTICE);

  await box.fill('rose garden');
  await expect(inlineNotice).toBeHidden();
});
