import test from 'node:test';
import assert from 'node:assert/strict';
import { themeRegistry } from '../../src/core/registry.js';
import { registerAllSpecies } from '../../src/botanicals/index.js';
import { defaultConfig, validateConfig, parseProject } from '../../src/state/config.js';
import { generate, sceneHash } from '../../src/core/generate.js';
import { contrast, outlineColor, MIN_CONTRAST, protectType } from '../../src/render/ink.js';
import { smooth, windOffset } from '../../src/environment/wind.js';
import { parseUnicodeRange, unsupportedChars, primaryFontFamily } from '../../src/typography/charset.js';
import { createRng } from '../../src/core/rng.js';
import { encodeHash, decodeHash } from '../../src/share/codec.js';

registerAllSpecies();
for (const id of ['type-garden','sunlit-meadow','lotus-pond','night-bloom','sakura-wind','desert-bloom','studio']) {
  await import('../../src/themes/' + id + '.js');
}

const context = theme => ({theme, width:1024, height:600, measureWidth:ch => ch === ' ' ? .33 : .58});

test('v2 is the default and both generators preserve projects and shared links', async () => {
  for (const theme of themeRegistry.list()) {
    for (const mode of ['type','poster']) {
      const v2 = validateConfig({...defaultConfig(theme), mode, liveText:theme.defaultText},theme);
      assert.equal(v2.genVersion,2);
      const original = validateConfig({...v2,genVersion:1},theme);
      const base = generate(original,context(theme));
      const before = sceneHash(base);
      const v1Link = await decodeHash(await encodeHash(original),theme);
      assert.equal(sceneHash(generate(v1Link.config,context(theme))),before);
      const scene = generate(v2,{...context(theme),prefix:base.letters});
      const hash = sceneHash(scene);
      assert.notEqual(hash,before);
      const link = await decodeHash(await encodeHash(v2,true),theme);
      assert.equal(link.view,true);
      assert.equal(sceneHash(generate(link.config,context(theme))),hash);
      assert.equal(sceneHash(generate(parseProject(JSON.stringify(v2),theme),context(theme))),hash);
      assert.equal(sceneHash(base),before);
      assert.equal(sceneHash(generate(parseProject(JSON.stringify(original),theme),context(theme))),before);
      assert.throws(()=>validateConfig({...original,genVersion:3},theme),/generator version/);
    }
  }
});

test('v2 flower and leaf exclusion disks do not overlap across words or rows', () => {
  for (const theme of themeRegistry.list()) {
    for (const aspect of [[390,844],[1280,720]]) {
      for (const seed of [0,12,77]) {
        const c = {...defaultConfig(theme),seed,genVersion:2,liveText:'one wild bloom'};
        const {letters,S} = generate(c,{...context(theme),width:aspect[0],height:aspect[1]});
        const disks = [];
        for (const l of letters) for (const e of [...l.els,...(l.endEls || [])]) {
          if (!e.disk) continue;
          const r = e.t === 'pad' ? e.R*.55 : 0;
          const d = e.L ? e.L*.56 : r;
          const x = l.tx/S + e.x + d*Math.cos(e.a || 0);
          const y = l.ty/S + e.y + d*Math.sin(e.a || 0);
          assert.ok(disks.every(p => Math.hypot(p.x-x,p.y-y) >= e.disk+p.radius-1e-8),theme.id);
          disks.push({x,y,radius:e.disk});
        }
        assert.ok(disks.length > 0,theme.id);
      }
    }
  }
});

test('protected ink meets the 4.5:1 floor and draws above all foliage', () => {
  const pairs = themeRegistry.list().flatMap(theme => theme.palettes.map(p=>[p[5],p[1]]));
  const rand = createRng(123,'colour checks');
  const hex = () => '#' + Math.floor(rand()*0x1000000).toString(16).padStart(6,'0');
  for (let i=0; i<500; i++) pairs.push([hex(),hex()]);
  for (const [ink,ground] of pairs) {
    assert.ok(contrast(ink,outlineColor(ink,ground)) >= MIN_CONTRAST);
  }
  const calls = [];
  const backend = {
    text:ch => calls.push('text '+ch), outline:ch => calls.push('edge '+ch),
    fill:() => calls.push('leaf')
  };
  const b = protectType(backend,{genVersion:2},{text:'#777777',vein:'#777777'});
  b.text('a'); b.fill(); b.text('b'); b.fill(); b.finishType();
  assert.deepEqual(calls,['leaf','leaf','edge a','edge b','text a','text b']);
});

test('wind is continuous in space and time and closes the poster loop', () => {
  const scene = {S:120, seed:42, period:4000};
  const sample = (x,t) => windOffset(scene,x,121,t);
  assert.ok(Math.abs(sample(200,0)-sample(200,4000)) < 1e-10);
  assert.ok(Math.abs(sample(200,100)-sample(201,100)) < .04);
  assert.ok(Math.abs(sample(200,100)-sample(200,101)) < .01);
  assert.notEqual(sample(200,0),sample(200,1000));
  assert.deepEqual([smooth(-1),smooth(0),smooth(.5),smooth(1),smooth(2)],[0,0,.5,1,1]);
});

test('unicode-range charset check flags Kannada, Devanagari and Cyrillic outside Latin subsets', () => {
  const ranges = parseUnicodeRange('U+0000-00FF, U+20AC, U+04??');
  assert.deepEqual(unsupportedChars('rose garden café €10\n', ranges), []);
  assert.deepEqual(unsupportedChars('Привет', ranges), []);
  assert.deepEqual(unsupportedChars('ಕನ್ನಡ', parseUnicodeRange('U+0000-00FF')), ['ಕ', 'ನ', '್', 'ಡ']);
  assert.deepEqual(unsupportedChars('नमस्ते', parseUnicodeRange('U+0000-00FF')), ['न', 'म', 'स', '्', 'त', 'े']);
  assert.equal(unsupportedChars('Привет', parseUnicodeRange('U+0000-00FF')).length, 6);
  assert.equal(primaryFontFamily('"Playfair Display", Georgia, serif'), 'playfair display');
});
