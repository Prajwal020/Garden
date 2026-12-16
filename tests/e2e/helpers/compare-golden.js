import { expect } from '@playwright/test';
import { diffPngBuffers, MAX_DIFF_PCT } from './garden-harness.js';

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
  expect(diff.widthMatch, 'Viewport mismatch for ' + name).toBe(true);
  expect(diff.diffPct, result).toBeLessThanOrEqual(MAX_DIFF_PCT);
}
