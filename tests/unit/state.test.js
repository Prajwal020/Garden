import test from 'node:test';
import assert from 'node:assert/strict';
import { registerAllSpecies } from '../../src/botanicals/index.js';
import { generate, sceneHash, generationHash } from '../../src/core/generate.js';
import { themeRegistry } from '../../src/core/registry.js';
import { createRng } from '../../src/core/rng.js';
import { defaultConfig, validateConfig, migrateConfig, parseProject, ProjectError } from '../../src/state/config.js';
import { revealPlan, revealLetters } from '../../src/core/reveal.js';
import { History } from '../../src/state/history.js';

registerAllSpecies();
const frozen = {
  'type-garden': ['dcee6ccf', '99335b1f'],
  'sunlit-meadow': ['ac1365f7', '19853772'],
  'lotus-pond': ['811defea', 'c07d369f'],
  'night-bloom': ['9693dcd5', 'f25670a4'],
  'sakura-wind': ['7033d0ae', 'c85863f4'],
  'desert-bloom': ['670750ff', 'e781a9d0'],
  studio: ['b6518c07', '45334cea']
};
for (const id of Object.keys(frozen)) await import('../../src/themes/' + id + '.js');
const studio = themeRegistry.get('studio');
const config = validateConfig({ ...defaultConfig(studio), genVersion: 1 }, studio);
const context = theme => ({ theme, width: 1280, height: 720, measureWidth: ch => ch === ' ' ? 0.35 : 0.6 });

test('named RNG streams keep the v1 sequence and advance independently', () => {
  const type = createRng(7, 'type');
  const ambient = createRng(7, 'ambient');
  const expected = [684218368, 2421571484, 2237588329, 376485617];
  for (const value of expected) {
    assert.notEqual(ambient() * 2 ** 32, value);
    assert.equal(type() * 2 ** 32, value);
  }
  assert.equal(createRng(7, 'type')() * 2 ** 32, expected[0]);
  assert.notEqual(createRng(-7, 'type')(), createRng(7, 'type')());
});

for (const theme of themeRegistry.list()) {
  test(theme.id + ' v1 Type and Poster hashes survive a JSON round trip', () => {
    for (const [index, mode] of ['type', 'poster'].entries()) {
      const c = validateConfig({ ...defaultConfig(theme), genVersion: 1, mode, liveText: 'in bloom', text: 'in bloom' }, theme);
      const hash = value => sceneHash(generate(value, context(theme)));
      assert.equal(hash(c), frozen[theme.id][index]);
      assert.equal(hash(parseProject(JSON.stringify(c), theme)), hash(c));
      assert.notEqual(hash({ ...c, seed: 0 }), hash(c));
    }
  });
}

test('cached appends and deletions match fresh generation including word cuts', () => {
  for (const theme of themeRegistry.list()) {
    let prefix;
    const base = { ...defaultConfig(theme), genVersion: 1 };
    for (const liveText of ['s', 'st', 'stu', 'stud', 'studi', 'studio', 'studio ', 'studio  ',
      'studio  x', 'studio  ', 'studio ', 'studio', 'studi']) {
      const c = { ...base, liveText };
      const fresh = generate(c, context(theme));
      const before = JSON.stringify(prefix);
      const cached = generate(c, { ...context(theme), prefix });
      assert.equal(JSON.stringify(prefix), before);
      assert.equal(sceneHash(cached), sceneHash(fresh));
      prefix = cached.letters;
    }
  }
});

test('quantization tolerates tiny coordinate differences and catches geometry changes', () => {
  assert.equal(sceneHash({ x: 1.000001 }), sceneHash({ x: 1 }));
  assert.notEqual(sceneHash({ x: 1.01 }), sceneHash({ x: 1 }));
  assert.throws(() => sceneHash({ x: NaN }));
  assert.throws(() => generate({ ...config, genVersion: 3 }, context(studio)), /Unsupported/);
});

