// Frozen v1 geometry. Keep the stream order and theme parameters compatible with saved projects.
import { createRng, mulberry32 } from './rng.js';
import { bez, at, vine, branch, cactusArm, curl, weave, layerAt } from './math.js';
import { layoutCore } from '../typography/layout.js';

function createWordParams(ws, theme, density = 1) {
  const r = mulberry32(ws * 7 + 13);
  const g = theme.growth;
  if (g.style === 'desert') {
    return {
      style: r() < 0.5 ? 'saguaro' : 'prickly',
      dens: density,
      lean: (r() - 0.5) * 0.4,
      big: 0.9 + r() * 0.38,
      w: 0.5
    };
  }
  const [bp0, bp1] = g.bloomProb || [0.36, 0.28];
  const [lf0, lf1] = g.leafyRange || [0.6, 0.8];
  const [ln0, ln1] = g.leanRange || [-0.5, 0.6];
  const [bg0, bg1] = g.bigRange || [0.85, 0.45];
  const [cv0, cv1] = g.curvyRange || [0.8, 0.55];
  const [br0, br1] = g.bridgeProb || [0.45, 0.35];
  const p = {
    ...(g.wordMix ? { mix: g.wordMix(r()) } : {}),
    bloomP: bp0 + r() * bp1,
    leafy: (lf0 + r() * lf1) * density,
    dens: density,
    lean: (r() + ln0) * ln1,
    big: bg0 + r() * bg1,
    w: 0.5
  };
  if (g.curvyRange !== null) p.curvy = cv0 + r() * cv1;
  p.bridgeP = Math.min(0.95, (br0 + r() * br1) * density);
  return p;
}

function growSaguaro(r, E, nid, p, o) {
  const P = cactusArm(o.base, o.dir, o.len, o.bendDir || (r() < 0.5 ? -0.45 : 0.45), 24);
  const segs = weave(r, o.layer0 != null ? o.layer0 : (r() < 0.5 ? 0 : 1), {
    maxCuts: 2,
    minCut: 0.2,
    spanCut: 0.6,
    gapProb: 0
  });
  const dur = Math.max(280, o.len * 480);
  const spines = [];
  const ns = 2 + Math.floor(r() * 4);
  for (let i = 0; i < ns; i++) spines.push({ u: 0.2 + r() * 0.65, s: r() < 0.5 ? -1 : 1 });
  E.push({ t: 'stem', id: nid(), pts: P, segs, d0: o.d0, dur, w: o.depth ? 0.72 : 1, spines });
  const [tp, ta] = at(P, 1);
  const td = o.d0 + dur * 0.85;
  const tl = layerAt(segs, 1);
  if (o.bloom || r() < 0.35) {
    const R = (0.12 + r() * 0.1) * p.big;
    E.push({
      t: 'cactusFlower',
      id: nid(),
      x: tp[0],
      y: tp[1],
      R,
      rot: ta + Math.PI * 0.5,
      ph1: r() * 6.28,
      ph2: r() * 6.28,
      alt: r() < 0.4,
      layer: r() < 0.65 ? 1 : tl,
      d0: td
    });
  }
  if (!o.depth && r() < 0.5) {
    const u = 0.35 + r() * 0.3;
    const [q, a] = at(P, u);
    growSaguaro(r, E, nid, p, {
      base: q,
      dir: a,
      bendDir: (r() < 0.5 ? -1 : 1) * 0.85,
      len: o.len * (0.45 + r() * 0.2),
      d0: o.d0 + dur * u,
      depth: 1,
      layer0: layerAt(segs, u),
      bloom: r() < 0.5
    });
  }
}

