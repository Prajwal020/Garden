import { h } from './rng.js';

/** Underdamped spring curve anchored at 0 and settling toward 1. */
export function spr(t, k = 7, w = 16) {
  if (t <= 0) return 0;
  return 1 - Math.exp(-t * k) * Math.cos(t * w);
}

/** Cubic ease-out clamped to [0, 1]. */
export function eo(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(1 - t, 3);
}

/** Back overshoot easing clamped at 0 and 1. */
export function eb(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Samples a cubic Bezier curve into `n + 1` points. */
export function bez(a, b, c, d, n) {
  const P = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    P.push([
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]
    ]);
  }
  return P;
}

/** Samples a polyline point and local tangent angle at parameter `u` in [0, 1]. */
export function at(P, u) {
  const n = P.length;
  const i = Math.min(n - 2, Math.max(1, Math.round(u * (n - 1))));
  return [P[i], Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0])];
}

/** Computes discrete-frame vertex boil jitter `(dx, dy, drot)`. */
export function jit(id, f, amp, rotAmp = 0.035) {
  if (!amp) return [0, 0, 0];
  return [
    (h(id * 1.37 + f * 7.13) * 2 - 1) * amp,
    (h(id * 2.71 + f * 3.11) * 2 - 1) * amp,
    (h(id * 5.3 + f * 1.7) * 2 - 1) * rotAmp
  ];
}

/** Generates a curving sinusoidal botanical vine polyline. */
export function vine(base, dir, len, amp, waves, ph, bend, n = 40) {
  const P = [[base[0], base[1]]];
  const step = len / n;
  let x = base[0];
  let y = base[1];
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const a = dir + bend * u + amp * Math.sin(u * Math.PI * waves + ph) * Math.min(1, u * 3);
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    P.push([x, y]);
  }
  return P;
}

/** Generates an angular woody sakura branch polyline. */
export function branch(base, dir, len, bend, n = 30) {
  const P = [[base[0], base[1]]];
  const step = len / n;
  let x = base[0];
  let y = base[1];
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const kink = Math.sin(u * Math.PI * 2.2) * bend * 0.35 + (u > 0.45 ? bend * 0.4 : 0);
    const a = dir + kink;
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    P.push([x, y]);
  }
  return P;
}

/** Generates a sturdy elbow-bent saguaro arm curve. */
export function cactusArm(base, dir, len, bendDir, n = 26) {
  const P = [[base[0], base[1]]];
  const step = len / n;
  let x = base[0];
  let y = base[1];
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const turn = u < 0.4 ? bendDir * 1.1 * (u / 0.4) : bendDir * (1.1 - 0.95 * ((u - 0.4) / 0.6));
    const a = dir + turn;
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    P.push([x, y]);
  }
  return P;
}

/** Appends a tight spiral tendril curl onto the end of a stem polyline. */
export function curl(P, sign, rad) {
  const n = P.length;
  const e = P[n - 1];
  const a = Math.atan2(e[1] - P[n - 2][1], e[0] - P[n - 2][0]);
  const c = [e[0] - Math.sin(a) * sign * rad, e[1] + Math.cos(a) * sign * rad];
  const a0 = Math.atan2(e[1] - c[1], e[0] - c[0]);
  for (let i = 1; i <= 14; i++) {
    const u = i / 14;
    const t = a0 + sign * u * Math.PI * 1.6;
    const rr = rad * (1 - 0.5 * u);
    P.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr]);
  }
  return P;
}

/** Partitions a stem [0, 1] into alternating foreground/background weave segments. */
export function weave(r, startLayer, opts = {}) {
  const maxCuts = opts.maxCuts ?? 3;
  const minCut = opts.minCut ?? 0.15;
  const spanCut = opts.spanCut ?? 0.7;
  const gapProb = opts.gapProb ?? 0.3;
  const gapMin = opts.gapMin ?? 0.02;
  const gapSpan = opts.gapSpan ?? 0.03;

  const cuts = [];
  const nc = 1 + Math.floor(r() * maxCuts);
  for (let i = 0; i < nc; i++) cuts.push(minCut + r() * spanCut);
  cuts.sort((a, b) => a - b);
  const segs = [];
  let u0 = 0;
  let layer = startLayer;
  for (const c of cuts) {
    if (c <= u0) continue;
    segs.push({ u0, u1: c, layer });
    if (gapProb > 0 && r() < gapProb) {
      const g = gapMin + (gapSpan > 0 ? r() * gapSpan : 0);
      u0 = Math.min(0.98, c + g);
    } else {
      u0 = c;
    }
    layer = 1 - layer;
  }
  segs.push({ u0, u1: 1, layer });
  return segs;
}

/** Looks up the z-layer (0 = behind glyph, 1 = in front) at parameter `u`. */
export function layerAt(segs, u) {
  for (const s of segs) if (u >= s.u0 && u <= s.u1) return s.layer;
  return segs[segs.length - 1].layer;
}
