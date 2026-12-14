import { spr, eo } from '../core/math.js';
import { makeBloomTransform } from './stems.js';

export function drawSakura(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc, compact = false) {
  const T = makeBloomTransform(cx, cy, R, rot, tl, compact ? -0.25 : -0.24);
  const col = e.alt ? cc.accent : cc.red;
  const lw = Math.max(0.7, R * 0.036);

  for (let i = 0; i < 5; i++) {
    const s = spr((a - i * 48) / 860, 7.5, 14);
    if (s <= 0.001) continue;
    const ang = e.ph1 + (i / 5) * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const P = (lx, ly) => T(lx * ca - ly * sa, lx * sa + ly * ca, 0.06);
    const l = R * 1.05 * s;
    const w = R * 0.44 * Math.min(1, s * 1.1);
    B.fill([
      P(0.1 * l, 0),
      P(0.42 * l, -w * 0.76),
      P(0.86 * l, -w * 0.85),
      P(1.0 * l, -w * 0.3),
      P(0.84 * l, 0),
      P(1.0 * l, w * 0.3),
      P(0.86 * l, w * 0.85),
      P(0.42 * l, w * 0.76)
    ], col);
  }

  const fr = eo((a - (compact ? 200 : 210)) / 360);
  if (fr > 0 && R > 3) {
    const eye = [];
    const er = R * (compact ? 0.18 : 0.17) * fr;
    for (let k = 0; k < 12; k++) {
      const th = k / 12 * Math.PI * 2;
      eye.push(T(Math.cos(th) * er, Math.sin(th) * er, 0.22));
    }
    B.fill(eye, cc.line);
    if (!compact && R >= 10) {
      for (let i = 0; i < 9; i++) {
        const th = e.ph2 + (i / 9) * Math.PI * 2;
        const dLen = R * (0.28 + 0.08 * Math.sin(i * 2.3)) * fr;
        B.stroke([T(0, 0, 0.24), T(Math.cos(th) * dLen, Math.sin(th) * dLen, 0.26)], cc.line, lw);
      }
    }
  }
}

export function drawBud(B, { x: cx, y: cy, R, rot, e, age: a }, cc) {
  const s = spr(a / 750, 8, 15);
  if (s <= 0.001 || R < 2) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const T = (x, y) => [cx + (x * cr - y * sr) * s, cy + (x * sr + y * cr) * s];
  const col = e.alt ? cc.accent : cc.red;
  B.fill([T(0, 0.4 * R), T(-0.46 * R, 0), T(-0.26 * R, -0.78 * R), T(0, -0.95 * R), T(0.26 * R, -0.78 * R), T(0.46 * R, 0)], col);
  B.fill([T(-0.34 * R, 0.35 * R), T(0, 0.56 * R), T(0.34 * R, 0.35 * R), T(0.18 * R, 0.08 * R), T(-0.18 * R, 0.08 * R)], cc.blue);
}

export const sakuraSpecies = {
  id: 'sakura',
  label: 'Sakura',
  studioDefault: true,
  perchable: true,
  draw(B, ctx, cc, compact) { drawSakura(B, ctx, cc, compact); }
};

export const budSpecies = {
  id: 'bud',
  label: 'Sakura Bud',
  studioDefault: false,
  perchable: false,
  draw(B, ctx, cc) { drawBud(B, ctx, cc); }
};