function growPads(r, E, nid, p, base, dir, count, d0, layer) {
  let cx = base[0];
  let cy = base[1];
  let ang = dir;
  let R = (0.13 + r() * 0.08) * p.big;
  for (let i = 0; i < count; i++) {
    const nx = cx + Math.cos(ang) * R * 1.15;
    const ny = cy + Math.sin(ang) * R * 1.15;
    E.push({
      t: 'padCactus',
      id: nid(),
      x: nx,
      y: ny,
      R,
      rot: ang + Math.PI * 0.5,
      ph1: r() * 6.28,
      layer,
      d0: d0 + i * 160
    });
    if (i === count - 1 && r() < 0.45) {
      E.push({
        t: 'cactusFlower',
        id: nid(),
        x: nx + Math.cos(ang) * R * 0.9,
        y: ny + Math.sin(ang) * R * 0.9,
        R: R * 0.95,
        rot: ang + Math.PI * 0.5,
        ph1: r() * 6.28,
        ph2: r() * 6.28,
        alt: r() < 0.4,
        layer: 1,
        d0: d0 + i * 160 + 140
      });
    }
    cx = nx + Math.cos(ang) * R * 0.85;
    cy = ny + Math.sin(ang) * R * 0.85;
    ang += (r() - 0.5) * 0.85;
    R *= 0.84;
  }
}

