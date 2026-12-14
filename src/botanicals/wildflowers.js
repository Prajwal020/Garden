import { spr, eo } from '../core/math.js';
import { strokeRange } from '../render/path.js';
import { makeBloomTransform } from './stems.js';

export function drawPoppy(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc, compact = false) {
  const T = makeBloomTransform(cx, cy, R, rot, tl, compact ? -0.25 : -0.26);
  const P = [
    [0, -0.34, 0.64, 0.52, 0, 0.02],
    [-0.44, -0.02, 0.56, 0.58, -0.32, 0.05],
    [0.44, -0.02, 0.56, 0.58, 0.32, 0.05],
    [0, 0.28, 0.66, 0.46, 0, 0.12]
  ];
  const lw = Math.max(0.8, R * 0.042);
  const st = 75;

  P.forEach((q, i) => {
    const s = spr((a - i * st) / 1000, 7.5, 13);
    if (s <= 0.001) return;
    if (compact) {
      const ang = q[4];
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const pts = [];
      for (let k = 0; k < 24; k++) {
        const th = k / 24 * Math.PI * 2;
        const rf = 1 + 0.1 * Math.sin(4 * th + e.ph1 + i);
        const lx = Math.cos(th) * q[2] * rf;
        const ly = Math.sin(th) * q[3] * rf;
        pts.push(T((q[0] + lx * ca - ly * sa) * s * R, (0.35 + (q[1] + lx * sa + ly * ca - 0.35) * s) * R, q[5]));
      }
      B.fill(pts, cc.red);
      return;
    }
    const open = (1 - Math.min(1, s)) * (q[0] < 0 ? 0.45 : -0.45);
    const ang = q[4] + open;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const pt = th => {
      const ruffle = 1 + 0.11 * Math.sin(4 * th + e.ph1 + i * 1.3) + 0.05 * Math.sin(7 * th + e.ph2);
      const lx = Math.cos(th) * q[2] * ruffle;
      const ly = Math.sin(th) * q[3] * ruffle;
      const px = q[0] + lx * ca - ly * sa;
      const py = q[1] + lx * sa + ly * ca;
      return T(px * s * R, (0.35 + (py - 0.35) * s) * R, q[5]);
    };
    const pts = [];
    for (let k = 0; k < 28; k++) pts.push(pt(k / 28 * Math.PI * 2));
    B.fill(pts, cc.red);
    if (R >= 10 && s > 0.45 && (i === 0 || i === 3)) {
      const arc = [];
      const t0 = i === 0 ? Math.PI * 1.15 : Math.PI * 0.15;
      for (let k = 0; k <= 12; k++) arc.push(pt(t0 + Math.PI * 0.7 * k / 12));
      strokeRange(B, arc, 0, Math.min(1, (s - 0.45) / 0.45), cc.line, lw * 0.75);
    }
  });

  const fr = eo((a - (compact ? 320 : P.length * st + 40)) / (compact ? 400 : 420));
  if (fr > 0 && R > 3) {
    const pod = [];
    const crd = R * 0.24 * fr;
    const podN = compact ? 14 : 16;
    for (let k = 0; k < podN; k++) {
      const th = k / podN * Math.PI * 2;
      pod.push(T(Math.cos(th) * crd, Math.sin(th) * crd * 0.85 - 0.04 * R, 0.22));
    }
    B.fill(pod, cc.text);
    if (compact) {
      for (let i = 0; i < 8; i++) {
        const th = e.ph1 + i / 8 * Math.PI * 2;
        B.stroke(
          [T(Math.cos(th) * crd * 0.5, Math.sin(th) * crd * 0.4 - 0.04 * R, 0.24), T(Math.cos(th) * crd * 1.35, Math.sin(th) * crd * 1.15 - 0.04 * R, 0.24)],
          cc.accent,
          lw * 0.8
        );
      }
    } else if (R >= 10) {
      for (let i = 0; i < 8; i++) {
        const th = e.ph1 + i / 8 * Math.PI * 2;
        B.stroke(
          [T(Math.cos(th) * crd * 0.45, Math.sin(th) * crd * 0.38 - 0.04 * R, 0.25), T(Math.cos(th) * crd * 1.38, Math.sin(th) * crd * 1.18 - 0.04 * R, 0.25)],
          cc.accent,
          lw * 0.85
        );
      }
    }
  }
}

