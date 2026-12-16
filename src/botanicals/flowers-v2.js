import { mix } from '../render/ink.js';
import { points } from '../render/path.js';
import { makeBloomTransform } from './stems.js';
import { smooth } from '../environment/wind.js';

const tau = Math.PI*2;
const dotShape = points(10);
const cream = '#fff6dc';
const plum = '#311327';

// Petals use an axial coordinate (base to tip) and a transverse coordinate.
// A curved midrib folds each petal into a sunlit and a shaded surface.
function petal(f, angle, length, width, hue, style, bend, origin = [0,0]) {
  const { p, B, R } = f;
  const c = Math.cos(angle), s = Math.sin(angle);
  function q(t,v) {
    const u = t*length;
    const w = (v + bend*t*t)*width;
    return p(origin[0] + c*u-s*w, origin[1] + s*u+c*w);
  }
  const sharp = style === 'point';
  const cleft = style === 'cleft';
  const side = sharp ? .73 : 1;
  const tip = sharp ? [q(1,0),q(1,0)]
    : cleft ? [q(1,-.46),q(1,-.18),q(.84,0),q(1,.19),q(1,.51)]
    : style === 'silk' ? [q(.89,-.78),q(1,-.52),q(.91,-.24),q(1.04,.05),q(.94,.33),q(.99,.58)]
    : [q(.97,-.63),q(1,0),q(.96,.63)];
  const edge = [q(0,0),q(.24,-.51),q(.65,-side),...tip,q(.68,side),q(.32,.8),q(0,0)];
  const col = mix(hue, s > 0 ? plum : cream, .05+.13*Math.abs(s));
  B.fill(edge,col);
  B.fill([q(0,0),q(.24,-.5),q(.63,-side*.94),q(.85,-side*.38),q(.59,-.32),q(.35,.1),q(0,0)],mix(col,plum,.2));
  if (R*length > 8) {
    B.stroke([q(.15,.1),q(.46,.3),q(.78,.17)],mix(col,cream,.46),R*.021);
    if (cleft || style === 'silk') {
      B.stroke([q(.19,-.08),q(.44,-.22),q(.72,-.44)],mix(col,plum,.32),R*.017);
    }
  }
}

function rose(f) {
  const { B,p,base,e,R,open } = f;
  // Offset whorls curl around a tight centre, with progressively shorter inner petals.
  for (let i=0; i<15; i++) {
    const k = i/15;
    const angle = i*2.39996 + e.ph1 + (1-open)*k;
    const size = (1-.81*k)*(1+.05*Math.sin(3*i+e.ph1));
    const c = Math.cos(angle), s = Math.sin(angle);
    const q = (x,y) => p((c*x-s*y)*size,(s*x+c*y)*size - .12*k);
    const rim = [q(.31,-.72),q(.87,-.66),q(1.16,-.29),q(.95,.13),q(1.04,.43),q(.42,.84)];
    const col = mix(base,plum,.06+.39*k+.09*s);
    B.fill([...rim,q(-.22,.69),q(-.39,.11),q(-.22,-.61)],col);
    B.fill([...rim,q(.64,.34),q(.44,-.14),q(.5,-.42)],mix(base,cream,.12+.15*k-.07*s));
    if (R*size > 6) B.stroke(rim.slice(1,5),mix(base,cream,.44),R*.025);
  }
  const spiral = Array.from({length:25},(_,i) => {
    const a = e.ph1 + i*.4;
    return p(.014*i*Math.cos(a),.012*i*Math.sin(a)-.11);
  });
  B.stroke(spiral,mix(base,cream,.74),R*.045);
}

