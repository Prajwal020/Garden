import { eo } from '../core/math.js';

/** Renders calm elliptical water ripples under active letters in Lotus Pond. */
export function drawRipples(B, now, scene) {
  const S = scene.S;
  const col = scene.C.ripple || scene.C.vein;
  const lw = Math.max(0.8, S * 0.012);
  const act = scene.letters.filter(l => !l.dead && l.ch !== ' ');

  for (const l of act) {
    const age = (now - l.birth) * (scene.speed || 1);
    if (age < 40) continue;
    const grow = eo(age / 750);
    const pulse = 1 + 0.08 * Math.sin((now / 1000) * 1.4 + l.id * 1.3);
    const rx = (l.tw * 0.48 + S * 0.09) * grow * pulse;
    const ry = rx * 0.24;
    const cy = l.y + 0.05 * S;
    const pts = [];
    for (let k = 0; k <= 14; k++) {
      const th = Math.PI * 0.08 + Math.PI * 0.84 * (k / 14);
      pts.push([l.x + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
    }
    B.stroke(pts, col, lw);
    if (l.wi % 2 === 0 && grow > 0.5) {
      const rx2 = rx * 1.36;
      const ry2 = ry * 1.36;
      const pts2 = [];
      for (let k = 0; k <= 12; k++) {
        const th = Math.PI * 0.2 + Math.PI * 0.6 * (k / 12);
        pts2.push([l.x + Math.cos(th) * rx2, cy + 0.03 * S + Math.sin(th) * ry2]);
      }
      B.stroke(pts2, col, lw * 0.8);
    }
  }
}
