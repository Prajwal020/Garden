import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Quality } from '../../src/core/quality.js';
import { ParticleSystem } from '../../src/environment/particles.js';
import { offlineFiles } from '../../scripts/offline.mjs';

test('Auto adapts with hysteresis and does not override manual tiers', () => {
  const q = new Quality();
  const run = (n,dt) => { for (let i=0; i<n; i++) q.sample(dt); return q.active; };
  assert.equal(run(29,26),'high');
  assert.equal(run(1,26),'balanced');
  assert.equal(run(30,22),'low');
  assert.equal(run(119,10),'low');
  assert.equal(run(1,10),'balanced');
  assert.equal(run(120,10),'high');
  q.set('ultra');
  assert.equal(run(120,55),'ultra');
  assert.equal(q.settings.dpr,3);
  assert.throws(() => q.set('invalid'));
});

test('particle budgets shrink in place and reuse expired particles', () => {
  const p = new ParticleSystem('spores');
  const burst = n => p.emit({x:20,y:15,count:n,S:60,now:0,rand:()=>.5});
  burst(100);
  assert.equal(p.items.length,90);
  const all = new Set(p.items);
  const items = p.items;
  p.setScale(.7);
  assert.equal(p.items.length,63);
  p.updateAndDraw({},5000,16,{},{});
  assert.equal(p.items.length,0);
  burst(80);
  assert.equal(p.items,items);
  assert.equal(p.items.length,63);
  assert.ok(p.items.every(item => all.has(item)));
});

test('offline manifest covers all application assets', () => {
  assert.deepEqual(JSON.parse(readFileSync('offline.json','utf8')),offlineFiles());
});
