import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { EDITIONS, VIEWPORTS, TIMES_MS, captureEditionFrames } from '../tests/e2e/helpers/garden-harness.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GOLDENS_DIR = path.join(ROOT, 'tests', 'goldens', 'phase0');
fs.mkdirSync(GOLDENS_DIR, { recursive: true });

const CHROME_PATH = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].find(p => p && fs.existsSync(p));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const clean = (req.url || '/').split('?')[0];
      let rel = decodeURIComponent(clean === '/' ? '/index.html' : clean).replace(/^\/+/, '');
      let fp = path.resolve(ROOT, rel);
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) {
        res.writeHead(404).end('Not found');
        return;
      }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      resolve({ srv, url: `http://127.0.0.1:${port}` });
    });
  });
}

const { srv, url } = await startServer();
const browser = await chromium.launch({
  headless: true,
  executablePath: CHROME_PATH || undefined
});

try {
  let count = 0;
  for (const vp of VIEWPORTS) {
    for (const ed of EDITIONS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
        hasTouch: vp.width < 500
      });
      const page = await ctx.newPage();
      const { shots, errors } = await captureEditionFrames(page, url, ed, vp, TIMES_MS);
      if (errors.length) {
        throw new Error(`Console/page errors in ${ed.id} (${vp.name}): ${errors.join('; ')}`);
      }
      for (const t of TIMES_MS) {
        const outFile = path.join(GOLDENS_DIR, `${ed.id}__${vp.name}__${t}ms.png`);
        fs.writeFileSync(outFile, shots[t]);
        count++;
      }
      await ctx.close();
      console.log(`Captured golden: ${ed.id} (${vp.name})`);
    }
  }
  console.log(`Saved ${count} golden screenshots in ${GOLDENS_DIR}`);
} finally {
  await browser.close();
  srv.close();
}
