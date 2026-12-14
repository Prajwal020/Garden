import { at } from '../core/math.js';
import { strokeRange } from '../render/path.js';

/** Creates a rotation + cursor-lean perspective transform mapper centered at `(cx, cy)`. */
export function makeBloomTransform(cx, cy, R, rot, tl, squeeze = -0.25) {
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const tm = tl ? Math.hypot(tl[0], tl[1]) : 0;
  const ux = tm ? tl[0] / tm : 0;
  const uy = tm ? tl[1] / tm : 0;
  const sq = squeeze * tm;
  return (x, y, z = 0) => {
    let dx = x * cr - y * sr;
    let dy = x * sr + y * cr;
    if (tm) {
      const k = (dx * ux + dy * uy) * sq;
      dx += k * ux + tl[0] * R * z;
      dy += k * uy + tl[1] * R * z;
    }
    return [cx + dx, cy + dy];
  };
}

/** Draws a single thorn perpendicular-angled off a stem polyline. */
export function drawThorn(B, P, u, s, S, cc, lenScale = 0.045, wScale = 0.022) {
  const [p, a] = at(P, u);
  const d = a + s * 2.3;
  const L = S * lenScale;
  B.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], cc.blue, S * wScale);
}

/** Draws a cactus spine orthogonal to the arm polyline. */
export function drawSpine(B, P, u, s, S, cc) {
  const [p, a] = at(P, u);
  const d = a + s * 1.65;
  const L = S * 0.042;
  B.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], cc.line, Math.max(0.8, S * 0.008));
}

/** Draws a curving botanical leaf with optional center midrib vein. */
export function drawLeaf(B, bx, by, a, L, bend, cc, opts = {}) {
  if (L < 0.5) return;
  const bendAmp = opts.bendAmp ?? 0.15;
  const hwFactor = opts.hwFactor ?? 0.18;
  const hwExp = opts.hwExp ?? 0.8;
  const veinStart = opts.veinStart ?? 0.08;
  const veinSpan = opts.veinSpan ?? 0.72;
  const veinScale = opts.veinScale ?? 0.03;

  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const px = -sa;
  const py = ca;
  const ax = u => {
    const b = Math.sin(Math.PI * u) * bend * bendAmp * L;
    return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
  };
  const hw = u => L * hwFactor * Math.sin(Math.PI * Math.pow(u, hwExp));
  const N = 12;
  const s1 = [];
  const s2 = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const c = ax(u);
    const w = hw(u);
    s1.push([c[0] + px * w, c[1] + py * w]);
    s2.push([c[0] - px * w, c[1] - py * w]);
  }
  const tip = ax(1);
  const base = ax(0);
  B.fill([base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], cc.blue);
  if (L > 6) {
    const v = [];
    for (let i = 0; i <= 8; i++) v.push(ax(veinStart + veinSpan * i / 8));
    B.stroke(v, cc.vein, Math.max(0.8, L * veinScale));
  }
}

/** Renders a floating notched water-lily pad with radiating ribs. */
export function drawPad(B, bx, by, a, R, rot, cc) {
  if (R < 1.5) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const cx = bx + Math.cos(a) * R * 0.55;
  const cy = by + Math.sin(a) * R * 0.55;
  const T = (x, y) => [cx + x * cr - y * sr, cy + x * sr + y * cr];
  const notchAngle = a + Math.PI - rot;
  const gap = 0.42;
  const pts = [T(0, 0)];
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const th = notchAngle + gap / 2 + (Math.PI * 2 - gap) * (i / steps);
    const rr = R * (0.94 + 0.05 * Math.sin(th * 4));
    pts.push(T(Math.cos(th) * rr, Math.sin(th) * rr * 0.74));
  }
  B.fill(pts, cc.blue);
  if (R > 6) {
    const lw = Math.max(0.7, R * 0.04);
    for (let k = 0; k < 5; k++) {
      const th = notchAngle + gap * 0.8 + (Math.PI * 2 - gap * 1.6) * (k / 4);
      B.stroke([T(0, 0), T(Math.cos(th) * R * 0.74, Math.sin(th) * R * 0.74 * 0.74)], cc.vein, lw);
    }
  }
}

export { strokeRange };
