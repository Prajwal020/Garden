import { spr, eo, jit, layerAt } from './math.js';
import { speciesRegistry } from './registry.js';
import { drawLeaf, drawPad, drawThorn, drawSpine, strokeRange } from '../botanicals/stems.js';
import { smooth, warpPoint } from '../environment/wind.js';
import { drawFlower } from '../botanicals/flowers-v2.js';
import { blade, shadeStem, succulent } from '../botanicals/foliage-v2.js';
import { protectType } from '../render/ink.js';

function movement(scene, e, f, amp, rotAmp) {
  if (scene.genVersion !== 2) return jit(e.id,f,amp,rotAmp);
  // Let attached points share the wind displacement. Keep a little hand-drawn rotation.
  return [0,0,amp ? rotAmp*Math.sin(f*.52 + e.id)*Math.min(1,amp) : 0];
}

const stemPoints = new WeakMap();
const anchor = [0,0];

function drawStem(B, e, l, age, kk, scene, now, f, amp, layer, frO) {
  const S = scene.S;
  const ease = scene.genVersion === 2 ? smooth : eo;
  const fr = frO != null ? frO : ease((age - e.d0) / e.dur) * kk;
  if (fr <= 0) return;
  const theme = scene.theme;
  const rotAmp = theme.boil.rotAmp ?? 0.035;
  const j = movement(scene,e,f,amp,rotAmp);
  let P = stemPoints.get(e);
  if (!P) {
    P = e.pts.map(() => [0,0]);
    stemPoints.set(e,P);
  }
  // Layer 0 always runs first, including for stems wholly in front of the type.
  if (layer === 0) {
    for (let i=0; i<P.length; i++) {
      const p = e.pts[i];
      P[i] = warpPoint(scene, l, l.x+p[0]*S+j[0], l.y+p[1]*S+j[1], now, P[i]);
    }
  }
  const stemCfg = theme.stem;
  const sw = S * (stemCfg.width ?? 0.022) * (e.w || 1);

  for (const sg of e.segs) {
    if (sg.layer !== layer) continue;
    const b = Math.min(sg.u1, fr);
    if (b <= sg.u0) continue;
    if (scene.genVersion === 2) {
      shadeStem(B,P,sg.u0,b,sw,e,scene,layer);
      continue;
    }
    strokeRange(B, P, sg.u0, b, scene.C.blue, sw);
    if (stemCfg.veinRatio && sw > 4) {
      strokeRange(B, P, sg.u0, b, scene.C.vein, Math.max(0.8, sw * stemCfg.veinRatio));
    }
  }
  if (e.thorns) {
    for (const th of e.thorns) {
      if (fr > th.u && layerAt(e.segs, th.u) === layer) {
        drawThorn(B, P, th.u, th.s, S, scene.C, stemCfg.thornLen ?? 0.045, stemCfg.thornW ?? 0.022);
      }
    }
  }
  if (e.spines) {
    for (const sp of e.spines) {
      if (fr > sp.u && layerAt(e.segs, sp.u) === layer) {
        drawSpine(B, P, sp.u, sp.s, S, scene.C);
      }
    }
  }
}

