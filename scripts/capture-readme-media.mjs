import { chromium } from 'playwright';
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import config from '../playwright.config.js';
import setup from '../tests/global-setup.mjs';
import { EDITIONS, installVirtualClock } from '../tests/e2e/helpers/garden-harness.js';

const dir = 'docs/media/';
await mkdir(dir,{recursive:true});
const stop = await setup();
const browser = await chromium.launch(config.use.launchOptions);
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  await installVirtualClock(page);
  for (const {file,id,seed,text} of EDITIONS) {
    if (!text) continue;
    await page.goto(process.env.PW_BASE_URL + '/' + file + '?tgtest=1&tgseed=' + seed);
    await page.waitForFunction(() => window.__tg.fontReady);
    const data = await page.evaluate(async words => {
      const {renderFile} = await import('/src/export/output.js');
      const app = window.__tg;
      app.upd({liveText:words});
      const file = await renderFile(app,{format:'png',width:840,height:480,quality:100},new AbortController().signal);
      const reader = new FileReader();
      return new Promise(resolve => {
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(file);
      });
    },text);
    await writeFile(dir + id + '.png',Buffer.from(data,'base64'));
    if (id !== 'studio') continue;

    await page.evaluate(() => {
      window.__tg.upd({mode:'poster',preset:'grow',text:'Garden',seed:23});
    });
    const frames = [];
    for (let i=0; i<90; i++) {
      const data = await page.evaluate(index => {
        const app = window.__tg;
        app.posterDraw(app.pcv.getContext('2d'),index*1000/15);
        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 480;
        canvas.getContext('2d').drawImage(app.pcv,0,216,1080,648,0,0,800,480);
        return canvas.toDataURL().split(',')[1];
      },i);
      frames.push(Buffer.from(data,'base64'));
    }
    const path = dir + 'hero.gif';
    execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','15','-f','image2pipe','-vcodec','png',
      '-i','-','-filter_complex','split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
      '-loop','0',path],{input:Buffer.concat(frames),windowsHide:true});
    if ((await stat(path)).size > 3000000) throw Error('Hero GIF exceeded 3 MB');
  }
} finally {
  await browser.close();
  await stop();
}
