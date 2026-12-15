import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import config from '../playwright.config.js';
import setup from '../tests/global-setup.mjs';
import { EDITIONS, installFontRoutes, installVirtualClock } from '../tests/e2e/helpers/garden-harness.js';

const dir = 'docs/previews/social';
await mkdir(dir, { recursive:true });
const browser = await chromium.launch(config.use.launchOptions);
const stop = await setup();
try {
  const page = await browser.newPage({viewport:{width:1200,height:630}});
  await installFontRoutes(page);
  await installVirtualClock(page, 3000);
  for (const {file,id,seed,text} of EDITIONS) {
    await page.goto(process.env.PW_BASE_URL + '/' + file + '?tgtest=1&tgseed=' + seed);
    await page.evaluate(() => document.fonts.ready);
    const path = dir + '/' + id + '.png';
    if (!text) {
      await page.addStyleTag({content: '.grid .card:nth-child(n+4) {visibility: hidden}'});
      await page.evaluate(() => window.__tgIndex.frame(3000));
      await page.screenshot({path});
      continue;
    }
    const data = await page.evaluate(async words => {
      const {renderFile} = await import('/src/export/output.js');
      const app = window.__tg;
      app.upd({liveText:words});
      const file = await renderFile(app,{format:'png',width:1200,height:630,quality:100},new AbortController().signal);
      const reader = new FileReader();
      return new Promise(resolve => {
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(file);
      });
    }, text);
    await writeFile(path,Buffer.from(data,'base64'));
  }
} finally {
  await browser.close();
  await stop();
}