function drawElement(B, e, l, age, kk, scene, now, f, amp, opts) {
  const S = scene.S;
  const theme = scene.theme;
  const rotAmp = theme.boil.rotAmp ?? 0.035;
  const j = movement(scene,e,f,amp,rotAmp);
  const wx = (x, y) => warpPoint(scene, l, l.x + x * S + j[0], l.y + y * S + j[1], now, B.immediate ? anchor : undefined);
  const rw = scene.rotw ? scene.rotw(e) : 0;

  if (scene.genVersion === 2 && ['leaf','pad','padCactus','agave'].includes(e.t)) {
    const scale = smooth((age-e.d0)/440)*kk*S;
    if (scale <= 0) return;
    const [x,y] = wx(e.x,e.y);
    if (e.t === 'leaf') blade(B,x,y,e.a+j[2]+rw,e.L*scale,e,scene.C,theme.leafOpts.hwFactor ?? .21);
    else if (e.t === 'pad') drawPad(B,x,y,e.a+j[2],e.R*scale,e.rot+rw*.4,scene.C);
    else succulent(B,x,y,e.R*scale,e.rot+j[2]+rw*.3,e,scene.C);
    return;
  }

  if (e.t === 'leaf') {
    const sc = spr((age - e.d0) / 1000, theme.leafOpts.damping ?? 7, theme.leafOpts.frequency ?? 15) * kk;
    if (sc <= 0) return;
    const p = wx(e.x, e.y);
    if (B.motifs && kk === 1 && age-e.d0 >= B.motifs.settled) {
      if (B.motifs.stamp(e,p[0],p[1],e.a+j[2]+rw,e.L*S*1.15, pen =>
        drawLeaf(pen,0,0,0,e.L*S,e.bend,e.foliage ? {...scene.C,blue:e.foliage} : scene.C,theme.leafOpts))) return;
    }
    drawLeaf(B, p[0], p[1], e.a + j[2] + rw, e.L * S * sc, e.bend,
      e.foliage ? { ...scene.C, blue: e.foliage } : scene.C, theme.leafOpts);
    return;
  }
  if (e.t === 'pad') {
    const sc = spr((age - e.d0) / 1000, 6.5, 13) * kk;
    if (sc <= 0) return;
    const p = wx(e.x, e.y);
    if (B.motifs && kk === 1 && age-e.d0 >= B.motifs.settled &&
        B.motifs.stamp(e,p[0],p[1],j[2],e.R*S*1.7,pen => drawPad(pen,0,0,e.a,e.R*S,e.rot,scene.C))) return;
    drawPad(B, p[0], p[1], e.a + j[2], e.R * S * sc, e.rot + rw * 0.4, scene.C);
    return;
  }

  const a = age - e.d0;
  const perchAge = theme.stem.style === 'desert' ? 650 : 700;
  if (a < 0 || kk <= 0.001) return;
  const p = wx(e.x, e.y);

  if (e.t === 'padCactus') {
    const sp = speciesRegistry.get('padCactus');
    if (sp) sp.draw(B, { x: p[0], y: p[1], R: e.R * S * kk, rot: e.rot + j[2] + rw * 0.3, e, age: a, tl: null }, scene.C, theme.compact);
    return;
  }
  if (e.t === 'agave') {
    const sp = speciesRegistry.get('agave');
    if (sp) sp.draw(B, { x: p[0], y: p[1], R: e.R * S * kk, rot: e.rot + j[2] + rw * 0.25, e, age: a, tl: null }, scene.C, theme.compact);
    return;
  }

  const sp = speciesRegistry.get(e.t);
  if (!sp) return;
  const tl = opts.getFaceTurn ? opts.getFaceTurn(e, p[0], p[1]) : null;
  if ((scene.face || scene.perchOn) && !l.dead && a > perchAge && sp.perchable !== false && opts.perch) {
    opts.perch.push({ id: e.id, x: p[0], y: p[1], R: e.R * S * kk });
  }
  const leanMul = theme.stem.style === 'desert' ? 0.18 : 0.22;
  if (scene.genVersion === 2 && drawFlower(B,{
    x:p[0], y:p[1], R:e.R*S*kk, rot:e.rot+j[2]+rw+(tl ? tl[0]*leanMul : 0), e, age:a, tl
  },scene.C)) return;
  if (B.motifs && a >= B.motifs.settled && kk === 1 && !e.spread &&
      (!tl || (tl[0] === 0 && tl[1] === 0))) {
    if (B.motifs.stamp(e,p[0],p[1],e.rot+j[2]+rw,e.R*S*2,pen => sp.draw(pen,
      { x:0, y:0, R:e.R*S, rot:0, e, age:10000, tl:null }, scene.C, !!theme.compact))) return;
  }
  // Spread petals around the bloom's own centre, keeping the stem anchored.
  const shape = e.spread ? points => points.map(([x, y]) => [p[0] + (x - p[0]) * e.spread, y]) : null;
  sp.draw(
    shape ? {
      fill: (points, color) => B.fill(shape(points), color),
      stroke: (points, color, w) => B.stroke(shape(points), color, w)
    } : B,
    { x: p[0], y: p[1], R: e.R * S * kk, rot: e.rot + j[2] + rw + (tl ? tl[0] * leanMul : 0), e, age: a, tl },
    scene.C,
    !!theme.compact
  );
}

/**
 * Pure time-explicit scene renderer (`renderScene(scene, t, backend)`).
 */
