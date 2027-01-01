import { test, expect } from '@playwright/test';
import { EDITIONS, VIEWPORTS, captureEditionFrames, diffPngBuffers } from './helpers/garden-harness.js';
import { goldenTests } from './helpers/compare-golden.js';

const getBaseUrl = baseURL => process.env.PW_BASE_URL || baseURL;
goldenTests(1);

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
        if (process.platform === 'linux' && browser.browserType().name() === 'webkit') {
          // Pin the canvas backend for repeat screenshots. Accelerated WebKit
          // intermittently rounds the same Lotus Pond edge differently.
          await page.addInitScript(() => {
            const getContext = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (type, options) {
              if (type === '2d') options = { ...options, willReadFrequently: true };
              return getContext.call(this, type, options);
            };
          });
        }
        const res = await captureEditionFrames(page, getBaseUrl(baseURL), ed, vp, [500, 3000], {genVersion:1});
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