test('generation keys ignore appearance, inactive text and playback or panel state', () => {
  const hash = generationHash(config);
  assert.equal(generationHash({ ...config, palette: 1, text: 'poster', preset: 'visit', studioOpen: false,
    boil: 0.1, sway: 0.4, particles: 'none', playbackSpeed: 2 }), hash);
  for (const patch of [{ seed: 55 }, { genVersion: 2 }, { liveText: 'a' }, { species: ['rose'] },
    { density: 1.2 }, { fontId: 'syne' }, { mode: 'poster' }]) {
    assert.notEqual(generationHash({ ...config, ...patch }), hash);
  }
});

test('schema 1 migrates without mutation and unknown versions never downgrade', () => {
  const { liveText, genVersion, ...old } = config;
  old.schemaVersion = 1;
  const copy = structuredClone(old);
  const next = migrateConfig(old, studio);
  assert.equal(next.liveText, old.text);
  assert.equal(next.genVersion, 1);
  assert.equal(next.schemaVersion, 4);
  assert.deepEqual(old, copy);
  assert.deepEqual(migrateConfig(next, studio), next);
  assert.throws(() => migrateConfig({ ...old, genVersion: 2 }, studio), /generator version/);
  assert.throws(() => migrateConfig({ ...next, schemaVersion: 99 }, studio), /project version/);
});

test('schema 2 snapshots keep their v1 artwork and validate all new Studio settings', () => {
  const { design, ...saved } = config;
  const restored = migrateConfig({ ...saved, schemaVersion: 2 }, studio);
  assert.deepEqual(restored, config);
  for (const k of Object.keys(design)) {
    assert.throws(() => validateConfig({ ...config, design: { ...design, [k]: null } }, studio), ProjectError);
  }
  for (const [width, height] of [[320, 844], [960, 540]]) {
    const scene = generate({ ...config, liveText: 'grow\nslow', design: { ...design, spacing: 10 } },
      { ...context(studio), width, height });
    assert.equal(scene.letters.at(-1).line, 1);
    assert.ok(scene.letters.every(l => l.tx >= 0 && l.tx <= width && l.ty >= 0 && l.ty <= height));
  }
});

test('schema validation rejects invalid fields, injected keys and wrong editions', () => {
  for (const patch of [{ seed: 1.1 }, { seed: 2 ** 32 }, { seed: null }, { liveText: 'a'.repeat(2049) },
    { palette: -1 }, { density: 0.11 }, { fontId: 'unknown' }, { customColors: { red: 'url(fake)' } },
    { species: [] }, { species: ['rose', 'rose'] }, { species: ['unknown'] }, { mode: 'other' },
    { particles: 'invalid' }, { preset: '__proto__' }, { status: 'busy' }, { edition: 'lotus-pond' }]) {
    assert.throws(() => validateConfig({ ...config, ...patch }, studio), ProjectError);
  }
  assert.throws(() => parseProject(JSON.stringify(config).replace('{', '{"__proto__":{},'), studio), ProjectError);
  assert.throws(() => parseProject(' '.repeat(65537), studio), /64 KB/);
  assert.throws(() => { config.species.push('daisy'); }, TypeError);
});

test('seeded import fuzzing rejects truncated JSON and malformed schema values safely', () => {
  const r = createRng(93, 'fuzz');
  const json = JSON.stringify(config);
  const keys = Object.keys(config);
  for (let i = 0; i < 1000; i++) {
    const key = keys[Math.floor(r() * keys.length)];
    const source = i % 2 ? json.slice(0, Math.floor(r() * json.length))
      : JSON.stringify({ ...config, [key]: { corrupt: r() } });
    assert.throws(() => parseProject(source, studio), ProjectError);
  }
});

test('slider events coalesce per gesture and editing after undo discards redo', () => {
  const history = new History(config);
  const gesture = Symbol();
  for (const density of [1.2, 1.3, 1.5]) history.commit(validateConfig({ ...config, density }, studio), gesture);
  assert.equal(history.past.length, 1);
  history.move();
  assert.equal(history.current, config);
  history.move(true);
  assert.equal(history.current.density, 1.5);
  history.move();
  history.commit(validateConfig({ ...config, seed: 91 }, studio));
  assert.equal(history.move(true), false);
});