function growBranchOrVine(r, E, nid, p, o, theme, speciesList) {
  const g = theme.growth;
  const tip =
    o.tip ||
    (r() < p.bloomP
      ? g.defaultBloomTip || 'bloom'
      : g.style === 'branch'
        ? r() < (g.budCutoff ?? 0.72)
          ? 'bud'
          : 'leaf'
        : r() < (g.fanCutoff ?? 0.45)
          ? 'fan'
          : r() < (g.leafCutoff ?? 0.62)
            ? 'leaf'
            : 'curl');

  let P;
  if (o.pts) {
    P = o.pts;
  } else if (g.style === 'branch') {
    P = branch(o.base, o.dir, o.len, (r() - 0.5) * 1.15, 28);
  } else {
    const [va0, va1] = g.vineAmp || [0.34, 0.42];
    const [vw0, vw1] = g.vineWaves || [1, 1.5];
    const vb = g.vineBend ?? 1.15;
    P = vine(o.base, o.dir, o.len, (va0 + r() * va1) * p.curvy, vw0 + r() * vw1, r() * 6.28, (r() - 0.5) * vb, 40);
  }
  if (tip === 'curl') P = curl(P, r() < 0.5 ? -1 : 1, 0.05 + r() * 0.05);

  const segs = weave(r, o.layer0 != null ? o.layer0 : (r() < 0.5 ? 0 : 1), g.weave);
  const dur = Math.max(g.minDur ?? 320, (o.len || 0.8) * (g.durMul ?? 620));
  const stem = { t: 'stem', id: nid(), pts: P, segs, d0: o.d0, dur, w: o.depth ? (g.depthW ?? 0.82) : (g.baseW ?? 1) };

  if (g.thorns) {
    const thorns = [];
    let nt = 0;
    if (g.thorns.chance != null) nt = r() < g.thorns.chance ? Math.floor(r() * g.thorns.maxCount) : 0;
    else nt = Math.floor(r() * g.thorns.maxCount);
    const [tu0, tu1] = g.thorns.uRange || [0.15, 0.65];
    for (let i = 0; i < nt; i++) thorns.push({ u: tu0 + r() * tu1, s: r() < 0.5 ? -1 : 1 });
    stem.thorns = thorns;
  }
  E.push(stem);

  if (g.branchBuds) {
    const nb = Math.floor(r() * 2.2 * p.dens);
    for (let i = 0; i < nb; i++) {
      const u = 0.35 + r() * 0.52;
      const [q, a] = at(P, u);
      const sd = r() < 0.5 ? -1 : 1;
      if (r() < 0.65) {
        E.push({
          t: 'sakura',
          id: nid(),
          x: q[0] + Math.cos(a + sd * 1.2) * 0.08,
          y: q[1] + Math.sin(a + sd * 1.2) * 0.08,
          R: (0.09 + r() * 0.08) * p.big,
          rot: (r() - 0.5) * 1.1,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          alt: r() < 0.38,
          layer: layerAt(segs, u),
          d0: o.d0 + dur * u
        });
      } else {
        E.push({
          t: 'bud',
          id: nid(),
          x: q[0],
          y: q[1],
          R: 0.075 + r() * 0.04,
          rot: a + sd * 0.6 + Math.PI * 0.5,
          ph1: r() * 6.28,
          alt: r() < 0.4,
          layer: layerAt(segs, u),
          d0: o.d0 + dur * u
        });
      }
    }
  }

  const [nlMul, lu0, lu1, la0, la1, ll0, ll1, lbMul] = g.leafCfg || [2.8, 0.25, 0.6, 0.55, 0.5, 0.14, 0.2, 1.2];
  const nl = Math.floor(r() * nlMul * p.leafy);
  let sd = r() < 0.5 ? -1 : 1;
  for (let i = 0; i < nl; i++) {
    const u = lu0 + r() * lu1;
    const [q, a] = at(P, u);
    sd = -sd;
    if (g.padProb && r() < g.padProb && u < 0.72) {
      E.push({
        t: 'pad',
        id: nid(),
        x: q[0],
        y: q[1],
        a: a + sd * (0.7 + r() * 0.5),
        R: (0.1 + r() * 0.11) * (o.depth ? 0.8 : 1),
        rot: (r() - 0.5) * 0.7,
        layer: layerAt(segs, u),
        d0: o.d0 + dur * u
      });
    } else {
      E.push({
        t: 'leaf',
        id: nid(),
        x: q[0],
        y: q[1],
        a: a + sd * (la0 + r() * la1),
        L: (ll0 + r() * ll1) * (o.depth ? 0.8 : 1),
        bend: (r() - 0.5) * lbMul,
        layer: layerAt(segs, u),
        d0: o.d0 + dur * u
      });
    }
  }

  const [tp, ta] = at(P, 1);
  const td = o.d0 + dur * (g.tipDelayFrac ?? 0.8);
  const tl = layerAt(segs, 1);
  const bloomSet = g.bloomKinds || ['bloom'];

  if (bloomSet.includes(tip)) {
    const kind = tip === 'bloom' ? g.pickSpecies(r, p, speciesList) : tip;
    const spec = g.makeBloom(r, p, o, kind, tp, ta, td, tl, nid, P);
    if (spec.extra) {
      E.push(spec.primary, spec.extra);
    } else {
      E.push(spec.primary);
    }
  } else if (tip === 'bud') {
    E.push({
      t: 'bud',
      id: nid(),
      x: tp[0],
      y: tp[1],
      R: 0.09 + r() * 0.05,
      rot: ta + Math.PI * 0.5,
      ph1: r() * 6.28,
      alt: r() < 0.4,
      layer: tl,
      d0: td
    });
  } else if (tip === 'fan') {
    const [sp0, sp1, lf0, lf1, bm] = g.fanCfg || [0.6, 0.3, 0.2, 0.2, 0.8];
    const spread = sp0 + r() * sp1;
    for (let j = 0; j < 2; j++) {
      E.push({
        t: 'leaf',
        id: nid(),
        x: tp[0],
        y: tp[1],
        a: ta + (j - 0.5) * spread,
        L: lf0 + r() * lf1,
        bend: (j - 0.5) * bm,
        layer: tl,
        d0: td + j * 60
      });
    }
  } else if (tip === 'leaf') {
    if (g.tipPadProb && r() < g.tipPadProb) {
      E.push({
        t: 'pad',
        id: nid(),
        x: tp[0],
        y: tp[1],
        a: ta + Math.PI,
        R: 0.12 + r() * 0.1,
        rot: (r() - 0.5) * 0.6,
        layer: tl,
        d0: td
      });
    } else {
      const [l0, l1] = g.tipLeafL || [0.16, 0.16];
      E.push({
        t: 'leaf',
        id: nid(),
        x: tp[0],
        y: tp[1],
        a: ta + (r() - 0.5) * 0.3,
        L: l0 + r() * l1,
        bend: r() - 0.5,
        layer: tl,
        d0: td
      });
    }
  }

  const brProb = g.branchProb ?? 0.3;
  if (!o.depth && r() < brProb) {
    const [bu0, bu1, ba0, ba1, bl0, bl1] = g.branchCfg || [0.35, 0.35, 0.7, 0.4, 0.35, 0.2];
    const u = bu0 + r() * bu1;
    const [q, a] = at(P, u);
    growBranchOrVine(
      r,
      E,
      nid,
      p,
      {
        base: q,
        dir: a + (r() < 0.5 ? -1 : 1) * (ba0 + r() * ba1),
        len: (o.len || 0.8) * (bl0 + r() * bl1),
        d0: o.d0 + dur * u,
        depth: 1,
        layer0: layerAt(segs, u)
      },
      theme,
      speciesList
    );
  }
  return P;
}