export function renderScene(scene, t, B, opts = {}) {
  const S = scene.S;
  const L = scene.letters;
  const target = B;
  B = protectType(B,scene,scene.C);
  const act = L.some(l => l.dead) ? L.filter(l => !l.dead) : L;
  const sp = scene.speed || 1;
  const theme = scene.theme;

  if (opts.perch) opts.perch.length = 0;
  if (opts.drawUnderlay) {
    opts.drawUnderlay(B, t, scene);
  }

  const boilCfg = theme.boil;
  const boilActive = typeof scene.boil === 'number' ? scene.boil > 0 : !!scene.boil;
  const tick = scene.period ? 2*Math.sin(t/scene.period*Math.PI*2) : t / boilCfg.stepMs;
  const f = boilActive ? (scene.genVersion === 2 ? tick : Math.floor(tick)) : 0;
  const amp = boilActive ? boilCfg.computeAmp(S, scene.boil) : 0;
  const wither = scene.genVersion === 2 ? smooth : eo;
  const kd = l => (l.dead ? 1 - wither((t - l.dead) / scene.wither) : 1);

  const drawLayer = layer => {
    let activeIndex = -1;
    for (const l of L) {
      if (!l.dead) activeIndex++;
      if (l.ch === ' ' || !l.els) continue;
      const age = (t - l.birth) * sp;
      const kk = kd(l);
      const each = (e, elementAge) => {
        if (e.t === 'stem') drawStem(B, e, l, elementAge, kk, scene, t, f, amp, layer, null);
        else if (e.layer === layer) drawElement(B, e, l, elementAge, kk, scene, t, f, amp, opts);
      };
      l.els.forEach(e => each(e, age));
      if (l.endEls) {
        // Live cuts start on the Space event. Poster timing is baked into its own scene.
        const delay = scene.live ? (l.cut - l.birth) * sp : 0;
        l.endEls.forEach(e => each(e, age - delay));
      }

      const nx = act[activeIndex + 1];
      if (l.tend && (l.dead || !nx || nx.ch === ' ')) {
        let fr = eo(((t - l.tb) * sp - 150) / 450);
        if (l.cut != null) fr *= 1 - eo((t - l.cut) * sp / 150) * Math.min(0.85, scene.recoil / (0.6 * S));
        for (const e of l.tend) drawStem(B, e, l, age, kk, scene, t, f, amp, layer, fr * kk);
      }
    }
  };

  drawLayer(0);
  for (const l of L) {
    if (l.ch !== ' ' && (scene.textAll || !l.dead)) B.text(l.ch, l.x, l.y, S, scene.C.text);
  }
  drawLayer(1);
  if (B !== target) B.finishType();
}

/**
 * Configures and draws a looping poster scene at explicit frame time `t`.
 */
