/** Emits a smooth midpoint quadratic Bezier path to any Canvas2D or SVG path builder. */
export function emitPath(c, p, closed, detail = 1) {
  const n = p.length;
  if (n < 2) return;
  const step = n >= 18 ? detail : 1;
  const last = p[n-1], first = p[0];
  if (closed) c.moveTo((last[0]+first[0])/2, (last[1]+first[1])/2);
  else c.moveTo(first[0],first[1]);
  for (let i = closed ? 0 : 1; i < n-1; i += step) {
    const a = p[i], b = p[Math.min(i+step,n-1)];
    c.quadraticCurveTo(a[0],a[1], (a[0]+b[0])/2, (a[1]+b[1])/2);
  }
  if (closed) {
    c.quadraticCurveTo(last[0],last[1], (last[0]+first[0])/2, (last[1]+first[1])/2);
    c.closePath();
  } else c.lineTo(last[0],last[1]);
}

// Canvas consumes a path synchronously. Recording backends need independent
// paths because their callers may keep references to the submitted points.
export const points = n => Array.from({length:n}, () => [0,0]);
const segments = [];
const firstPoint = [0,0], lastPoint = [0,0];

function interpolate(P, t, out) {
  const i = Math.min(P.length - 2, Math.floor(t));
  const f = t - i;
  out[0] = P[i][0] + (P[i+1][0]-P[i][0])*f;
  out[1] = P[i][1] + (P[i+1][1]-P[i][1])*f;
  return out;
}

/** Computes a clipped subset [a, b] in [0, 1] along a polyline and draws via `B.stroke`. */
export function strokeRange(B, P, a, b, col, w) {
  const n = P.length - 1;
  if (n < 1) return;
  const ia = a * n;
  const ib = b * n;
  const start = Math.floor(ia) + 1;
  const count = Math.max(0,Math.ceil(ib)-start) + 2;
  const pts = B.immediate ? (segments[count] ??= new Array(count)) : new Array(count);
  pts[0] = interpolate(P,ia,B.immediate ? firstPoint : []);
  for (let i = start; i < ib; i++) pts[i-start+1] = P[i];
  pts[count-1] = interpolate(P,ib,B.immediate ? lastPoint : []);
  B.stroke(pts, col, w);
}
