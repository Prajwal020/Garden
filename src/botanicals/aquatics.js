import { spr, eo } from '../core/math.js';
import { strokeRange } from '../render/path.js';
import { makeBloomTransform } from './stems.js';

export function drawLotus(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc, compact = false) {
  const T = makeBloomTransform(cx, cy, R, rot, tl, compact ? -0.25 : -0.24);
  if (compact) {
    const frPod = eo((a - 180) / 400);
    if (frPod > 0 && R > 4) {
      B.fill([
        T(-0.28 * R * frPod, -0.34 * R, 0.14),
        T(0.28 * R * frPod, -0.34 * R, 0.14),
        T(0.18 * R * frPod, 0.08 * R, 0.14),
        T(-0.18 * R * frPod, 0.08 * R, 0.14)
      ], cc.accent);
    }
    [
      [-0.78, 1.06, 0.34, 0],
      [0.78, 1.06, 0.34, 60],
      [-0.4, 1.18, 0.38, 120],
      [0.4, 1.18, 0.38, 180],
      [0, 1.24, 0.44, 240]
    ].forEach(([ang, len, wid, d]) => {
      const s = spr((a - d) / 900, 7.5, 13);
      if (s <= 0.001) return;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const P = (lx, ly) => T(lx * ca - ly * sa, 0.48 * R + (lx * sa + ly * ca), 0.1);
      const l = len * R * s;
      const w = wid * R * (0.35 + 0.65 * s);
      B.fill([P(0, 0), P(-w * 0.9, -l * 0.34), P(-w * 0.75, -l * 0.74), P(0, -l), P(w * 0.75, -l * 0.74), P(w * 0.9, -l * 0.34)], e.alt ? cc.accent : cc.red);
    });
    return;
  }

  const petalCol = e.alt ? cc.accent : cc.red;
  const lw = Math.max(0.8, R * 0.042);
  const drawPetal = (ang, len, wid, z, s, vein) => {
    if (s <= 0.001) return;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const baseY = 0.48 * R;
    const P = (lx, ly) => T(lx * ca - ly * sa, baseY + (lx * sa + ly * ca), z);
    const l = len * R * s;
    const w = wid * R * (0.35 + 0.65 * s);
    B.fill([P(0, 0), P(-w * 0.9, -l * 0.34), P(-w * 0.75, -l * 0.74), P(0, -l), P(w * 0.75, -l * 0.74), P(w * 0.9, -l * 0.34)], petalCol);
    if (vein && R >= 11 && s > 0.45) {
      strokeRange(B, [P(0, -l * 0.14), P(0, -l * 0.84)], 0, Math.min(1, (s - 0.45) / 0.5), cc.line, lw * 0.72);
    }
  };

  const sCal = spr(a / 820, 7.5, 13);
  if (sCal > 0.01) {
    for (const sd of [-1, 1]) {
      B.fill([T(0, 0.56 * R, 0), T(sd * 0.48 * R * sCal, 0.34 * R, 0), T(sd * 0.16 * R * sCal, 0.44 * R, 0)], cc.blue);
    }
  }
  const frPod = eo((a - 200) / 420);
  if (frPod > 0 && R > 4) {
    B.fill([
      T(-0.28 * R * frPod, -0.34 * R, 0.14),
      T(0.28 * R * frPod, -0.34 * R, 0.14),
      T(0.18 * R * frPod, 0.08 * R, 0.14),
      T(-0.18 * R * frPod, 0.08 * R, 0.14)
    ], e.alt ? cc.red : cc.accent);
  }
  const layers = [
    { ang: -0.78, len: 1.06, wid: 0.34, z: 0.02, d: 0, v: false },
    { ang: 0.78, len: 1.06, wid: 0.34, z: 0.02, d: 60, v: false },
    { ang: -0.4, len: 1.18, wid: 0.38, z: 0.08, d: 120, v: true },
    { ang: 0.4, len: 1.18, wid: 0.38, z: 0.08, d: 180, v: true },
    { ang: 0, len: 1.24, wid: 0.44, z: 0.16, d: 240, v: true }
  ];
  layers.forEach(p => {
    const s = spr((a - p.d) / 920, 7.2, 13);
    const tiltOpen = (1 - Math.min(1, s)) * (p.ang < 0 ? 0.35 : p.ang > 0 ? -0.35 : 0);
    drawPetal(p.ang + tiltOpen, p.len, p.wid, p.z, s, p.v);
  });
}

