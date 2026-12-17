import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import config from '../playwright.config.js';
import setup from '../tests/global-setup.mjs';
import { EDITIONS, VIEWPORTS, TIMES_MS, MAX_DIFF_PCT, diffPngBuffers } from '../tests/e2e/helpers/garden-harness.js';
import { generatedDir, goldenCases, captureCase, filename, phase0, pixelArgs } from '../tests/e2e/helpers/golden-cases.js';
import { contactSheet } from './golden-contact-sheet.mjs';

const {values:args} = parseArgs({options:{
  generator:{type:'string',default:'2'},out:{type:'string'},editions:{type:'string'},
  check:{type:'boolean'},update:{type:'boolean'}
}});
if (!['1','2'].includes(args.generator)) throw Error('Choose --generator 1 or 2');
if (args.check && args.update) throw Error('Use --check or --update separately');
const version = Number(args.generator);
const dir = path.resolve(args.out ?? generatedDir(version));
if (dir === phase0) throw Error('Phase 0 uses the original renderer. Compare those files with npm run test:golden.');
if (args.out === '') throw Error('Expected a directory for --out');
const ids = args.editions?.split(',').map(s=>s.trim()) ?? EDITIONS.map(e=>e.id);
const editions = EDITIONS.filter(ed=>ids.includes(ed.id));
if (!editions.length || editions.length !== ids.length) throw Error('Expected unique edition IDs from '+EDITIONS.map(e=>e.id).join(', '));
const cases = goldenCases(version,editions);
const names = cases.flatMap(c=>c.times.map(t=>filename(c,t)));
const file = name=>path.join(dir,name);
const hash = data=>createHash('sha256').update(data).digest('hex');
const manifest = 'manifest.json', sheet = 'contact-sheet.png';
const existing = [manifest,sheet,...names].filter(name=>fs.existsSync(file(name)));
if (!args.check && !args.update && existing.length) {
  throw Error('Refusing to overwrite '+file(existing[0])+'. Use --update to replace reviewed files.');
}
if (args.check) {
  const missing = names.filter(name=>!fs.existsSync(file(name)));
  if (missing.length) throw Error('Missing baselines in '+dir+'\n'+missing.join('\n'));
  if (version === 2 || fs.existsSync(file(manifest))) {
    const saved = JSON.parse(fs.readFileSync(file(manifest),'utf8'));
    if (saved.generator !== version || saved.quality !== 'high') throw Error('Baseline settings mismatch');
    for (const name of [...names,sheet]) {
      if (saved.sha256[name] !== hash(fs.readFileSync(file(name)))) throw Error('SHA-256 mismatch for '+name);
    }
  }
}

const stop = await setup();
let browser;
try {
  browser = await chromium.launch({...config.use.launchOptions,args:pixelArgs});
  const frames = new Map();
  const failed = [];
  for (const item of cases) {
    // Avoid competing canvas paints in the same browser during the pixel check.
    const first = await captureCase(browser,process.env.PW_BASE_URL,item);
    const second = await captureCase(browser,process.env.PW_BASE_URL,item);
    for (const ms of item.times) {
      const name = filename(item,ms);
      const repeat = diffPngBuffers(first[ms],second[ms],0);
      if (!repeat.widthMatch || repeat.diffPixels) {
        throw Error(`Non-deterministic ${name}: ${repeat.diffPixels} pixels. No files written.`);
      }
      if (args.check) {
        const diff = diffPngBuffers(fs.readFileSync(file(name)),first[ms],8);
        console.log(name,diff.diffPct.toFixed(4)+'%');
        if (!diff.widthMatch || diff.diffPct > MAX_DIFF_PCT) failed.push(name);
      } else {
        frames.set(name,first[ms]);
        console.log('Deterministic',name);
      }
    }
  }
  if (failed.length) throw Error('Baseline mismatch: '+failed.join(', '));
  if (args.check) {
    console.log('Checked '+names.length+' frames without writing files.');
  } else {
    const commit = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
    const playwright = createRequire(import.meta.url)('playwright/package.json').version;
    const allFrames = new Map(frames);
    let included = editions;
    // When refreshing a subset, keep the sheet and hashes for the other
    // editions. Never relabel older captures with a different environment.
    if (args.editions && args.update && fs.existsSync(file(manifest))) {
      const saved = JSON.parse(fs.readFileSync(file(manifest),'utf8'));
      if (saved.generator !== version || saved.quality !== 'high' || saved.commit !== commit ||
          saved.browser.version !== browser.version() || saved.playwright !== playwright ||
          saved.os.platform !== os.platform() || saved.os.release !== os.release() || saved.os.arch !== os.arch()) {
        throw Error('Capture environment changed. Use a fresh output directory or refresh the complete set.');
      }
      included = EDITIONS.filter(e=>ids.includes(e.id) || saved.editions.some(old=>old.id===e.id));
      for (const item of goldenCases(version,included)) for (const ms of item.times) {
        const name = filename(item,ms);
        if (frames.has(name)) continue;
        const data = fs.readFileSync(file(name));
        if (hash(data) !== saved.sha256[name]) throw Error('SHA-256 mismatch for '+name);
        allFrames.set(name,data);
      }
    }
    const allCases = goldenCases(version,included);
    frames.set(sheet,await contactSheet(browser,allCases,allFrames));
    allFrames.set(sheet,frames.get(sheet));
    const metadata = {
      commit, generator:version,quality:'high',editions:included,viewports:VIEWPORTS,timesMs:TIMES_MS,
      seasons:allCases.filter(c=>c.season).map(c=>({season:c.season,viewport:c.vp.name,timesMs:c.times})),
      playwright,
      browser:{name:browser.browserType().name(),version:browser.version(),args:pixelArgs},
      os:{platform:os.platform(),release:os.release(),arch:os.arch()},
      sha256:Object.fromEntries([...allFrames].map(([name,data])=>[name,hash(data)]))
    };
    fs.mkdirSync(dir,{recursive:true});
    const flag = args.update ? 'w' : 'wx';
    for (const [name,data] of frames) fs.writeFileSync(file(name),data,{flag});
    fs.writeFileSync(file(manifest),JSON.stringify(metadata,null,2)+'\n',{flag});
    console.log(`Review ${file(sheet)} and all ${allFrames.size-1} full-size frames before committing any images. Nothing was staged.`);
  }
} finally {
  await browser?.close();
  await stop();
}
