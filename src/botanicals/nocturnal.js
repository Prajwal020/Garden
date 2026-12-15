import { spr, eo } from '../core/math.js';
import { strokeRange } from '../render/path.js';
import { makeBloomTransform } from './stems.js';
import { drawDaisy } from './wildflowers.js';

export function drawAster(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc, compact = false) {
  if (compact) {
    drawDaisy(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc, true, true);
    return;
  }
  const T = makeBloomTransform(cx, cy, R, rot, tl, -0.25);
  const np = e.petals || 14;
  const col = e.alt ? cc.accent : cc.red;
  const lw = Math.max(0.8, R * 0.038);

  const gs = spr(a / 750, 8, 16);
  if (gs > 0.05 && R > 5) {
    const halo = [];
    for (let k = 0; k < 18; k++) {
      const th = k / 18 * Math.PI * 2;
      halo.push(T(Math.cos(th) * R * 1.12 * Math.min(1.1, gs), Math.sin(th) * R * 1.12 * Math.min(1.1, gs), 0));
    }
    if (B.effects !== 0) B.fill(halo, cc.halo);
  }

  for (let i = 0; i < np; i++) {
    const s = spr((a - i * 22) / 760, 9, 17);
    if (s <= 0.001) continue;
    const ang = e.ph1 + (i / np) * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const len = R * (0.9 + 0.14 * Math.sin(i * 2.1 + e.ph2)) * s;
    const wid = R * 0.13 * Math.min(1, s * 1.1);
    const P = (lx, ly) => T(lx * ca - ly * sa, lx * sa + ly * ca, 0.05);
    B.fill([P(0.15 * len, 0), P(0.55 * len, -wid), P(len, 0), P(0.55 * len, wid)], col);
  }

  const fr = eo((a - 140) / 340);
  if (fr > 0 && R > 2.5) {
    const disc = [];
    const dr = R * 0.25 * fr;
    for (let k = 0; k < 14; k++) {
      const th = k / 14 * Math.PI * 2;
      disc.push(T(Math.cos(th) * dr, Math.sin(th) * dr, 0.2));
    }
    B.fill(disc, cc.line);
    if (R >= 11) {
      for (let i = 0; i < 6; i++) {
        const th = e.ph2 + i / 6 * Math.PI * 2;
        B.stroke([T(0, 0, 0.24), T(Math.cos(th) * dr * 1.4, Math.sin(th) * dr * 1.4, 0.24)], e.alt ? cc.red : cc.accent, lw * 0.9);
      }
    }
  }
}

export function drawMoonflower(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc) {
  const s = spr(a / 780, 9, 17);
  if (s <= 0.001 || R < 2) return;
  const T = makeBloomTransform(cx, cy, R, rot, tl, -0.25);
  const col = e.alt ? cc.accent : cc.red;
  const lw = Math.max(0.8, R * 0.042);

  const halo = [];
  for (let k = 0; k < 18; k++) {
    const th = k / 18 * Math.PI * 2;
    halo.push(T(Math.cos(th) * R * 1.15 * Math.min(1.1, s), Math.sin(th) * R * 1.15 * Math.min(1.1, s), 0));
  }
  if (B.effects !== 0) B.fill(halo, cc.halo);

  const pts = [];
  for (let k = 0; k < 30; k++) {
    const th = e.ph1 + (k / 30) * Math.PI * 2;
    const star = 0.72 + 0.34 * Math.pow(0.5 + 0.5 * Math.cos(5 * th), 0.75);
    pts.push(T(Math.cos(th) * R * star * s, Math.sin(th) * R * star * s, 0.08));
  }
  B.fill(pts, col);

  const fr = eo((a - 110) / 380);
  if (fr > 0 && R >= 6) {
    for (let i = 0; i < 5; i++) {
      const th = e.ph1 + (i / 5) * Math.PI * 2;
      strokeRange(B, [T(0, 0, 0.2), T(Math.cos(th) * R * 0.96 * s, Math.sin(th) * R * 0.96 * s, 0.14)], 0, fr, cc.line, lw);
    }
  }
}

export function drawLantern(B, { x: cx, y: cy, R, rot, e, age: a }, cc) {
  const s = spr(a / 750, 8.5, 16);
  if (s <= 0.001 || R < 2) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const T = (x, y) => [cx + (x * cr - y * sr) * s, cy + (x * sr + y * cr) * s];
  const col = e.alt ? cc.red : cc.accent;
  B.fill([T(0, -0.45 * R), T(0.42 * R, 0.08 * R), T(0.24 * R, 0.56 * R), T(-0.24 * R, 0.56 * R), T(-0.42 * R, 0.08 * R)], col);
  if (R >= 8) {
    const orb = [];
    for (let k = 0; k < 12; k++) {
      const th = k / 12 * Math.PI * 2;
      orb.push(T(Math.cos(th) * 0.14 * R, 0.25 * R + Math.sin(th) * 0.14 * R));
    }
    B.fill(orb, cc.line);
  }
}

export const asterSpecies = {
  id: 'aster',
  label: 'Aster',
  studioDefault: true,
  perchable: true,
  draw(B, ctx, cc, compact) { drawAster(B, ctx, cc, compact); }
};

export const moonflowerSpecies = {
  id: 'moonflower',
  label: 'Moonflower',
  studioDefault: false,
  perchable: true,
  draw(B, ctx, cc) { drawMoonflower(B, ctx, cc); }
};

export const lanternSpecies = {
  id: 'lantern',
  label: 'Lantern Pod',
  studioDefault: false,
  perchable: false,
  draw(B, ctx, cc) { drawLantern(B, ctx, cc); }
};