function centre(f,radius,core,pollen,filaments=0) {
  const { p,B,R,e,dot } = f;
  dot(0,0,radius,core);
  if (R < 6) return;
  if (filaments) {
    for (let i=0; i<13; i++) {
      const a = i*tau/13+e.ph1;
      const L = filaments*(.88+.13*Math.cos(i*4+e.ph1));
      const u = L*Math.cos(a), v = L*Math.sin(a);
      B.stroke([p(0,0),p(u*.67,v*.45),p(u,v)],core,.018*R);
      dot(u,v,.042,pollen);
    }
  }
  // Golden-angle disc florets.
  const n = R > 20 ? 21 : 9;
  for (let i=0; i<n; i++) {
    const a = i*2.39996+e.ph1, r = radius*.83*Math.sqrt(i/n);
    dot(r*Math.cos(a),r*Math.sin(a),radius*.125,pollen);
  }
}

function radial(f) {
  const { e,base,accent,open,p,B,R } = f;
  const cherry = e.t === 'sakura', poppy = e.t === 'poppy';
  const star = e.t === 'aster', moon = e.t === 'moonflower';
  const iris = e.t === 'iris', lily = e.t === 'lily';
  const count = cherry || moon ? 5 : poppy ? 4 : iris ? 6 : lily ? 12 : star ? 17 : 13;
  const style = cherry ? 'cleft' : poppy ? 'silk' : star || lily ? 'point' : 'round';
  const spread = cherry ? .62 : poppy ? .97 : moon ? .88 : iris ? .44 : star ? .19 : lily ? .26 : .204;
  const rays = star || lily ? 2 : 1;
  for (let row=0; row<rays; row++) {
    const n = row ? count-3 : count;
    for (let i=0; i<n; i++) {
      const a = (i + row*.5)*tau/n + e.ph1;
      const length = (row ? .73 : 1) * (.965 + .064*Math.cos(i*13.4+e.ph1));
      const colour = iris && i%2 ? accent : row ? mix(base,cream,.32) : base;
      const bend = moon ? .64 : .18*Math.sin(i*4+e.ph1) + e.curl*.09;
      petal(f,a,length,spread*(.57+.43*open),colour,style,bend);
    }
  }
  if (cherry) centre(f,.105,mix(base,plum,.6),accent,.42*open);
  else if (poppy) centre(f,.24,plum,accent,.41*open);
  else if (moon) {
    for (let i=0; i<5; i++) {
      const a = e.ph1+i*tau/5;
      B.stroke([p(0,0),p(.42*Math.cos(a),.42*Math.sin(a)),p(.91*Math.cos(a+.48),.91*Math.sin(a+.48))],cream,.038*R);
    }
    centre(f,.16,accent,cream);
  } else centre(f,star ? .205 : .26,accent,star ? cream : mix(accent,plum,.54), iris || lily ? .34 : 0);
}

function cup(f) {
  const { e,base,accent,p,B,R,dot,open } = f;
  const lotus = e.t === 'lotus';
  const baseY = lotus ? .43 : .36;
  const width = lotus ? .36 : .26;
  for (let row=0; row<2; row++) {
    const n = row ? 5 : 7;
    for (let i=0; i<n; i++) {
      const u = (i/(n-1)-.5)*2;
      const a = -Math.PI*.5 + u*(.61+.72*open)*(row ? .8 : 1);
      const col = mix(base,row ? cream : plum,row ? .23 : .14);
      petal(f,a,(row ? .9 : 1.34)-.26*Math.abs(u),width,col,'point',-.31*u,[0,baseY]);
    }
    if (!row) {
      for (let i=-3; i<=3; i++) {
        const x = .085*i, y = -.3-.09*Math.cos(i*1.8);
        B.stroke([p(0,.3),p(x,y)],accent,R*.037);
        dot(x,y,.054,accent);
      }
    }
  }
  for (const d of [-1,1]) {
    petal(f,-Math.PI*.5 + d*1.56,.95,width*.8,base,'point',-.62*d,[0,baseY]);
  }
}

