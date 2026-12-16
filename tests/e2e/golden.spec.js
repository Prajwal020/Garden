import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import {
  EDITIONS,
  VIEWPORTS,
  TIMES_MS,
  MAX_DIFF_PCT,
  captureEditionFrames,
  diffPngBuffers
} from './helpers/garden-harness.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const GOLDENS_DIR = path.join(ROOT, 'tests', 'goldens', 'phase0');
const getBaseUrl = baseURL => process.env.PW_BASE_URL || baseURL;

for (const vp of VIEWPORTS) {
  for (const ed of EDITIONS) {
    test(`${ed.id} @ ${vp.name} matches phase0 goldens within ${MAX_DIFF_PCT}%`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
        hasTouch: vp.width < 500
      });
      const page = await ctx.newPage();
      try {
        const { shots, errors } = await captureEditionFrames(page, getBaseUrl(baseURL), ed, vp, TIMES_MS);
        expect(errors, `Unexpected console/page errors for ${ed.id}`).toEqual([]);

        for (const t of TIMES_MS) {
          const goldenPath = path.join(GOLDENS_DIR, `${ed.id}__${vp.name}__${t}ms.png`);
          expect(fs.existsSync(goldenPath), `Missing golden file: ${goldenPath}`).toBe(true);
          const goldenBuf = fs.readFileSync(goldenPath);
          // Phase 0 includes the retired Studio button and desktop drawer.
          // Compare all remaining pixels at the original tolerance. The single
          // Edit control and its behaviour are covered in editor.spec.js.
          const oldStudioMenu = (x,y) =>
            (x >= 12 && x < 110 && y >= 12 && y < (vp.width < 500 ? 64 : 52)) ||
            (vp.width === 1280 && x >= 16 && x < 336 && y >= 60 && y < 614);
          const diff = diffPngBuffers(goldenBuf, shots[t], 8, ed.id === 'studio' ? oldStudioMenu : null);
          expect(diff.widthMatch, `Viewport mismatch for ${ed.id} @ ${vp.name} ${t}ms`).toBe(true);
          expect(
            diff.diffPct,
            `${ed.id} @ ${vp.name} ${t}ms differed by ${diff.diffPct.toFixed(4)}% (${diff.diffPixels}/${diff.totalPixels} px)`
          ).toBeLessThanOrEqual(MAX_DIFF_PCT);
        }
      } finally {
        await ctx.close();
      }
    });
  }
}

test('seeded replay produces identical frames across two fresh loads', async ({ browser, baseURL }) => {
  const sampleEditions = [EDITIONS[1], EDITIONS[3], EDITIONS[7]];
  const vp = VIEWPORTS[0];

  for (const ed of sampleEditions) {
    const run = async () => {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
        hasTouch: false
      });
      const page = await ctx.newPage();
      try {
        const res = await captureEditionFrames(page, getBaseUrl(baseURL), ed, vp, [500, 3000]);
        const scene = await page.evaluate(() => {
          const tg = window.__tg;
          return tg ? tg.letters.map(l => ({ ch: l.ch, id: l.id, ws: l.ws, wi: l.wi, els: l.els, endEls: l.endEls })) : null;
        });
        return { ...res, scene };
      } finally {
        await ctx.close();
      }
    };

    const a = await run();
    const b = await run();
    expect(a.scene, `Missing __tg scene for ${ed.id}`).not.toBeNull();
    expect(a.scene).toEqual(b.scene);
    for (const t of [500, 3000]) {
      const diff = diffPngBuffers(a.shots[t], b.shots[t], 8);
      expect(diff.diffPixels, `Non-deterministic pixels in ${ed.id} @ ${t}ms (${diff.diffPixels} px)`).toBe(0);
    }
  }
});