export function drawLily(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc, compact = false) {
  const T = makeBloomTransform(cx, cy, R, rot, tl, compact ? -0.25 : -0.22);
  if (compact) {
    [[8, e.ph1, 1.0, 0.24, 0], [8, e.ph1 + Math.PI / 8, 0.74, 0.19, 120]].forEach(([cnt, ph, sl, sw, d]) => {
      for (let i = 0; i < cnt; i++) {
        const s = spr((a - d - i * 32) / 900, 7.5, 13);
        if (s <= 0.001) continue;
        const ang = ph + (i / cnt) * Math.PI * 2;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const P = (lx, ly) => T(lx * ca - ly * sa, (lx * sa + ly * ca) * 0.84, 0.06);
        const l = R * sl * s;
        const w = R * sw * Math.min(1, s * 1.1);
        B.fill([P(0.14 * l, 0), P(0.45 * l, -w), P(l, 0), P(0.45 * l, w)], e.alt ? cc.accent : cc.red);
      }
    });
    const fr = eo((a - 180) / 360);
    if (fr > 0 && R > 3) {
      const disc = [];
      const dr = R * 0.25 * fr;
      for (let k = 0; k < 14; k++) {
        const th = k / 14 * Math.PI * 2;
        disc.push(T(Math.cos(th) * dr, Math.sin(th) * dr * 0.84, 0.2));
      }
      B.fill(disc, cc.accent);
    }
    return;
  }

  const np = e.petals || 8;
  const petalCol = e.alt ? cc.accent : cc.red;
  const centerCol = e.alt ? cc.red : cc.accent;
  const lw = Math.max(0.8, R * 0.04);

  const drawRing = (count, phase, scaleLen, scaleWid, delayOff, z) => {
    for (let i = 0; i < count; i++) {
      const s = spr((a - delayOff - i * 34) / 920, 7.5, 13);
      if (s <= 0.001) continue;
      const ang = phase + (i / count) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const len = R * scaleLen * s;
      const wid = R * scaleWid * Math.min(1, s * 1.15);
      const P = (lx, ly) => T(lx * ca - ly * sa, (lx * sa + ly * ca) * 0.84, z);
      B.fill([P(0.14 * len, 0), P(0.45 * len, -wid), P(len, 0), P(0.45 * len, wid)], petalCol);
      if (R >= 14 && s > 0.5) {
        strokeRange(B, [P(0.24 * len, 0), P(0.82 * len, 0)], 0, Math.min(1, (s - 0.5) / 0.45), cc.line, lw * 0.65);
      }
    }
  };
  drawRing(np, e.ph1, 1.02, 0.24, 0, 0.02);
  drawRing(np, e.ph1 + Math.PI / np, 0.76, 0.2, 130, 0.1);

  const fr = eo((a - 180) / 380);
  if (fr > 0 && R > 3) {
    const disc = [];
    const dr = R * 0.26 * fr;
    for (let k = 0; k < 16; k++) {
      const th = k / 16 * Math.PI * 2;
      disc.push(T(Math.cos(th) * dr, Math.sin(th) * dr * 0.84, 0.2));
    }
    B.fill(disc, centerCol);
    if (R >= 11) {
      for (let i = 0; i < 8; i++) {
        const th = e.ph2 + i / 8 * Math.PI * 2;
        B.stroke([
          T(Math.cos(th) * dr * 0.5, Math.sin(th) * dr * 0.42, 0.22),
          T(Math.cos(th) * dr * 1.35, Math.sin(th) * dr * 1.14, 0.22)
        ], cc.line, lw * 0.78);
      }
    }
  }
}

