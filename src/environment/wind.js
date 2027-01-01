import { h } from '../core/rng.js';

export function smooth(t) {
  const u = Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}

const HASH_CACHE_SIZE = 1024;
const hashKeys = new Float64Array(HASH_CACHE_SIZE).fill(NaN);
const hashVals = new Float64Array(HASH_CACHE_SIZE);

function cachedHash(i) {
  const slot = i & (HASH_CACHE_SIZE - 1);
  if (hashKeys[slot] === i) return hashVals[slot];
  const val = h(i);
  hashKeys[slot] = i;
  hashVals[slot] = val;
  return val;
}

// A travelling field of smoothly interpolated gusts shared by neighbouring
// leaves and their parent stems. A poster follows a closed path in the field.
function breeze(q) {
  const i = Math.floor(q);
  const h0 = cachedHash(i);
  return 2 * (h0 + (cachedHash(i + 1) - h0) * smooth(q - i)) - 1;
}

export function windOffset(scene, x, y, t) {
  const scale = scene.S;
  const q = x/scale*.82 + y/scale*.27 + ((scene.seed ?? 0) % 8191);
  const phase = scene.period ? t / scene.period * Math.PI*2 : t/1000 * ((scene.design?.windSpeed ?? 100)/100);
  const wave = scene.period ? Math.sin(phase) : phase;
  const slow = scene.period ? Math.cos(phase) : phase*.63;
  return breeze(q - wave)*.73 + breeze(q*1.83 - slow + 13)*.27;
}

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

const defaultBounce = { maxT: 2.5, damp: 3.2, freq: 11, ampX: 0.07, ampY: 0.035 };

/** Transform the vertices of a stem or the single anchor of a leaf or flower. */
export function warpPath(scene, l, e, now, jitter, out) {
  const { S, theme, design } = scene;
  const bounce = theme.bounce || defaultBounce;
  const t = l.birth != null && now != null ? ((now-l.birth)*(scene.speed || 1))/1000 : 0;
  const bouncing = t > 0 && t < bounce.maxT;
  const dmp = bouncing ? Math.exp(-t*bounce.damp) : 0;
  const dir = l.id % 2 ? 1 : -1;
  const v2 = scene.genVersion === 2;
  const angle = (design?.wind || 0)*Math.PI/180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const gain = theme.stem.style === 'desert' ? .014 : .053;
  const amount = theme.sway ? Number(scene.sway ?? 1) : .65;
  const jitterX = jitter?.[0] ?? 0, jitterY = jitter?.[1] ?? 0;
  const seedOff = v2 ? (scene.seed ?? 0) % 8191 : 0;
  const phase = v2 ? (scene.period ? now / scene.period * Math.PI * 2 : now / 1000 * ((design?.windSpeed ?? 100) / 100)) : 0;
  const wave = v2 && scene.period ? Math.sin(phase) : phase;
  const slow = v2 && scene.period ? Math.cos(phase) : phase * 0.63;

  for (let i=0; i<out.length; i++) {
    const p = e.pts?.[i];
    let x = l.x + (p ? p[0] : e.x)*S + jitterX;
    let y = l.y + (p ? p[1] : e.y)*S + jitterY;
    if (bouncing) {
      const hh = Math.max(0, (l.y - y) / S);
      x += S * bounce.ampX * hh * dmp * Math.sin(t * bounce.freq) * dir;
      if (bounce.ampY) y += S * bounce.ampY * hh * dmp * Math.sin(t * bounce.freq + 1.2);
    }

    if (v2) {
      const reach = Math.min(1.8,Math.abs(l.y - .25*S - y)/S);
      const q = x / S * .82 + y / S * .27 + seedOff;
      const drift = (breeze(q - wave) * .73 + breeze(q * 1.83 - slow + 13) * .27) * gain * amount * reach * S;
      x += drift*cos;
      y += drift*sin;
    } else if (scene.sway && theme.sway && now != null) {
      const sw = theme.sway;
      const mul = typeof scene.sway === 'number' ? scene.sway : 1;
      const hh = Math.max(0, (l.y - y) / S);
      const ph = (now / 1000) * ((design?.windSpeed ?? 100) / 100) * (sw.freq ?? 1.15) + l.x * 0.005 + hh * 0.9;
      const drift = Math.sin(ph) * S * (sw.ampX ?? 0.015) * mul * hh;
      x += drift*cos;
      y += drift*sin;
      if (sw.ampY) y += Math.cos(ph * (sw.yFreqMult ?? 0.75)) * S * sw.ampY * mul * hh;
    }

    if (scene.face && l.lean) {
      const ft = theme.faceTurn;
      const hh = Math.min(ft.leanMaxH ?? 2.5, Math.max(0, (l.y - y) / S));
      const f = hh * hh * (ft.leanQ ?? 0.5) + hh * (ft.leanL ?? 0.5);
      x += l.lean[0] * S * (ft.leanX ?? 0.1) * f;
      y += l.lean[1] * S * (ft.leanY ?? 0.05) * f;
    }

    if (scene.warp) out[i] = scene.warp(x,y,l);
    else {
      out[i][0] = x;
      out[i][1] = y;
    }
  }
  return out;
}
