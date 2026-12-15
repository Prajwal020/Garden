/** Updates per-letter cursor lean state from current pointer coordinates. */
export function updateLetterLeans(letters, nearest, S, theme) {
  const reachMul = theme.faceTurn.reachMul ?? 3.2;
  const reachMin = theme.faceTurn.reachMin ?? 260;
  const reach = theme.faceTurn.reachFn ? theme.faceTurn.reachFn(S) : Math.max(reachMin, S * reachMul);
  const lerp = theme.faceTurn.leanLerp ?? 0.07;

  for (const l of letters) {
    let tx = 0;
    let ty = 0;
    const A = !l.dead && l.ch !== ' ' ? nearest(l.x, l.y - S * 0.6) : null;
    if (A) {
      const dx = A[0] - l.x;
      const dy = A[1] - (l.y - S * 0.6);
      const d = Math.hypot(dx, dy);
      if (d < reach && d > 1) {
        const w = 1 - d / reach;
        const s = w * w * (3 - 2 * w);
        tx = (dx / d) * s;
        ty = (dy / d) * s;
      }
    }
    const c = l.lean || (l.lean = [0, 0]);
    c[0] += (tx - c[0]) * lerp;
    c[1] += (ty - c[1]) * lerp;
  }
}

/** Transforms a rest vertex `(x, y)` through typing bounce, ambient sway, cursor lean, and poster warps. */
export function warpPoint(scene, l, x, y, now) {
  const S = scene.S;
  const theme = scene.theme;
  const bounce = theme.bounce || { maxT: 2.5, damp: 3.2, freq: 11, ampX: 0.07, ampY: 0.035 };

  if (l.birth != null && now != null) {
    const t = ((now - l.birth) * (scene.speed || 1)) / 1000;
    if (t > 0 && t < bounce.maxT) {
      const hh = Math.max(0, (l.y - y) / S);
      const dmp = Math.exp(-t * bounce.damp);
      const dir = l.id % 2 ? 1 : -1;
      x += S * bounce.ampX * hh * dmp * Math.sin(t * bounce.freq) * dir;
      if (bounce.ampY) y += S * bounce.ampY * hh * dmp * Math.sin(t * bounce.freq + 1.2);
    }
  }

  const swayMul = scene.sway;
  if (swayMul && theme.sway && now != null) {
    const sw = theme.sway;
    const mul = typeof swayMul === 'number' ? swayMul : 1;
    const hh = Math.max(0, (l.y - y) / S);
    const d = scene.design;
    const angle = (d?.wind || 0) * Math.PI / 180;
    const ph = (now / 1000) * ((d?.windSpeed ?? 100) / 100) * (sw.freq ?? 1.15) + l.x * 0.005 + hh * 0.9;
    const drift = Math.sin(ph) * S * (sw.ampX ?? 0.015) * mul * hh;
    x += drift * Math.cos(angle);
    y += drift * Math.sin(angle);
    if (sw.ampY) y += Math.cos(ph * (sw.yFreqMult ?? 0.75)) * S * sw.ampY * mul * hh;
  }

  if (scene.face && l.lean) {
    const ft = theme.faceTurn;
    const hhMax = ft.leanMaxH ?? 2.5;
    const hh = Math.min(hhMax, Math.max(0, (l.y - y) / S));
    const f = hh * hh * (ft.leanQ ?? 0.5) + hh * (ft.leanL ?? 0.5);
    x += l.lean[0] * S * (ft.leanX ?? 0.1) * f;
    y += l.lean[1] * S * (ft.leanY ?? 0.05) * f;
  }

  return scene.warp ? scene.warp(x, y, l) : [x, y];
}
