import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeHash, decodeHash, MAX_HASH } from '../../src/share/codec.js';
import { defaultConfig } from '../../src/state/config.js';
import { registerAllSpecies } from '../../src/botanicals/index.js';
import { studioTheme } from '../../src/themes/studio.js';
import { lotusPondTheme } from '../../src/themes/lotus-pond.js';
import { checkOptions } from '../../src/export/output.js';
registerAllSpecies();
const config = { ...defaultConfig(studioTheme,-7), liveText:'春\nroses & 🌿' };

test('share codec supports compressed, plain and read-only links and validates every decoded project', async () => {
  for (const view of [false,true]) {
    const hash = await encodeHash(config,view);
    assert.match(hash,/^#(view&)?c=z[\w-]+$/);
    assert.deepEqual(await decodeHash(hash,studioTheme),{config,view});
    await assert.rejects(decodeHash(hash,lotusPondTheme),/original garden/);
  }
  const raw = '#c=j'+Buffer.from(JSON.stringify(config)).toString('base64url');
  assert.deepEqual((await decodeHash(raw,studioTheme)).config,config);
  for (const data of ['#c=', '#c=xyz', '#c=j%%%%', '#c=zAAAA', '#c=j'+'A'.repeat(MAX_HASH)]) {
    await assert.rejects(decodeHash(data,studioTheme));
  }
  await assert.rejects(decodeHash(await encodeHash({...config,seed:1.5}),studioTheme),/seed/);
  assert.equal(await encodeHash({value:'x'.repeat(65537)}),null);
  const { deflateSync } = await import('node:zlib');
  await assert.rejects(decodeHash('#c=z'+deflateSync(' '.repeat(1000000)).toString('base64url'),studioTheme),/too large/);
});

test('export validates output and frame budgets before allocating a canvas', () => {
  const valid = {format:'mp4', width:1080,height:1080,duration:3.5,fps:30,quality:90};
  checkOptions(valid);
  for (const patch of [{width:0},{height:2e6},{duration:NaN},{fps:22},{quality:-1},{format:'unknown'},
    {width:3840,height:2160,duration:30,fps:60}]) assert.throws(()=>checkOptions({...valid,...patch}));
});
