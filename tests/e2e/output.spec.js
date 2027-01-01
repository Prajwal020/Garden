import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { installVirtualClock, diffPngBuffers } from './helpers/garden-harness.js';

const ffprobe = spawnSync('ffprobe',['-version'],{windowsHide:true});
const button = (page,name) => page.getByRole('button',{name,exact:true});
const output = page => page.locator('dialog.output');
const field = (page,key) => output(page).locator('[name=' + key + ']');
const getHash = page => page.evaluate(() => window.__tg.sceneHash);

async function visit(page, path = '/studio.html') {
  await installVirtualClock(page, 3000);
  await page.goto(process.env.PW_BASE_URL + path);
  await page.waitForFunction(() => window.__tg?.fontReady);
  await page.evaluate(() => document.fonts.ready);
}
async function open(page) {
  await button(page,'Projects').click();
  await button(page,'Export & share').click();
  await expect(output(page)).toBeVisible();
}
async function download(page,format) {
  await field(page,'format').selectOption(format);
  const pending = page.waitForEvent('download',{timeout:15000});
  await button(output(page),'Download').click();
  const item = await pending;
  expect(await item.failure()).toBeNull();
  return item.path();
}
async function decode(page, file, mime) {
  const buffer = await readFile(file);
  const result = await page.evaluate(async ([type, data]) => {
    const img = new Image();
    img.src = 'data:image/' + type + ';base64,' + data;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const g = canvas.getContext('2d');
    g.drawImage(img,0,0);
    const rgba = g.getImageData(0,0,img.width,img.height).data;
    let clear = 0, ink = 0;
    for (let i=3; i<rgba.length; i+=4) {
      if (!rgba[i]) clear++;
      if (rgba[i] === 255) ink++;
    }
    return { w:img.width, h:img.height, clear, ink, png:canvas.toDataURL().split(',')[1] };
  },[mime,buffer.toString('base64')]);
  expect([result.w,result.h]).toEqual([480,320]);
  return result;
}

test('downloads decode as opaque PNG, transparent PNG, JPEG, embedded SVG and project JSON', async ({page,browserName}) => {
  await visit(page);
  await open(page);
  await field(page,'aspect').selectOption('3:2');
  await field(page,'resolution').selectOption('1080');
  await expect(field(page,'height')).toHaveValue('720');
  await field(page,'width').fill('480');
  await field(page,'height').fill('320');
  const png = await decode(page, await download(page,'png'), 'png');
  expect(png.ink).toBe(480*320);
  const alpha = await decode(page, await download(page,'alpha'), 'png');
  expect(alpha.clear).toBeGreaterThan(10000);
  expect(alpha.ink).toBeGreaterThan(1000);
  expect((await decode(page,await download(page,'jpeg'),'jpeg')).ink).toBe(480*320);
  const svg = await download(page,'svg');
  const markup = await readFile(svg,'utf8');
  expect(markup).toContain('data:font/');
  expect(markup).not.toContain('fonts.googleapis.com');
  const vector = await decode(page,svg,'svg+xml');
  if (browserName === 'chromium') {
    const diff = diffPngBuffers(Buffer.from(png.png,'base64'),Buffer.from(vector.png,'base64'),16);
    expect(diff.diffPct).toBeLessThan(1);
  }
  expect(JSON.parse(await readFile(await download(page,'json'),'utf8'))).toEqual(await page.evaluate(()=>window.__tg.state));
});

test('Poster animation files contain every requested frame and cancel does not download a partial file', async ({page}) => {
  await visit(page);
  await button(page,'Poster').click();
  await button(page,'Export & share').click();
  await field(page,'width').fill('320');
  await field(page,'height').fill('240');
  await field(page,'format').selectOption('zip');
  await field(page,'duration').fill('1');
  await field(page,'fps').selectOption('24');
  const zip = await readFile(await download(page,'zip'));
  expect(zip.readUInt16LE(zip.length-12)).toBe(24);
  expect(zip.includes(Buffer.from('frame_0024.png'))).toBe(true);
  await field(page,'duration').fill('15');
  const partial = [];
  page.on('download',d => partial.push(d.suggestedFilename()));
  await button(output(page),'Download').click();
  await button(output(page),'Cancel export').click();
  await expect(output(page).getByRole('status')).toHaveText('Export cancelled.');
  expect(partial).toEqual([]);
});

