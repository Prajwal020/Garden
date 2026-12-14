import { spr } from '../core/math.js';
import { makeBloomTransform } from './stems.js';

export function drawPadCactus(B, { x: cx, y: cy, R, rot, age: a }, cc) {
  const s = spr(a / 700, 11, 20);
  if (s <= 0.001 || R < 2) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const T = (x, y) => [cx + (x * cr - y * sr) * s, cy + (x * sr + y * cr) * s];
  const pts = [];
  for (let k = 0; k < 18; k++) {
    const th = k / 18 * Math.PI * 2;
    const rx = 0.64 * R * (1 + 0.08 * Math.sin(th));
    const ry = 0.96 * R;
    pts.push(T(Math.cos(th) * rx, Math.sin(th) * ry));
  }
  B.fill(pts, cc.blue);
  if (R >= 9 && s > 0.45) {
    const lw = Math.max(0.8, R * 0.04);
    [[-0.25, -0.35], [0.22, -0.25], [0, 0.15], [-0.22, 0.4]].forEach(([ax, ay]) => {
      const bx = ax * R;
      const by = ay * R;
      B.stroke([T(bx - 0.1 * R, by - 0.08 * R), T(bx + 0.1 * R, by + 0.08 * R)], cc.line, lw * 0.7);
      B.stroke([T(bx + 0.1 * R, by - 0.08 * R), T(bx - 0.1 * R, by + 0.08 * R)], cc.line, lw * 0.7);
    });
  }
}

export function drawAgave(B, { x: cx, y: cy, R, rot, age: a }, cc) {
  const s = spr(a / 750, 11, 20);
  if (s <= 0.001 || R < 2) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const T = (x, y) => [cx + (x * cr - y * sr) * s, cy + (x * sr + y * cr) * s];
  [-0.88, -0.46, 0, 0.46, 0.88].forEach((ang, idx) => {
    const ca = Math.cos(ang - Math.PI / 2);
    const sa = Math.sin(ang - Math.PI / 2);
    const len = R * (idx === 2 ? 1.35 : idx === 1 || idx === 3 ? 1.15 : 0.9);
    const wid = R * 0.2;
    const P = (lx, ly) => T(lx * ca - ly * sa, lx * sa + ly * ca);
    B.fill([P(0, -wid * 0.5), P(len * 0.45, -wid), P(len, 0), P(len * 0.45, wid), P(0, wid * 0.5)], cc.blue);
    if (R >= 10) B.stroke([P(len * 0.15, 0), P(len * 0.82, 0)], cc.vein, Math.max(0.7, R * 0.03));
  });
}

export function drawCactusFlower(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc, compact = false) {
  const T = makeBloomTransform(cx, cy, R, rot, tl, compact ? -0.25 : -0.2);
  if (compact) {
    [-0.9, -0.45, 0, 0.45, 0.9].forEach((ang, idx) => {
      const ps = spr((a - idx * 35) / 700, 10, 18);
      if (ps <= 0.001) return;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const P = (lx, ly) => T(lx * ca - ly * sa, 0.4 * R + (lx * sa + ly * ca), 0.08);
      const l = R * (idx === 2 ? 1.15 : 1.0) * ps;
      const w = R * 0.25 * ps;
      B.fill([P(0, 0), P(-w, -l * 0.55), P(0, -l), P(w, -l * 0.55)], idx % 2 === 0 ? cc.red : cc.accent);
    });
    return;
  }

  const col1 = e.alt ? cc.accent : cc.red;
  const col2 = e.alt ? cc.red : cc.accent;
  const s = spr(a / 700, 10, 19);
  if (s <= 0.001) return;

  [-0.95, -0.5, 0, 0.5, 0.95].forEach((ang, idx) => {
    const ps = spr((a - idx * 35) / 700, 10, 19);
    if (ps <= 0.001) return;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const P = (lx, ly) => T(lx * ca - ly * sa, 0.4 * R + (lx * sa + ly * ca), 0.08);
    const l = R * (idx === 2 ? 1.15 : 1.0) * ps;
    const w = R * 0.25 * ps;
    B.fill([P(0, 0), P(-w, -l * 0.55), P(0, -l), P(w, -l * 0.55)], idx % 2 === 0 ? col1 : col2);
  });

  if (R >= 9 && s > 0.45) {
    const lw = Math.max(0.8, R * 0.042);
    for (let k = -2; k <= 2; k++) {
      B.stroke([T(0, 0.28 * R, 0.15), T(k * 0.18 * R, -0.45 * R, 0.2)], cc.line, lw * 0.8);
    }
  }
}

export const padCactusSpecies = {
  id: 'padCactus',
  label: 'Prickly Pear Pad',
  studioDefault: false,
  perchable: false,
  draw(B, ctx, cc) { drawPadCactus(B, ctx, cc); }
};

export const agaveSpecies = {
  id: 'agave',
  label: 'Agave',
  studioDefault: false,
  perchable: false,
  draw(B, ctx, cc) { drawAgave(B, ctx, cc); }
};

export const cactusFlowerSpecies = {
  id: 'cactusFlower',
  label: 'Cactus Bloom',
  studioDefault: false,
  perchable: true,
  draw(B, ctx, cc, compact) { drawCactusFlower(B, ctx, cc, compact); }
};

export const cactusSpecies = {
  id: 'cactus',
  label: 'Cactus',
  studioDefault: true,
  perchable: true,
  draw(B, ctx, cc, compact) { drawCactusFlower(B, ctx, cc, compact); }
};