/**
 * Pure deterministic letter botanical structure generator (no clock, no Math.random).
 */
function generateLetter({ ch, id, ws, wi, prev, measureWidth, theme, rand, opts = {} }) {
  const letter = { ch, id, ws, wi };
  const r = mulberry32((ws ^ Math.imul(wi + 1, 2654435761)) + Math.floor(rand() * 1e6));
  const density = opts.density ?? 1;
  const p = createWordParams(ws, theme, density);
  const E = [];
  let k0 = 0;
  const nid = () => id * 100 + (k0++);
  const w = measureWidth(ch);
  const g = theme.growth;
  p.w = w;

  if (g.style === 'desert') {
    const inX = () => (r() - 0.5) * w * 0.65;
    if (r() < 0.55) {
      growSaguaro(r, E, nid, p, {
        base: [inX(), -r() * 0.2],
        dir: -Math.PI / 2 + p.lean * 0.3,
        bendDir: (r() - 0.5) * 0.7,
        len: 0.55 + r() * 0.42,
        d0: 40,
        bloom: wi === 0
      });
    } else {
      growPads(r, E, nid, p, [inX(), -0.05 - r() * 0.18], -Math.PI / 2 + (r() - 0.5) * 0.5, 2 + Math.floor(r() * 2), 40, r() < 0.5 ? 0 : 1);
    }
    if (r() < 0.45 * p.dens) {
      E.push({
        t: 'agave',
        id: nid(),
        x: inX(),
        y: -0.02 - r() * 0.12,
        R: (0.16 + r() * 0.12) * p.big,
        rot: (r() - 0.5) * 0.3,
        ph1: r() * 6.28,
        layer: r() < 0.35 ? 1 : 0,
        d0: 130
      });
    }
    if (wi === 0) {
      growPads(r, E, nid, p, [-w * 0.32, -0.08], -Math.PI * 0.72, 2, 100, 1);
    }
    letter.els = E;
    letter.endEls = null;
    const T = [];
    const tr = mulberry32(id * 977 + Math.floor(rand() * 1e6));
    growSaguaro(tr, T, () => id * 100 + 90 + T.length, p, {
      base: [w * 0.26, -0.1],
      dir: -Math.PI / 2 + 0.65,
      bendDir: 0.4,
      len: 0.36 + tr() * 0.18,
      d0: 0,
      depth: 1,
      bloom: false
    });
    letter.tend = T.filter(e => e.t === 'stem').slice(0, 1);
    return letter;
  }

  const inX = () => (r() - 0.5) * w * 0.7;
  const speciesList = opts.species || [];
  const nUp = 1 + (r() < 0.45 * p.dens ? 1 : 0);
  const up = g.upCfg || [0.3, 0.7, 0.6, 0.5, 130];
  for (let i = 0; i < nUp; i++) {
    growBranchOrVine(
      r,
      E,
      nid,
      p,
      {
        base: [inX(), -r() * up[0]],
        dir: -Math.PI / 2 + p.lean * 0.5 + (r() - 0.5) * up[1],
        len: up[2] + r() * up[3],
        d0: 40 + i * up[4],
        tip: wi === 0 && i === 0 ? g.firstLetterTip : null
      },
      theme,
      speciesList
    );
  }

  const dn = g.downCfg || [0.4, -0.1, 0.35, 0.8, 0.35, 0.35, 160, null];
  if (r() < dn[0] * p.dens) {
    growBranchOrVine(
      r,
      E,
      nid,
      p,
      {
        base: [inX(), dn[1] - r() * dn[2]],
        dir: Math.PI / 2 + (r() - 0.5) * dn[3],
        len: dn[4] + r() * dn[5],
        d0: dn[6],
        tip: dn[7] ? dn[7](r) : null
      },
      theme,
      speciesList
    );
  }

  if (prev && r() < p.bridgeP) {
    const px = -(measureWidth(prev.ch) + w) / 2;
    const a = [inX(), -0.05 - r() * 0.55];
    const b = [px + (r() - 0.5) * 0.25, -0.05 - r() * 0.55];
    const [bMin, bSpan] = g.bridgeBulge || [0.4, 0.4];
    const bulge = (r() < 0.55 ? -1 : 1) * (bMin + r() * bSpan);
    const dx = b[0] - a[0];
    let P = bez(a, [a[0] + dx * 0.15, a[1] + bulge], [b[0] - dx * 0.15, b[1] + bulge * 0.9], b, g.bridgePts ?? 40);
    if (r() < 0.45) P = P.slice(0, Math.floor(P.length * (0.7 + r() * 0.2)));
    const bridgeTip = g.bridgeTip(r);
    growBranchOrVine(
      r,
      E,
      nid,
      p,
      { pts: P, len: Math.abs(dx) + Math.abs(bulge), d0: g.bridgeD0 ?? 90, tip: bridgeTip },
      theme,
      speciesList
    );
  }

  if (wi === 0) {
    const lt = g.leftCfg || [0.4, 1.2, 0.45, 0.3, 120, () => 'curl'];
    growBranchOrVine(
      r,
      E,
      nid,
      p,
      {
        base: [-w * 0.3, -0.15 - r() * lt[0]],
        dir: Math.PI + (r() - 0.5) * lt[1],
        len: lt[2] + r() * lt[3],
        d0: lt[4],
        tip: lt[5](r)
      },
      theme,
      speciesList
    );
  }

  letter.els = E;
  letter.endEls = null;

  const T = [];
  const tr = mulberry32(id * 977 + Math.floor(rand() * 1e6));
  const td = g.tendCfg || [0.45, 1.4, 0.45, 0.25, 'curl'];
  growBranchOrVine(
    tr,
    T,
    () => id * 100 + 90 + T.length,
    p,
    {
      base: [w * 0.25, -0.1 - tr() * td[0]],
      dir: (tr() - 0.5) * td[1],
      len: td[2] + tr() * td[3],
      d0: 0,
      tip: td[4],
      depth: 1
    },
    theme,
    speciesList
  );
  letter.tend = T.filter(e => e.t === 'stem').slice(0, 1);
  return letter;
}

