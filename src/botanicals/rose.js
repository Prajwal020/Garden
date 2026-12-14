import { spr, eo } from '../core/math.js';
import { strokeRange } from '../render/path.js';
import { makeBloomTransform } from './stems.js';

/** Renders an unfurling spiral rose bloom. */
export function drawRose(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc, compact = false) {
  const T = makeBloomTransform(cx, cy, R, rot, tl, compact ? -0.25 : -0.28);
  const P = [
    [0, -0.36, 0.56, 0.54, 0, 0, 0],
    [-0.5, -0.06, 0.6, 0.6, -0.35, 0, 0],
    [0.52, -0.06, 0.6, 0.6, 0.35, 0, 0],
    [-0.42, 0.3, 0.62, 0.48, 0.2, 0.12, 1],
    [0.47, 0.3, 0.62, 0.48, -0.2, 0.12, 1],
    [0.05, 0.42, 0.56, 0.38, 0, 0.14, 0]
  ];
  const lw = Math.max(0.8, R * (compact ? 0.042 : 0.045));
  const st = 85;
  const nPts = compact ? 24 : 26;

  P.forEach((q, i) => {
    const s = spr((a - i * st) / 1000, 8, 14);
    if (s <= 0.001) return;
    const open = (1 - Math.min(1, s)) * (q[0] < 0 ? 0.5 : -0.5);
    const ang = q[4] + open;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const pt = th => {
      const rr = 1 + 0.08 * Math.sin(3 * th + e.ph1 + i) + 0.04 * Math.sin(5 * th + e.ph2);
      const lx = Math.cos(th) * q[2] * rr;
      const ly = Math.sin(th) * q[3] * rr;
      const px = q[0] + lx * ca - ly * sa;
      const py = q[1] + lx * sa + ly * ca;
      return T((0 + (px - 0) * s) * R, (0.5 + (py - 0.5) * s) * R, q[5]);
    };
    const pts = [];
    for (let k = 0; k < nPts; k++) pts.push(pt(k / nPts * Math.PI * 2));
    B.fill(pts, cc.red);
    if (!compact && q[6] && R >= 12 && s > 0.4) {
      const arc = [];
      for (let k = 0; k <= 14; k++) arc.push(pt(Math.PI * (1.18 + 0.64 * k / 14)));
      strokeRange(B, arc, 0, Math.min(1, (s - 0.4) / 0.5), cc.line, lw * 0.8);
    }
  });

  const fr = eo((a - (compact ? 590 : P.length * st + 80)) / 520);
  if (fr > 0 && R > 3) {
    const sp = [];
    const steps = compact ? 60 : 70;
    const turns = compact
      ? (R < 20 ? 1.2 : (e.turns || 2))
      : (R < 20 ? Math.min(e.turns, 1.3) : R < 32 ? e.turns * 0.8 : e.turns);
    const rrSpan = compact ? 0.55 : 0.57;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const th = e.ph1 + u * turns * Math.PI * 2;
      const rr = R * (0.08 + rrSpan * u);
      sp.push(T(Math.cos(th) * rr * 1.05, Math.sin(th) * rr * 0.72 - 0.12 * R, 0.34 - 0.24 * u));
    }
    strokeRange(B, sp, 0, fr, cc.line, lw);
    if (!compact && R >= 14) {
      const scl = [];
      for (let i = 0; i <= 36; i++) {
        const u = i / 36;
        scl.push(T((-0.72 + 1.5 * u) * R, 0.36 * R + 0.16 * R * Math.abs(Math.sin(u * Math.PI * 3)), 0.18));
      }
      strokeRange(B, scl, 0, fr, cc.line, lw);
    }
  }
}

export const roseSpecies = {
  id: 'rose',
  label: 'Rose',
  studioDefault: true,
  perchable: true,
  draw(B, ctx, cc, compact) {
    drawRose(B, ctx, cc, compact);
  }
};
