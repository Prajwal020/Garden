import { points, strokeRange } from '../render/path.js';
import { mix } from '../render/ink.js';
import { makeBloomTransform } from './stems.js';

const relief = [];
const bladeEdge = points(12);
const midrib = points(4);
const vein = points(3);

export function shadeStem(B, P, from, to, width, e, scene, layer) {
  const { C, theme } = scene;
  const cactus = theme.stem.style === 'desert';
  const widthAt = u => width*(cactus ? 1.56-u*.29 : .98-u*.51);
  const ink = mix(C.blue, C.vein, (layer ? .08 : .22) + e.tone*.11);
  // Short overlapping strokes taper the stem from root to node.
  const steps = Math.ceil((to-from)*5);
  for (let i=0; i<steps; i++) {
    const u = from + (to-from)*i/steps;
    strokeRange(B,P,u,from+(to-from)*(i+1)/steps,ink,widthAt(u));
  }
  if (width > 1.7 && B.effects !== 0) {
    const ridge = B.immediate ? (relief[P.length] ??= points(P.length)) : points(P.length);
    for (let i=0; i<P.length; i++) {
      ridge[i][0] = P[i][0]-widthAt(i/(P.length-1))*.19;
      ridge[i][1] = P[i][1]-width*.1;
    }
    strokeRange(B,ridge,from,to,mix(ink,'#fff6cf',cactus ? .48 : .31),width*(cactus ? .16 : .12));
    if (cactus && (B.effects ?? 2) > 1) {
      const shadow = B.immediate ? ridge : points(P.length);
      for (let i=0; i<P.length; i++) {
        shadow[i][0] = P[i][0]+width*.32;
        shadow[i][1] = P[i][1];
      }
      strokeRange(B,shadow,from,to,mix(ink,'#10191a',.35),width*.15);
    }
  }
}

export function blade(B, x, y, a, length, e, C, width) {
  if (length < .6) return;
  const ca = Math.cos(a), sa = Math.sin(a);
  const point = (out,t,s=0) => {
    const d = Math.sin(t*Math.PI);
    const offset = d*(e.bend*.15 + s*width*(1.13-.39*t));
    out[0] = x+length*(t*ca-offset*sa);
    out[1] = y+length*(t*sa+offset*ca);
  };
  const ink = mix(e.foliage || C.blue, e.tone > 0 ? '#fff4bc' : '#142931', Math.abs(e.tone)*.48);
  const lit = mix(ink,'#fff9d3',.32);
  const shade = mix(ink,C.vein,.29);
  for (let side=-1; side<=1; side+=2) {
    const edge = B.immediate ? bladeEdge : points(12);
    point(edge[0],0);
    edge[1] = edge[11] = edge[0];
    point(edge[2],.15,side);
    point(edge[3],.37,side);
    point(edge[4],.56,side);
    point(edge[5],.76,side*.83);
    point(edge[6],1);
    edge[7] = edge[6];
    point(edge[8],.75);
    point(edge[9],.44);
    point(edge[10],.2);
    B.fill(edge, side*(sa-ca) > 0 ? ink : shade);
  }
  if (length < 6) return;
  const mid = B.immediate ? midrib : points(4);
  point(mid[0],0);
  point(mid[1],.29);
  point(mid[2],.54);
  point(mid[3],.89);
  B.stroke(mid,lit,length*.025);
  if (length > 18) {
    for (let i=0; i<3; i++) {
      const t = .16 + .16*i;
      for (let side=-1; side<=1; side+=2) {
        const line = B.immediate ? vein : points(3);
        point(line[0],t);
        point(line[1],t+.09,side*.47);
        point(line[2],t+.17,side*.79);
        B.stroke(line,lit,length*.011);
      }
    }
  }
}

export function succulent(B, x, y, R, angle, e, C) {
  if (R < .6) return;
  const T = makeBloomTransform(x,y,R,angle,null);
  const p = (u,v) => T(u*R,v*R);
  const ink = mix(C.blue,'#f5df99',.12+e.tone*.2);
  const shade = mix(ink,'#142733',.45);
  const light = mix(ink,'#fffbb8',.53);
  if (e.t === 'agave') {
    for (const j of [-3,3,-2,2,-1,1,0]) {
      const a = j*.41 + e.curl*.05, L = 1.42-Math.abs(j)*.16;
      const at = (u,s) => p(u*L*Math.sin(a)+s*Math.cos(a), -u*L*Math.cos(a)+s*Math.sin(a));
      const tip = at(1,0);
      for (const side of [-1,1]) {
        B.fill([p(0,0),at(.27,side*.21),at(.71,side*.085),tip,tip,at(.35,0)],side === 1 ? shade : ink);
      }
      B.stroke([p(0,0),at(.68,-.025),tip],light,.026*R);
    }
    return;
  }
  const oval = Array.from({length:24},(_,i) => {
    const t = Math.PI*i/12;
    return p(Math.cos(t)*(.66-.07*Math.sin(t)),Math.sin(t)*1.03);
  });
  B.fill(oval,shade);
  B.fill(oval.map(([u,v]) => [x+(u-x)*.85-R*.065,y+(v-y)*.96-R*.036]),ink);
  B.stroke(oval.slice(11,18),light,R*.034);
  if (R > 5) for (let i=-2; i<=2; i++) {
    const n = i%2 ? 3 : 2;
    for (let j=0; j<n; j++) {
      const u = (j-(n-1)*.5)*.35, v = i*.32;
      B.stroke([p(u-.04,v-.055),p(u,v+.05),p(u+.072,v-.07)],C.line,.032*R);
    }
  }
}