export function renderPosterFrame(poster, t, B, { pal, props, theme, posterFly, drawUnderlay, drawAmbience }) {
  if (!poster) return;
  const tt = ((t % poster.T) + poster.T) % poster.T;
  const L = poster.letters.map(letter => ({ ...letter }));
  const st = {
    letters: L,
    S: poster.S,
    ...(props.genVersion === 2 ? { genVersion: 2, seed: props.seed, period: poster.T,
      sway: props.sway, design: props.design } : {}),
    C: pal.C,
    theme,
    boil: props.boil ?? (theme.isStudio ? 1 : true),
    recoil: props.recoil ?? 20,
    speed: 1,
    wither: 600,
    textAll: true
  };
  L.forEach(l => {
    l.x = l.tx;
    l.y = l.ty;
    l.dead = null;
  });
  const setBirth = base =>
    L.forEach(l => {
      l.birth = base + l.b;
      l.tb = l.birth;
      l.cut = l.cutRel != null ? l.birth + l.cutRel : null;
    });

  let lightPos = null;
  const pm = theme.posterMotion || {};
  if (poster.preset === 'breathe') {
    setBirth(-1e5);
    const ph = (tt / poster.T) * Math.PI * 2;
    const S = poster.S;
    if (theme.stem.style === 'desert') {
      st.warp = (x, y, l) => {
        const hh = Math.max(0, (l.y - y) / S);
        return [x + Math.sin(ph + l.x * 0.004 + hh) * S * 0.015 * hh, y];
      };
      st.rotw = e => Math.sin(ph + e.id * 0.7) * 0.06;
    } else {
      const rwAmp = pm.breatheRot ?? 0.11;
      st.warp = (x, y, l) => {
        const hh = Math.max(0, (l.y - y) / S);
        return [
          x + Math.sin(ph + l.x * 0.004 + hh * 1.1) * S * (pm.breatheX ?? 0.03) * hh,
          y + Math.cos(ph + x * 0.003) * S * 0.008 * hh
        ];
      };
      st.rotw = e => Math.sin(ph + e.id * 0.7) * rwAmp;
    }
  } else if (poster.preset === 'grow' || poster.preset === 'scatter') {
    setBirth(0);
    L.forEach(l => {
      if (tt >= l.d) l.dead = l.d;
    });
  } else if (poster.preset === 'wind') {
    setBirth(-1e5);
    const S = poster.S;
    const u = tt / poster.T;
    const front = -0.35 + u * 1.9;
    if (theme.stem.style === 'desert') {
      st.warp = (x, y, l) => {
        const hh = Math.max(0, (l.y - y) / S);
        const d = l.x / 1080 - front;
        const gVal = d < 0 ? Math.exp(d * 2.2) * Math.cos(-d * 9) : Math.exp(-d * d * 30);
        return [x + gVal * 0.07 * S * hh, y];
      };
      st.rotw = e => {
        const d = e.x / 1080 - front;
        return (d < 0 ? Math.exp(d * 2.2) * Math.cos(-d * 9) : Math.exp(-d * d * 30)) * 0.2;
      };
    } else {
      st.warp = (x, y, l) => {
        const hh = Math.max(0, (l.y - y) / S);
        const d = l.x / 1080 - front;
        const gVal = d < 0 ? Math.exp(d * 2.2) * Math.cos(-d * 9) : Math.exp(-d * d * 30);
        const idle = Math.sin((tt / 1000) * 1.6 + l.x * 0.01) * 0.012;
        return [x + (gVal * 0.13 + idle) * S * hh * hh * 0.6 + (gVal * 0.13 + idle) * S * hh * 0.4, y + Math.abs(gVal) * 0.02 * S * hh];
      };
      st.rotw = e => {
        const d = e.x / 1080 - front;
        return (d < 0 ? Math.exp(d * 2.2) * Math.cos(-d * 9) : Math.exp(-d * d * 30)) * 0.35;
      };
    }
  } else if (poster.preset === 'reach') {
    setBirth(-1e5);
    const S = poster.S;
    const ph = (tt / poster.T) * Math.PI * 2;
    const lx = 540 + Math.sin(ph) * 430;
    const ly = 540 + Math.sin(ph * 2) * 260;
    lightPos = [lx, ly];
    if (theme.stem.style === 'desert') {
      st.warp = (x, y, l) => {
        const dx = lx - l.x;
        const dy = ly - (l.y - S * 0.6);
        const d = Math.hypot(dx, dy) || 1;
        const w = Math.max(0, 1 - d / 560);
        const s = w * w * (3 - 2 * w);
        const hh = Math.min(2.2, Math.max(0, (l.y - y) / S));
        const f = hh * hh * 0.4 + hh * 0.4;
        return [x + (dx / d) * s * S * 0.06 * f, y + (dy / d) * s * S * 0.03 * f];
      };
      st.rotw = e => {
        const a = Math.atan2(ly - e.y, lx - e.x);
        return Math.sin(a) * 0.1;
      };
    } else {
      st.warp = (x, y, l) => {
        const dx = lx - l.x;
        const dy = ly - (l.y - S * 0.6);
        const d = Math.hypot(dx, dy) || 1;
        const w = Math.max(0, 1 - d / 560);
        const s = w * w * (3 - 2 * w);
        const hh = Math.min(2.5, Math.max(0, (l.y - y) / S));
        const f = hh * hh * 0.5 + hh * 0.5;
        return [x + (dx / d) * s * S * 0.12 * f, y + (dy / d) * s * S * 0.06 * f];
      };
      st.rotw = e => {
        const a = Math.atan2(ly - e.y, lx - e.x);
        return Math.sin(a) * 0.15;
      };
    }
  } else if (poster.preset === 'visit') {
    setBirth(-1e5);
    st.perchOn = true;
    const ph = (tt / poster.T) * Math.PI * 2;
    const visitAmp = theme.stem.style === 'desert' ? 0.01 : 0.015;
    st.warp = (x, y, l) => {
      const hh = Math.max(0, (l.y - y) / poster.S);
      return [x + Math.sin(ph + l.x * 0.004 + hh) * poster.S * visitAmp * hh, y];
    };
  } else {
    if (tt >= 4400) return;
    setBirth(0);
    st.letters = L.filter(l => tt >= l.birth);
    st.textAll = false;
  }

  const perch = [];
  renderScene(st, tt, B, { perch, drawUnderlay });
  if (drawAmbience) drawAmbience(B, tt, poster, st.C);

  if (poster.preset === 'reach' && lightPos) {
    const [lx, ly] = lightPos;
    const r = poster.S * (pm.reachOrbScale ?? 0.085);
    const pts = [];
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2;
      pts.push([lx + Math.cos(a) * r, ly + Math.sin(a) * r]);
    }
    B.fill(pts, pm.reachOrbKey === 'red' ? st.C.red : pm.reachOrbKey === 'line' ? st.C.line : st.C.accent);
  }
  if (poster.preset === 'visit' && posterFly) {
    posterFly(B, tt, poster, st.C, perch);
  }
  if (poster.preset === 'typed') {
    const born = st.letters;
    const last = born[born.length - 1];
    const S = poster.S;
    if (Math.floor(tt / 400) % 2 === 0 || (last && tt - last.birth < 300)) {
      const x = last ? last.tx + last.tw / 2 + 0.07 * S : 540;
      const y = last ? last.ty - 0.33 * S : 540;
      const w = Math.max(2, S * 0.03);
      const hCaret = 0.8 * S;
      B.rect(x - w / 2, y - hCaret / 2, w, hCaret, st.C.text);
    }
  }
}