test('Poster videos decode with the requested size, duration and frame count', async ({page}) => {
  const missing = ffprobe.error?.code === 'ENOENT';
  const message = 'Install FFmpeg with ffprobe on PATH to validate exported video files.';
  test.skip(missing && process.env.REQUIRE_FFPROBE !== '1', message);
  expect(ffprobe.status, message + ' ' + (ffprobe.error?.message || '')).toBe(0);
  await visit(page);
  await button(page,'Poster').click();
  await button(page,'Export & share').click();
  await field(page,'width').fill('320');
  await field(page,'height').fill('240');
  await field(page,'format').selectOption('zip');
  await field(page,'duration').fill('1');
  await field(page,'fps').selectOption('24');
  for (const kind of ['mp4','webm']) {
    const available = await page.evaluate(async k => {
      const {videoConfig} = await import('/src/export/video.js');
      return !!await videoConfig(k,{width:320,height:240,fps:24,quality:90});
    },kind);
    const option = field(page,'format').locator('[value=' + kind + ']');
    await expect(option).toHaveJSProperty('hidden',!available);
    if (!available) continue;
    const file = await download(page,kind);
    const probe = JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries',
      'stream=width,height,codec_name,nb_read_frames:format=duration','-of','json',file],{encoding:'utf8'}));
    expect(probe.streams[0]).toMatchObject({codec_name:kind==='mp4'?'h264':'vp8',width:320,height:240,nb_read_frames:'24'});
    expect(Number(probe.format.duration)).toBeCloseTo(1,3);
  }
});

test('share and presentation links round-trip a custom scene and block edits in presentation', async ({page,context}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'clipboard',{value:undefined});
    Object.defineProperty(navigator,'share',{value:undefined});
  });
  await visit(page);
  await page.evaluate(() => {
    const e = window.__tg;
    e.upd({ seed: -200, liveText:'sky\nbloom', design:{ ...e.state.design, length:115, gradient:53 } });
  });
  const expected = await getHash(page);
  await open(page);
  const dialog = output(page);
  for (const view of [false,true]) {
    await field(page,'view').setChecked(view);
    await button(dialog,view?'Share':'Copy link').click();
    const link = dialog.getByLabel('Garden link');
    await expect(link).toBeVisible();
    const url = new URL(await link.inputValue());
    expect(url.search).toBe('');
    expect(url.hash.startsWith(view?'#view&c=':'#c=')).toBe(true);
    const tab = await context.newPage();
    await visit(tab,url.pathname + url.hash);
    await expect.poll(()=>getHash(tab)).toBe(expected);
    await expect(button(tab,'Projects')).toBeVisible({visible:!view});
    await tab.keyboard.type('green');
    expect((await getHash(tab)) === expected).toBe(view);
    await tab.close();
  }
  await page.evaluate(() => {
    const words = () => Array.from(crypto.getRandomValues(new Uint16Array(2048)),x=>String.fromCharCode(0x4e00+x%20000)).join('');
    window.__tg.upd({ liveText:words(),text:words() });
  });
  const pending = page.waitForEvent('download');
  await button(dialog,'Copy link').click();
  expect((await pending).suggestedFilename()).toBe('studio.garden.json');
  await expect(dialog.getByRole('status')).toContainText('Too large');
});

test('damaged links leave the original garden editable', async ({page}) => {
  await visit(page,'/studio.html#c=zbroken');
  await expect(page.locator('.project-notice')).toContainText('damaged');
  await page.keyboard.type('x');
  expect(await page.evaluate(()=>window.__tg.state.liveText)).toBe('studiox');
});

test('v2 has matching PNG and SVG contours even with identical text and ground colours', async ({page,browserName}) => {
  await visit(page);
  expect(await page.evaluate(() => window.__tg.state.genVersion)).toBe(2);
  await page.evaluate(() => {
    const app = window.__tg;
    app.upd({liveText:'bloom', customColors:{bg:'#eeeeee',text:'#eeeeee',red:'#b34234',
      blue:'#224d32',line:'#feead5',accent:'#e09936'}});
  });
  await open(page);
  await field(page,'width').fill('480');
  await field(page,'height').fill('320');
  const png = await decode(page,await download(page,'png'),'png');
  const file = await download(page,'svg');
  const svg = await readFile(file,'utf8');
  expect(svg.match(/<text [^>]*stroke="#000000"/g)).toHaveLength(5);
  expect(svg).not.toMatch(/NaN|Infinity/);
  const vector = await decode(page,file,'svg+xml');
  if (browserName === 'chromium') {
    const diff = diffPngBuffers(Buffer.from(png.png,'base64'),Buffer.from(vector.png,'base64'),16);
    expect(diff.diffPct).toBeLessThan(1);
  }
  expect(JSON.parse(await readFile(await download(page,'json'),'utf8')).genVersion).toBe(2);
});