/**
 * Pure word-ending bloom burst generator executed when Space cuts a stem.
 */
function generateWordEnding({ letter, rel, measureWidth, theme, rand, opts = {} }) {
  const r = mulberry32(letter.ws + letter.wi * 31 + Math.floor(rand() * 1e6));
  const density = opts.density ?? 1;
  const p = createWordParams(letter.ws, theme, density);
  const E = [];
  let k0 = 50;
  const nid = () => letter.id * 100 + (k0++);
  const w = measureWidth(letter.ch);
  const g = theme.growth;
  p.w = w;

  if (g.style === 'desert') {
    const n = 2 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) {
      const dir = -Math.PI / 2 + (i - (n - 1) / 2) * 0.75 + (r() - 0.5) * 0.25;
      growSaguaro(r, E, nid, p, {
        base: [(r() - 0.3) * w * 0.5, -0.45 - r() * 0.3],
        dir,
        bendDir: (r() - 0.5) * 0.5,
        len: 0.26 + r() * 0.25,
        d0: rel + 30 + i * 70,
        depth: 1,
        bloom: true
      });
    }
    return E;
  }

  const speciesList = opts.species || [];
  const n = 1 + Math.floor(r() * 2.5);
  const ec = g.endCfg || [0.6, 0.9, 0.5, 0.4, 0.45, 90];
  for (let i = 0; i < n; i++) {
    const dir = -Math.PI / 2 + ec[0] + (i - (n - 1) / 2) * ec[1] + (r() - 0.5) * 0.4;
    growBranchOrVine(
      r,
      E,
      nid,
      p,
      {
        base: [(r() - 0.2) * w * 0.6, -r() * ec[2]],
        dir,
        len: ec[3] + r() * ec[4],
        d0: rel + 40 + i * ec[5],
        depth: 1,
        tip: g.endTip(r, i)
      },
      theme,
      speciesList
    );
  }
  return E;
}

