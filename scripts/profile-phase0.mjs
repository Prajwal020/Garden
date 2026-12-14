import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const EDITIONS = [
  { file: 'index.html', text: null },
  { file: 'type-garden.html', text: 'in bloom ' },
  { file: 'sunlit-meadow.html', text: 'in bloom ' },
  { file: 'lotus-pond.html', text: 'still water ' },
  { file: 'night-bloom.html', text: 'night glow ' },
  { file: 'sakura-wind.html', text: 'sakura wind ' },
  { file: 'desert-bloom.html', text: 'arid bloom ' },
  { file: 'studio.html', text: 'mix & grow ' }
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function startServer() {
  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    const full = path.resolve(ROOT, rel);
    if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(full);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => {
    const addr = server.address();
    resolve({ server, url: `http://127.0.0.1:${addr.port}` });
  }));
}

async function measureEdition(browser, baseUrl, edition, { dpr, cpuRate }) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: dpr
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  if (cpuRate > 1) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuRate });
  }

  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  await page.goto(`${baseUrl}/${edition.file}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(300);

  if (edition.text) {
    for (const ch of edition.text) {
      await page.keyboard.type(ch, { delay: 30 });
    }
    await page.mouse.move(640, 320);
    await page.mouse.click(540, 260);
  } else {
    await page.mouse.move(300, 320);
  }

  await page.waitForTimeout(400);

  // Measure 90 rAF intervals
  const stats = await page.evaluate(async () => {
    const deltas = [];
    let last = performance.now();
    await new Promise(resolve => {
      let count = 0;
      function tick(now) {
        deltas.push(now - last);
        last = now;
        count++;
        if (count >= 90) resolve();
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    const sorted = deltas.slice(1).sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const mean = sum / sorted.length;
    const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
    const max = sorted[sorted.length - 1];
    return {
      frames: sorted.length,
      meanMs: Math.round(mean * 100) / 100,
      p95Ms: Math.round(p95 * 100) / 100,
      maxMs: Math.round(max * 100) / 100,
      fps: Math.round((1000 / mean) * 10) / 10
    };
  });

  await context.close();
  return { file: edition.file, dpr, cpuRate, ...stats, errors };
}

const { server, url } = await startServer();
const browser = await chromium.launch({
  executablePath: CHROME_PATH,
  headless: true
});

try {
  const configs = [
    { dpr: 1, cpuRate: 1 },
    { dpr: 2, cpuRate: 1 },
    { dpr: 1, cpuRate: 4 }
  ];
  const results = [];
  for (const cfg of configs) {
    for (const ed of EDITIONS) {
      results.push(await measureEdition(browser, url, ed, cfg));
    }
  }
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
  server.close();
}
