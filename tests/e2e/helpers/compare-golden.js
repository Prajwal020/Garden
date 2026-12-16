import fs from 'node:fs';
import path from 'node:path';
import config from '../../../playwright.config.js';
import { baselineDir, goldenCases, captureCase, filename, legacyMask, phase0, pixelArgs } from './golden-cases.js';
import { test, expect } from '@playwright/test';
import { diffPngBuffers, MAX_DIFF_PCT } from './garden-harness.js';

export function goldenTests(version) {
  const dir = baselineDir(version);
  if (dir !== phase0) test.use({launchOptions:{...config.use.launchOptions,args:pixelArgs}});
  const label = version === 1 ? 'phase0' : 'v2';
  for (const item of goldenCases(version)) {
    const {ed,vp,season,times} = item;
    const title = [ed.id,season].filter(Boolean).join(' ');
    test(`${title} @ ${vp.name} matches ${label} goldens within ${MAX_DIFF_PCT}%`, async ({browser,baseURL}, testInfo) => {
      const shots = await captureCase(browser,process.env.PW_BASE_URL || baseURL,item);
      for (const ms of times) {
        const name = filename(item,ms);
        const goldenPath = path.join(dir,name);
        expect(fs.existsSync(goldenPath), 'Missing golden file: '+goldenPath).toBe(true);
        await compareGolden(testInfo,name,fs.readFileSync(goldenPath),shots[ms],legacyMask(dir,item));
      }
    });
  }
}

export async function compareGolden(testInfo, name, golden, actual, exclude = null) {
  const diff = diffPngBuffers(golden, actual, 8, exclude);
  const result = `${name} differed by ${diff.diffPct.toFixed(4)}% (${diff.diffPixels}/${diff.totalPixels} px)`;
  console.log(result);
  if (!diff.widthMatch || diff.diffPct > MAX_DIFF_PCT) {
    const { image } = diffPngBuffers(golden, actual, 8, exclude, true);
    for (const [label, body] of [['actual',actual],['golden',golden],['diff',image]]) {
      await testInfo.attach(label + '-' + name, { contentType:'image/png', body });
    }
  }
  expect.soft(diff.widthMatch, 'Viewport mismatch for ' + name).toBe(true);
  expect.soft(diff.diffPct, result).toBeLessThanOrEqual(MAX_DIFF_PCT);
}
