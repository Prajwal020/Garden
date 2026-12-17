import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EDITIONS, VIEWPORTS, TIMES_MS, captureEditionFrames } from './garden-harness.js';

const root = fileURLToPath(new URL('../../goldens/',import.meta.url));
export const phase0 = path.join(root,'phase0');
export function generatedDir(version) {
  return path.resolve(process.env.GOLDENS_DIR || root,'v'+version);
}
export function baselineDir(version) {
  return version === 1 && !process.env.GOLDENS_DIR ? phase0 : generatedDir(version);
}

// Hardware compositing and multi-threaded rasterization can round a channel differently.
export const pixelArgs = [
  '--disable-accelerated-2d-canvas',
  '--disable-gpu',
  '--disable-gpu-compositing',
  '--disable-gpu-rasterization',
  '--num-raster-threads=1',
  // Linux Chromium otherwise varied by four border pixels in Sakura summer.
  ...(process.platform === 'linux' ? ['--disable-partial-raster','--disable-skia-runtime-opts'] : []),
  '--force-color-profile=srgb'
];

export function goldenCases(version, editions = EDITIONS) {
  const cases = VIEWPORTS.flatMap(vp => editions.map(ed => ({ed,vp,times:TIMES_MS,version})));
  const sakura = editions.find(ed=>ed.id === 'sakura-wind');
  if (version === 2 && sakura) {
    for (const season of ['spring','summer','autumn','winter']) {
      cases.push({ed:sakura,vp:VIEWPORTS[0],times:[3000],version,season});
    }
  }
  return cases;
}

export function filename({ed,vp,season}, ms) {
  return [ed.id,season,vp.name,ms+'ms'].filter(Boolean).join('__')+'.png';
}

export function legacyMask(dir, {ed,vp}) {
  // Only the original Phase 0 Studio screenshots contain the retired controls.
  if (dir !== phase0 || ed.id !== 'studio') return null;
  return (x,y) =>
    (x >= 12 && x < 110 && y >= 12 && y < (vp.width < 500 ? 64 : 52)) ||
    (vp.width === 1280 && x >= 16 && x < 336 && y >= 60 && y < 614);
}

export async function captureCase(browser, base, {ed,vp,times,version,season}) {
  const ctx = await browser.newContext({
    viewport:{width:vp.width,height:vp.height},deviceScaleFactor:1,hasTouch:vp.width < 500
  });
  try {
    const page = await ctx.newPage();
    const {shots,errors} = await captureEditionFrames(page,base,ed,vp,times,{genVersion:version,season});
    if (errors.length) throw Error(`${ed.id} console or page errors: ${errors.join(', ')}`);
    return shots;
  } finally {
    await ctx.close();
  }
}