export function drawIris(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc) {
  const T = makeBloomTransform(cx, cy, R, rot, tl, -0.22);
  const stdCol = e.alt ? cc.red : cc.accent;
  const fallCol = e.alt ? cc.accent : cc.red;
  const lw = Math.max(0.8, R * 0.042);

  for (const sd of [-1, 1]) {
    const s = spr((a - (sd > 0 ? 50 : 0)) / 900, 7.5, 13);
    if (s > 0.001) {
      B.fill([
        T(0, 0.06 * R, 0),
        T(sd * 0.36 * R * s, -0.35 * R * s, 0.04),
        T(sd * 0.26 * R * s, -0.88 * R * s, 0.06),
        T(sd * 0.02 * R * s, -0.98 * R * s, 0.08),
        T(-sd * 0.04 * R * s, -0.45 * R * s, 0.04)
      ], stdCol);
    }
  }

  const falls = [
    { ang: -1.15, len: 0.92, wid: 0.32, d: 110, z: 0.08 },
    { ang: 1.15, len: 0.92, wid: 0.32, d: 160, z: 0.08 },
    { ang: 0, len: 1.04, wid: 0.38, d: 220, z: 0.16 }
  ];
  falls.forEach(f => {
    const s = spr((a - f.d) / 920, 7.2, 13);
    if (s <= 0.001) return;
    const ca = Math.cos(f.ang);
    const sa = Math.sin(f.ang);
    const P = (lx, ly) => T(lx * ca - ly * sa, lx * sa + ly * ca, f.z);
    const l = f.len * R * s;
    const w = f.wid * R * s;
    B.fill([P(0, 0), P(-w * 0.95, l * 0.45), P(-w * 0.65, l * 0.9), P(0, l), P(w * 0.65, l * 0.9), P(w * 0.95, l * 0.45)], fallCol);
    if (R >= 10 && s > 0.45) {
      strokeRange(B, [P(0, l * 0.12), P(0, l * 0.64)], 0, Math.min(1, (s - 0.45) / 0.45), cc.line, lw * 0.95);
    }
  });
}

export function drawCattail(B, { x: cx, y: cy, R, rot, e, age: a }, cc) {
  const s = spr(a / 820, 7.5, 13);
  if (s <= 0.001 || R < 3) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const T = (x, y) => [cx + (x * cr - y * sr) * s, cy + (x * sr + y * cr) * s];
  const col = e.alt ? cc.accent : cc.red;
  const lw = Math.max(0.8, R * 0.042);

  B.stroke([T(0, 0.3 * R), T(0, -1.05 * R)], cc.blue, lw);
  const w = 0.24 * R;
  const h0 = 0.18 * R;
  const h1 = -0.64 * R;
  B.fill([T(-w, h0 * 0.5), T(-w, h1 * 0.75), T(0, h1 - 0.12 * R), T(w, h1 * 0.75), T(w, h0 * 0.5), T(0, h0)], col);
  if (R >= 11 && s > 0.5) {
    strokeRange(B, [T(-w * 0.35, h0 * 0.2), T(-w * 0.35, h1 * 0.72)], 0, 1, cc.line, lw * 0.65);
  }
}

export const lotusSpecies = {
  id: 'lotus',
  label: 'Lotus',
  studioDefault: true,
  perchable: true,
  draw(B, ctx, cc, compact) { drawLotus(B, ctx, cc, compact); }
};

export const lilySpecies = {
  id: 'lily',
  label: 'Water Lily',
  studioDefault: true,
  perchable: true,
  draw(B, ctx, cc, compact) { drawLily(B, ctx, cc, compact); }
};

export const irisSpecies = {
  id: 'iris',
  label: 'Iris',
  studioDefault: false,
  perchable: false,
  draw(B, ctx, cc) { drawIris(B, ctx, cc); }
};

export const cattailSpecies = {
  id: 'cattail',
  label: 'Cattail',
  studioDefault: false,
  perchable: false,
  draw(B, ctx, cc) { drawCattail(B, ctx, cc); }
};