/**
 * Pure poster/static scene generator: maps `(config, seed)` to a complete fitted 1080x1080 Scene.
 */
function generatePosterScene(config, seed, { measureWidth, theme, opts = {} }) {
  const text = (config.text || '').slice(0, 40) || ' ';
  const presetId = config.preset || 'breathe';
  const preset = theme.presets.find(p => p.id === presetId) || theme.presets[0];
  const rand = mulberry32(seed * 7919 + 1);

  const letters = [];
  let prev = null;
  let uid = 1;
  for (const ch of text) {
    if (ch === ' ') {
      const sp = { ch: ' ', id: 9000 + uid++, els: [] };
      letters.push(sp);
      prev = sp;
      continue;
    }
    const same = prev && prev.ch !== ' ';
    const ws = same ? prev.ws : Math.floor(rand() * 1e9);
    const wi = same ? prev.wi + 1 : 0;
    const l = generateLetter({
      ch,
      id: 9000 + uid++,
      ws,
      wi,
      prev: same ? prev : null,
      measureWidth,
      theme,
      rand,
      opts
    });
    letters.push(l);
    prev = l;
  }

  const n = letters.length;
  const step = preset.id === 'grow' ? Math.min(110, 3000 / n) : preset.id === 'typed' ? Math.min(85, 3600 / n) : 0;
  const off = preset.id === 'grow' ? 200 : preset.id === 'typed' ? 300 : 0;
  letters.forEach((l, i) => {
    l.b = off + i * step;
  });
  if (preset.id === 'scatter') {
    const r = mulberry32(seed * 31 + 5);
    letters.forEach(l => {
      l.b = 150 + r() * 2400;
    });
  }
  const wd = Math.min(60, 900 / n);
  letters.forEach((l, i) => {
    l.d = preset.id === 'scatter' ? 4700 + i * 8 : 4200 + (n - 1 - i) * wd;
    const nx = letters[i + 1];
    l.cutRel = null;
    if (preset.id !== 'scatter' && l.ch !== ' ' && nx && nx.ch === ' ') {
      l.cutRel = Math.max(30, nx.b - l.b);
      l.endEls = generateWordEnding({
        letter: l,
        rel: l.cutRel,
        measureWidth,
        theme,
        rand,
        opts
      });
    }
  });

  const Z = 1080;
  const res = layoutCore(letters, Z, Z, false, measureWidth);
  let S = res.S;
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1e9;
  let y1 = -1e9;
  const boundsPad = theme.growth.posterBounds || {};
  const addP = (l, x, y, r) => {
    const X = l.tx + x * S;
    const Y = l.ty + y * S;
    const R = (r || 0) * S;
    x0 = Math.min(x0, X - R);
    x1 = Math.max(x1, X + R);
    y0 = Math.min(y0, Y - R);
    y1 = Math.max(y1, Y + R);
  };
  for (const l of letters) {
    if (l.ch === ' ') continue;
    addP(l, -l.tw / S / 2, -0.75);
    addP(l, l.tw / S / 2, boundsPad.bottomOffset ?? 0.1);
    const all = [...l.els, ...(l.endEls || [])];
    for (const e of all) {
      if (e.t === 'stem') e.pts.forEach(q => addP(l, q[0], q[1], boundsPad.stemR ?? 0.02));
      else if (e.t === 'leaf') addP(l, e.x, e.y, e.L);
      else if (e.t === 'pad') addP(l, e.x, e.y, e.R * (boundsPad.padRMul ?? 1.55));
      else addP(l, e.x, e.y, e.R * (boundsPad.bloomRMul ?? 1.15));
    }
  }
  let tx0 = 1e9;
  let tx1 = -1e9;
  let ty0 = 1e9;
  let ty1 = -1e9;
  for (const l of letters) {
    if (l.ch !== ' ') {
      tx0 = Math.min(tx0, l.tx - l.tw / 2);
      tx1 = Math.max(tx1, l.tx + l.tw / 2);
      ty0 = Math.min(ty0, l.ty - 0.72 * S);
      ty1 = Math.max(ty1, l.ty);
    }
  }
  const half = Z * 0.44;
  const bcx = (tx0 + tx1) / 2;
  const bcy = (ty0 + ty1) / 2;
  const k = Math.min(1.25, half / Math.max(1, bcx - x0, x1 - bcx), half / Math.max(1, bcy - y0, y1 - bcy));
  letters.forEach(l => {
    l.tx = Z / 2 + (l.tx - bcx) * k;
    l.ty = Z / 2 + (l.ty - bcy) * k;
    l.tw *= k;
    l.x = l.tx;
    l.y = l.ty;
  });

  return {
    letters,
    S: S * k,
    T: preset.T,
    preset: preset.id,
    width: Z,
    height: Z,
    seed
  };
}