function pendant(f) {
  const { e,p,B,base,accent,R,dot,C } = f;
  if (e.t === 'cattail') {
    B.stroke([p(0,.28),p(0,-1.1)],C.blue,.087*R);
    B.stroke([p(0,.16),p(0,-.83)],base,R*.48);
    B.stroke([p(-.12,.1),p(-.12,-.73)],mix(base,cream,.48),R*.062);
    return;
  }
  if (e.t === 'bud') {
    petal(f,-1.6,1.28,.54,base,'round',.13,[0,.43]);
    for (const d of [-1,1]) petal(f,-1.57+d*.45,.9,.22,C.blue,'point',d*.23,[0,.58]);
    return;
  }
  const bell = e.t === 'bell';
  const tip = bell ? .58 : 1;
  for (let i=-2; i<=2; i++) {
    const x = i*.31;
    const col = mix(base, i < 0 ? cream : plum,Math.abs(i)*.12);
    B.fill([p(0,-.78),p(x-.45,-.5),p(x-.39,.27),p(bell ? x-.26 : 0,tip),
      p(bell ? x : 0,tip-.16),p(bell ? x+.2 : 0,tip),p(x+.33,.26),p(x+.36,-.43)],col);
    B.stroke([p(0,-.71),p(x,-.42),p(x,.21),p(bell ? x : 0,tip-.1)],mix(col,cream,.42),R*.026);
  }
  if (bell) for (const d of [-1,0,1]) {
    B.stroke([p(0,.32),p(.19*d,.82)],accent,R*.031);
    dot(.19*d,.82,.057,accent);
  }
}

// Return false for a registered extension without a v2 drawing.
export function drawFlower(B, { x,y,R,rot,e,age,tl }, C, stable = false) {
  const kind = e.t;
  const draw = kind === 'rose' ? rose
    : ['cactus','cactusFlower','lotus'].includes(kind) ? cup
    : ['bell','cattail','lantern','bud'].includes(kind) ? pendant
    : ['sakura','aster','daisy','poppy','moonflower','lily','iris'].includes(kind) ? radial : null;
  if (!draw) return false;
  const open = smooth(age/610);
  const size = R*smooth(age/430);
  if (size < .35) return true;
  // Only fully open, full-size blooms can be reused. Keep growth, withering,
  // temporary flowers and all export paths procedural at the requested time.
  if (B.motifs && stable && open === 1 &&
      B.motifs.stamp(e,x,y,rot,1.7*R*Math.max(1,e.spread || 1),pen =>
        drawFlower(pen,{x:0,y:0,R,rot:0,e,age,tl:null},C),tl,.18*R)) return true;
  const T = makeBloomTransform(x,y,size,rot + e.curl*.19*(1-open),tl);
  const p = (u,v) => T(u*size*(.44+.56*open)*(e.spread ?? 1),v*size*e.tilt,.18);
  const alt = kind === 'daisy' || kind === 'lantern' ? !e.alt : e.alt;
  const swap = C.accent && alt && !['rose','sakura','bud','poppy'].includes(kind);
  const base = mix(swap ? C.accent : C.red,e.tone < 0 ? plum : cream,Math.abs(e.tone)*.32);
  const accent = swap ? C.red : C.accent || C.line;
  const dot = (u,v,r,col) => {
    const ring = B.immediate ? dotShape : points(10);
    for (let i=0; i<10; i++) {
      const q = p(u+r*Math.cos(i*tau/10),v+r*Math.sin(i*tau/10));
      ring[i][0] = q[0];
      ring[i][1] = q[1];
    }
    B.fill(ring,col);
  };
  if (C.halo && B.effects !== 0) {
    // Small concentric glazes keep the glow vector-based in SVG too.
    for (let i=0; i<8; i += B.effects === 1 ? 2 : 1) {
      dot(0,0,1.55-.093*i,mix(C.vein,base,.018 + .22*(i/7)**2));
    }
  }
  draw({B,e,p,R:size,C,base,accent,open,dot});
  return true;
}
