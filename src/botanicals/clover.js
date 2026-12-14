import { spr, eo } from '../core/math.js';
import { makeBloomTransform } from './stems.js';

/**
 * Four-leaf clover species added through the two-file species extension contract
 * (`src/botanicals/clover.js` + registration in `src/botanicals/index.js`).
 */
export function drawClover(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc) {
  const T = makeBloomTransform(cx, cy, R, rot, tl, -0.2);
  const fillCol = e.alt ? (cc.accent || cc.red) : cc.blue;
  const lw = Math.max(0.8, R * 0.04);

  for (let i = 0; i < 4; i++) {
    const s = spr((a - i * 45) / 840, 7.5, 13);
    if (s <= 0.001) continue;
    const ang = e.ph1 + (i / 4) * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const P = (lx, ly) => T(lx * ca - ly * sa, lx * sa + ly * ca, 0.06);
    const l = R * 0.96 * s;
    const w = R * 0.46 * Math.min(1, s * 1.1);
    B.fill([
      P(0.08 * l, 0),
      P(0.42 * l, -w * 0.78),
      P(0.86 * l, -w * 0.82),
      P(l, -w * 0.24),
      P(0.8 * l, 0),
      P(l, w * 0.24),
      P(0.86 * l, w * 0.82),
      P(0.42 * l, w * 0.78)
    ], fillCol);
    if (R >= 10 && s > 0.5) {
      B.stroke([P(0.18 * l, 0), P(0.68 * l, 0)], cc.line, lw * 0.65);
    }
  }

  const fr = eo((a - 180) / 360);
  if (fr > 0 && R > 3) {
    const center = [];
    const r = R * 0.16 * fr;
    for (let k = 0; k < 10; k++) {
      const th = k / 10 * Math.PI * 2;
      center.push(T(Math.cos(th) * r, Math.sin(th) * r, 0.2));
    }
    B.fill(center, cc.red);
  }
}

export const cloverSpecies = {
  id: 'clover',
  label: 'Clover',
  studioDefault: false,
  perchable: true,
  draw(B, ctx, cc) { drawClover(B, ctx, cc); }
};
