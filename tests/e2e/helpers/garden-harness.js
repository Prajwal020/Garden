import { PNG } from 'pngjs';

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

export async function captureEditionFrames(page, baseUrl, ed, vp, timesMs = TIMES_MS, { genVersion = 1, season } = {}) {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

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
    await page.waitForFunction(() => window.__tg?.fontReady);
    await page.evaluate(({genVersion,season}) => {
      const app = window.__tg;
      if (genVersion === 1) app.upd({genVersion:1});
      if (app.state.genVersion !== genVersion) {
        throw Error(`Expected generator ${genVersion}, got ${app.state.genVersion}`);
      }
      app.setQuality('high');
      if (season) app.upd({season, palette:app.theme.seasons[season].palette});
      if (app.quality.mode !== 'high' || app.quality.active !== 'high' ||
          (season && app.state.season !== season)) throw Error('Incorrect capture settings');
    }, {genVersion,season});
    if (ed.id === 'studio') {
      await page.keyboard.press('Enter');
      if (genVersion === 1 && vp.width < 500) {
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
        if (genVersion === 1 && ed.id === 'studio' && vp.width < 500 && await page.locator('.editor').isVisible()) {
          await page.keyboard.press('Escape');
        }
      } else await page.keyboard.type(ch, { delay: 0 });
    }
    if (genVersion === 2) {
      const typed = await page.evaluate(() => window.__tg.state.liveText);
      if (typed !== ed.text) throw Error(`Unexpected text in ${ed.id}: ${JSON.stringify(typed)}`);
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

export function diffPngBuffers(bufA, bufB, channelThreshold = 8, exclude = null, renderDiff = false) {
  const imgA = PNG.sync.read(bufA);
  const imgB = PNG.sync.read(bufB);
  if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
    let image;
    if (renderDiff) {
      const width = Math.max(imgA.width,imgB.width), height = Math.max(imgA.height,imgB.height);
      const pad = source => {
        const target = new PNG({width,height});
        PNG.bitblt(source,target,0,0,source.width,source.height,0,0);
        return PNG.sync.write(target);
      };
      image = diffPngBuffers(pad(imgA),pad(imgB),channelThreshold,exclude,true).image;
    }
    return {
      image,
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
  const diff = renderDiff ? new PNG({ width:imgA.width, height:imgA.height }) : null;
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
      if (diff) diff.data.writeUInt32BE(0xff1744ff,i);
    } else if (diff) {
      const gray = Math.round((imgA.data[i]+imgA.data[i+1]+imgA.data[i+2])/6);
      diff.data[i] = diff.data[i+1] = diff.data[i+2] = gray;
      diff.data[i+3] = 255;
    }
  }
  return {
    image: diff && PNG.sync.write(diff),
    widthMatch: true,
    diffPixels,
    totalPixels,
    diffPct: (diffPixels / totalPixels) * 100
  };
}