function generateType(config, { measureWidth, theme, opts, width, height, prefix }) {
  const rand = createRng(config.seed, 'type');
  let id = 1;
  // Studio originally grew the starter word before the user cleared it.
  // Reserve those draws for custom text, even after reload or undo.
  if (theme.demoText && !config.liveText.startsWith(theme.demoText)) {
    rand();
    for (const _ of theme.demoText) {
      rand();
      rand();
      id++;
    }
  }
  const letters = [];
  // On a single append/backspace the prefix is unchanged. Replay the outer
  // stream only, sharing the immutable plants but never the layout objects.
  if (prefix?.[0]?.id !== id) prefix = null;
  for (const ch of config.liveText) {
    const cached = prefix?.[letters.length];
    const last = letters.at(-1);
    const prev = last && last.ch !== ' ' ? last : null;
    if (ch === ' ') {
      if (prev) {
        if (prev.endEls) rand();
        else prev.endEls = generateWordEnding({ letter: prev, rel: 0, measureWidth, theme, rand, opts });
      }
      letters.push({ ch, id: id++, els: [] });
      continue;
    }
    const ws = prev ? prev.ws : Math.floor(rand() * 1e9);
    if (cached) {
      rand(); // plant
      rand(); // tendril
      letters.push({ ...cached });
      id++;
    } else {
      letters.push(generateLetter({
        ch, id: id++, prev, measureWidth, theme, rand, opts, ws,
        wi: prev ? prev.wi + 1 : 0
      }));
    }
  }
  // Removing a trailing space also removes the previous word's bouquet.
  const last = letters.at(-1);
  if (last?.endEls) last.endEls = null;
  const { S } = layoutCore(letters, width, height, false, measureWidth);
  return { letters, S, width, height, seed: config.seed };
}

export function generateV1(config, context) {
  const params = { ...context, opts: { density: config.density, species: config.species } };
  return config.mode === 'poster'
    ? generatePosterScene(config, config.seed, params)
    : generateType(config, params);
}