export function drawDaisy(B, { x: cx, y: cy, R, rot, e, age: a, tl }, cc, compact = false, isAster = false) {
  const T = makeBloomTransform(cx, cy, R, rot, tl, compact ? -0.25 : -0.22);
  const np = compact && isAster ? 14 : (e.petals || 11);
  if (compact) {
    const col = e.alt ? cc.red : cc.accent;
    const lw = Math.max(0.8, R * 0.042);
    for (let i = 0; i < np; i++) {
      const s = spr((a - i * 26) / 860, 8, 14);
      if (s <= 0.001) continue;
      const ang = e.ph1 + (i / np) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const len = R * s;
      const wid = R * (isAster ? 0.13 : 0.2) * Math.min(1, s * 1.1);
      const P = (lx, ly) => T(lx * ca - ly * sa, lx * sa + ly * ca, 0.05);
      B.fill([P(0.16 * len, 0), P(0.55 * len, -wid), P(len, 0), P(0.55 * len, wid)], col);
    }
    const fr = eo((a - 140) / 340);
    if (fr > 0 && R > 2.5) {
      const disc = [];
      const dr = R * 0.28 * fr;
      for (let k = 0; k < 14; k++) {
        const th = k / 14 * Math.PI * 2;
        disc.push(T(Math.cos(th) * dr, Math.sin(th) * dr, 0.2));
      }
      B.fill(disc, isAster ? cc.line : (e.alt ? cc.accent : cc.red));
    }
    void lw;
    return;
  }

  const petalCol = e.alt ? cc.red : cc.accent;
  const centerCol = e.alt ? cc.accent : cc.red;
  const lw = Math.max(0.8, R * 0.04);
  for (let i = 0; i < np; i++) {
    const s = spr((a - i * 32) / 900, 7.5, 13);
    if (s <= 0.001) continue;
    const ang = e.ph1 + (i / np) * Math.PI * 2 + 0.08 * Math.sin(e.ph2 + i * 2.1);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const len = R * (0.86 + 0.14 * Math.sin(i * 1.9 + e.ph2)) * s;
    const wid = R * 0.21 * Math.min(1, s * 1.15);
    const pts = [];
    for (let k = 0; k < 14; k++) {
      const th = k / 14 * Math.PI * 2;
      const u = 0.5 + 0.5 * Math.cos(th);
      const lx = (0.18 + u * 0.82) * len;
      const ly = Math.sin(th) * wid * (0.45 + 0.55 * Math.sin(u * Math.PI * 0.85));
      pts.push(T(lx * ca - ly * sa, lx * sa + ly * ca, 0.04));
    }
    B.fill(pts, petalCol);
    if (R >= 16 && s > 0.6) {
      B.stroke([T(0.24 * len * ca, 0.24 * len * sa, 0.05), T(0.68 * len * ca, 0.68 * len * sa, 0.05)], cc.line, lw * 0.55);
    }
  }
  const fr = eo((a - 140) / 360);
  if (fr > 0 && R > 2.5) {
    const disc = [];
    const dr = R * 0.31 * fr;
    for (let k = 0; k < 18; k++) {
      const th = k / 18 * Math.PI * 2;
      const rr = dr * (1 + 0.04 * Math.sin(5 * th + e.ph1));
      disc.push(T(Math.cos(th) * rr, Math.sin(th) * rr, 0.2));
    }
    B.fill(disc, centerCol);
    if (R >= 12) {
      const ring = [];
      for (let k = 0; k <= 16; k++) {
        const th = k / 16 * Math.PI * 2;
        ring.push(T(Math.cos(th) * dr * 0.58, Math.sin(th) * dr * 0.58, 0.24));
      }
      strokeRange(B, ring, 0, fr, cc.line, lw * 0.75);
    }
  }
}

export function drawBell(B, { x: cx, y: cy, R, rot, e, age: a }, cc) {
  const s = spr(a / 900, 7, 13);
  if (s <= 0.001 || R < 2) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const T = (x, y) => [cx + (x * cr - y * sr) * s, cy + (x * sr + y * cr) * s];
  const bellCol = e.alt ? cc.accent : cc.red;
  const lw = Math.max(0.8, R * 0.045);

  B.fill([
    T(-0.22 * R, -0.42 * R),
    T(0.22 * R, -0.42 * R),
    T(0.42 * R, -0.05 * R),
    T(0.68 * R, 0.44 * R),
    T(0.32 * R, 0.58 * R),
    T(0, 0.42 * R),
    T(-0.32 * R, 0.58 * R),
    T(-0.68 * R, 0.44 * R),
    T(-0.42 * R, -0.05 * R)
  ], bellCol);
  B.fill([
    T(-0.28 * R, -0.34 * R),
    T(0, -0.56 * R),
    T(0.28 * R, -0.34 * R),
    T(0.1 * R, -0.26 * R),
    T(-0.1 * R, -0.26 * R)
  ], cc.blue);

  if (R >= 10 && s > 0.4) {
    const fr = eo((a - 160) / 380);
    if (fr > 0) {
      strokeRange(B, [T(0, -0.1 * R), T(0.04 * R, 0.68 * R * fr)], 0, 1, cc.line, lw * 0.85);
      strokeRange(B, [T(-0.46 * R, 0.4 * R), T(0, 0.3 * R), T(0.46 * R, 0.4 * R)], 0, fr, cc.line, lw * 0.7);
    }
  }
}

export const poppySpecies = {
  id: 'poppy',
  label: 'Poppy',
  studioDefault: true,
  perchable: true,
  draw(B, ctx, cc, compact) { drawPoppy(B, ctx, cc, compact); }
};

export const daisySpecies = {
  id: 'daisy',
  label: 'Daisy',
  studioDefault: true,
  perchable: true,
  draw(B, ctx, cc, compact) { drawDaisy(B, ctx, cc, compact, false); }
};

export const bellSpecies = {
  id: 'bell',
  label: 'Bluebell',
  studioDefault: false,
  perchable: true,
  draw(B, ctx, cc) { drawBell(B, ctx, cc); }
};