test('schema 3 keeps original scenes, rejects unknown creative and seasonal settings', () => {
  for (const theme of themeRegistry.list()) {
    const current = { ...defaultConfig(theme), genVersion: 1 };
    const { creative, season, ...legacy } = current;
    const restored = migrateConfig({ ...legacy, schemaVersion: 3 }, theme);
    assert.deepEqual(restored, current);
    const withSeason = { ...current, season: theme.seasons ? 'constructor' : 'spring' };
    assert.throws(() => validateConfig(withSeason, theme), ProjectError);
  }
  for (const patch of [{kind:'unknown'}, {cardSize:'9x10'}, {frame:'constructor'}, {occasion:'__proto__'},
    {order:'typo'}, {pace:45}, {width:4097}, {width:4096,height:4096}, {guide:'wrong'}]) {
    const creative = { ...config.creative, ...patch };
    assert.throws(() => validateConfig({ ...config, creative }, studio), ProjectError);
  }
});

test('season changes keep the branch geometry and survive both Type and Poster round trips', () => {
  const theme = themeRegistry.get('sakura-wind');
  for (const genVersion of [1,2]) for (const mode of ['type','poster']) {
    const base = { ...defaultConfig(theme), genVersion, liveText: 'sakura wind', mode };
    const branches = scene => scene.letters.flatMap(l => l.els.filter(e => e.t === 'stem'));
    const original = generate(base,context(theme));
    for (const season of Object.keys(theme.seasons)) {
      const cfg = { ...base, season };
      const scene = generate(cfg,context(theme));
      assert.deepEqual(branches(scene), branches(original));
      assert.equal(sceneHash(scene),sceneHash(generate(parseProject(JSON.stringify(cfg),theme),context(theme))));
    }
  }
});

test('reveal times follow the chosen order and leave room for growth in a short clip', () => {
  const letters = Array.from('hi all', ch => ({ch}));
  const options = (order, pace = 100) => ({ ...config, creative: { ...config.creative, order, pace } });
  const times = (...args) => revealPlan(letters,options(...args));
  assert.deepEqual(times('words'),[0,0,0,680,680,680]);
  assert.deepEqual(times('reverse'),[840,630,0,420,210,0]);
  assert.deepEqual(times('center'),[420,210,0,0,210,420]);
  assert.equal(times('forward',200)[5],420);
  const short = { ...options('forward',50), design: { ...config.design, duration:1 } };
  const early = revealLetters({letters},short,0);
  const full = revealLetters({letters},short,760);
  assert.equal(early.speed,full.speed);
  assert.equal(full.letters.length,letters.length);
  assert.deepEqual(early.letters.filter(l => l.ch !== ' ').map(l => l.ch),['h']);
});

test('artwork reflows at word boundaries while retaining hard breaks and source text', () => {
  const liveText = 'let the light in\nagain';
  const layout = (width,height) => {
    const creative = { ...config.creative, kind:'art', width, height };
    const project = validateConfig({ ...config, creative, liveText },studio);
    const { letters } = generate(project,{ ...context(studio), width, height });
    assert.equal(project.liveText,liveText);
    assert.equal(letters.map(l => l.ch).join(''),liveText.replace('\n',' '));
    for (let i=1; i<letters.length; i++) {
      if (letters[i].line !== letters[i-1].line) assert.equal(letters[i-1].ch,' ');
      if (liveText[i-1] === '\n') assert.equal(letters[i].line,letters[i-1].line+1);
    }
    return letters.map(l => l.line);
  };
  const narrow = layout(540,960);
  assert.deepEqual(layout(1080,1920),narrow);
  assert.ok(narrow.at(-1) > layout(1920,1080).at(-1));
});
