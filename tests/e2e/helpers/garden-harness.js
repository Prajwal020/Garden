import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const FONTS_DIR = path.join(ROOT, 'tests', 'fixtures', 'fonts');

let fontManifest = null;
function getFontManifest() {
  if (!fontManifest) {
    fontManifest = JSON.parse(fs.readFileSync(path.join(FONTS_DIR, 'manifest.json'), 'utf8'));
  }
  return fontManifest;
}

export const EDITIONS = [
  { id: 'index', file: 'index.html', text: null, seed: 1 },
  { id: 'type-garden', file: 'type-garden.html', text: 'in bloom', seed: 7 },
  { id: 'sunlit-meadow', file: 'sunlit-meadow.html', text: 'in bloom', seed: 7 },
  { id: 'lotus-pond', file: 'lotus-pond.html', text: 'still water', seed: 11 },
  { id: 'night-bloom', file: 'night-bloom.html', text: 'night glow', seed: 9 },
  { id: 'sakura-wind', file: 'sakura-wind.html', text: 'sakura wind', seed: 14 },
  { id: 'desert-bloom', file: 'desert-bloom.html', text: 'arid bloom', seed: 19 },
  { id: 'studio', file: 'studio.html', text: 'mix & grow', seed: 23 }
];

export const VIEWPORTS = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '390x844', width: 390, height: 844 }
];

export const TIMES_MS = [500, 3000, 8000];
export const MAX_DIFF_PCT = 0.5;

export async function installFontRoutes(page) {
  const m = getFontManifest();
  await page.route(/^https:\/\/fonts\.googleapis\.com\/.*/, async route => {
    const url = route.request().url();
    const css = m.css[url] || Object.values(m.css)[0] || '';
    await route.fulfill({
      status: 200,
      contentType: 'text/css; charset=utf-8',
      headers: { 'access-control-allow-origin': '*' },
      body: css
    });
  });
  await page.route(/^https:\/\/fonts\.gstatic\.com\/.*/, async route => {
    const url = route.request().url();
    const fname = m.files[url];
    if (!fname) {
      await route.abort();
      return;
    }
    const buf = fs.readFileSync(path.join(FONTS_DIR, fname));
    await route.fulfill({
      status: 200,
      contentType: 'font/woff2',
      headers: { 'access-control-allow-origin': '*' },
      body: buf
    });
  });
}

export async function installVirtualClock(page, startMs = 0) {
  await page.addInitScript(initial => {
    window.__tgClock = {
      _t: initial,
      paused: true,
      now() { return this._t; },
      set(v) { this._t = v; }
    };
  }, startMs);
}

async function advanceVirtualTime(page, isIndex, deltaMs) {
  await page.evaluate(({ isIndexPage, ms }) => {
    if (ms <= 0) {
      if (isIndexPage && window.__tgIndex) window.__tgIndex.frame(window.__tgClock.now());
      else if (window.__tg) window.__tg.frame();
      return;
    }
    const stepSize = 16;
    let rem = ms;
    while (rem > 0) {
      const step = Math.min(stepSize, rem);
      window.__tgClock.set(window.__tgClock.now() + step);
      rem -= step;
      if (isIndexPage) {
        if (rem <= 0 && window.__tgIndex) window.__tgIndex.frame(window.__tgClock.now());
      } else if (window.__tg) {
        window.__tg.frame();
      }
    }
  }, { isIndexPage: isIndex, ms: deltaMs });
}

export async function captureEditionFrames(page, baseUrl, ed, vp, timesMs = TIMES_MS) {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await installFontRoutes(page);
  await installVirtualClock(page, 0);

  const url = ed.id === 'index'
    ? `${baseUrl}/${ed.file}`
    : `${baseUrl}/${ed.file}?tgtest=1&tgseed=${ed.seed}`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
  await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
  await page.evaluate(() => new Promise(r => setTimeout(r, 0)));

  const isIndex = ed.id === 'index';
  if (isIndex) {
    await page.evaluate(() => {
      if (window.__tgIndex) window.__tgIndex.resize();
    });
  } else if (ed.text) {
    // Phase 0 captured the original generator. Keep its pixels independent of new-project defaults.
    await page.evaluate(() => window.__tg.upd({genVersion:1}));
    if (ed.id === 'studio') {
      await page.keyboard.press('Enter');
      if (vp.width < 500) {
        const tog = page.locator('[data-tg="studio-toggle"]');
        // Return focus to Edit as in the original mobile capture.
        await tog.click();
        if (await page.locator('.editor').isVisible()) await page.keyboard.press('Escape');
      }
    }
    for (const ch of ed.text) {
      await advanceVirtualTime(page, false, 20);
      if (ch === ' ') {
        await page.keyboard.press('Space');
        // Space on the focused Studio toggle opened the old drawer. Dismiss
        // the modal sheet so the following keys still reach the canvas.
        if (ed.id === 'studio' && vp.width < 500 && await page.locator('.editor').isVisible()) {
          await page.keyboard.press('Escape');
        }
      } else await page.keyboard.type(ch, { delay: 0 });
    }
  }

  // Re-baseline elapsed counter to end of typing (or page load for index)
  const shots = {};
  let elapsed = 0;
  for (const targetMs of timesMs) {
    const stepMs = targetMs - elapsed;
    await advanceVirtualTime(page, isIndex, stepMs);
    elapsed = targetMs;
    await page.evaluate(() => new Promise(r => requestAnimationFrame(r)));
    shots[targetMs] = await page.screenshot({ animations: 'disabled' });
  }

  return { shots, errors };
}

export function diffPngBuffers(bufA, bufB, channelThreshold = 8, exclude = null) {
  const imgA = PNG.sync.read(bufA);
  const imgB = PNG.sync.read(bufB);
  if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
    return {
      widthMatch: false,
      widthA: imgA.width,
      heightA: imgA.height,
      widthB: imgB.width,
      heightB: imgB.height,
      diffPixels: imgA.width * imgA.height,
      totalPixels: imgA.width * imgA.height,
      diffPct: 100
    };
  }
  let totalPixels = 0;
  let diffPixels = 0;
  for (let i = 0; i < imgA.data.length; i += 4) {
    if (exclude && exclude((i / 4) % imgA.width, Math.floor(i / 4 / imgA.width))) continue;
    totalPixels++;
    const dr = Math.abs(imgA.data[i] - imgB.data[i]);
    const dg = Math.abs(imgA.data[i + 1] - imgB.data[i + 1]);
    const db = Math.abs(imgA.data[i + 2] - imgB.data[i + 2]);
    const da = Math.abs(imgA.data[i + 3] - imgB.data[i + 3]);
    if (dr > channelThreshold || dg > channelThreshold || db > channelThreshold || da > channelThreshold) {
      diffPixels++;
    }
  }
  return {
    widthMatch: true,
    diffPixels,
    totalPixels,
    diffPct: (diffPixels / totalPixels) * 100
  };
}
