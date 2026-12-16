import { chromium } from 'playwright';
import config from '../playwright.config.js';
import setup from '../tests/global-setup.mjs';
import { EDITIONS, installFontRoutes } from '../tests/e2e/helpers/garden-harness.js';

const stop = await setup();
const browser = await chromium.launch(config.use.launchOptions);
const base = process.env.PW_BASE_URL;
try {
  for (const rate of [1,4]) for (const { file,text,seed } of EDITIONS) {
    const page = await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
    const session = await page.context().newCDPSession(page);
    if (process.argv.includes('--before')) await installFontRoutes(page);
    if (rate>1) await session.send('Emulation.setCPUThrottlingRate',{rate});
    await page.addInitScript(()=>{
      // Record the first painted specimen rather than the blank canvas background.
      const proto = CanvasRenderingContext2D.prototype;
      const originals = {};
      for (const key of ['fill','fillText','drawImage']) {
        const draw = originals[key] = proto[key];
        proto[key] = function(...args) {
          if (this.canvas.isConnected) {
            window.firstArt = performance.now();
            Object.assign(proto, originals);
          }
          return draw.apply(this,args);
        };
      }
    });
    await page.goto(base+'/'+file+'?tgtest=1&tgseed='+seed);
    await page.evaluate(async ({text,rate})=>{
      await document.fonts.ready;
      if (!text) return;
      const app = window.__tg;
      if (rate>1) app.setQuality?.('balanced');
      app.upd({liveText:text});
    },{text,rate});
    await page.waitForFunction(()=>window.firstArt);
    await page.waitForTimeout(1500);
    const stats = await page.evaluate(async ()=>{
      const ticks = [];
      for(let i=0;i<90;i++) ticks.push(await new Promise(requestAnimationFrame));
      const dt = ticks.slice(1).map((v,i)=>v-ticks[i]).sort((a,b)=>a-b);
      const bytes = [...performance.getEntriesByType('resource'),...performance.getEntriesByType('navigation')]
        .filter(r=>!/woff|fonts\.google/.test(r.name)).reduce((sum,r)=>sum+r.decodedBodySize,0);
      return {fps:+(89000/(ticks.at(-1)-ticks[0])).toFixed(1),p95:+dt[84].toFixed(1),
        firstMs:Math.round(window.firstArt),bytes,tier:window.__tg?.quality?.active};
    });
    if (rate===1 && ['index.html','lotus-pond.html','studio.html'].includes(file)) {
      await session.send('HeapProfiler.startSampling',{samplingInterval:16384,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
      await page.evaluate(async()=>{for(let i=0;i<60;i++) await new Promise(requestAnimationFrame);});
      const {profile} = await session.send('HeapProfiler.stopSampling');
      // Native function names such as "toString" must start at zero too.
      const sizes = Object.create(null);
      function visit(n) {
        const key=n.callFrame.functionName || '(anonymous)';
        sizes[key]=(sizes[key]||0)+n.selfSize;
        n.children.forEach(visit);
      }
      visit(profile.head);
      stats.sampleKiB=Math.round(Object.values(sizes).reduce((a,b)=>a+b,0)/1024);
      stats.hot=Object.entries(sizes).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k])=>k);
    }
    console.log(JSON.stringify({file,rate,...stats}));
    await page.close();
  }
} finally {
  await browser.close();
  await stop();
}
