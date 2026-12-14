/** Emits a smooth midpoint quadratic Bezier path to any Canvas2D or SVG path builder. */
export function emitPath(c, p, closed) {
  const n = p.length;
  if (n < 2) return;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (closed) {
    const s = mid(p[n - 1], p[0]);
    c.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) {
      const q = mid(p[i], p[(i + 1) % n]);
      c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
    }
    c.closePath();
  } else {
    c.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const q = mid(p[i], p[i + 1]);
      c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
    }
    c.lineTo(p[n - 1][0], p[n - 1][1]);
  }
}

/** Computes a clipped subset [a, b] in [0, 1] along a polyline and draws via `B.stroke`. */
export function strokeRange(B, P, a, b, col, w) {
  const n = P.length - 1;
  if (n < 1) return;
  const ia = a * n;
  const ib = b * n;
  const lerp = t => {
    const i = Math.min(n - 1, Math.floor(t));
    const f = t - i;
    return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f];
  };
  const pts = [lerp(ia)];
  for (let i = Math.floor(ia) + 1; i < ib; i++) pts.push(P[i]);
  pts.push(lerp(ib));
  if (pts.length >= 2) B.stroke(pts, col, w);
}
