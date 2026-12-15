import { at, bez } from './math.js';
import { createRng } from './rng.js';

// Variable-radius Poisson disks in page coordinates measured in em. Candidates
// come from the plant's support (shoots and leaf axils), not empty canvas.
export function diskField() {
  const cells = new Map();
  const side = .32;
  let largest = 0;
  return (x, y, radius) => {
    const reach = radius + largest;
    for (let i = Math.floor((x-reach)/side); i <= Math.floor((x+reach)/side); i++) {
      for (let j = Math.floor((y-reach)/side); j <= Math.floor((y+reach)/side); j++) {
        const group = cells.get(i + ',' + j);
        if (group?.some(p => (p.x-x)**2 + (p.y-y)**2 < (p.radius+radius)**2)) return false;
      }
    }
    const key = Math.floor(x/side) + ',' + Math.floor(y/side);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push({ x, y, radius });
    largest = Math.max(largest, radius);
    return true;
  };
}

function fork(stem, tip, id, rand) {
  // Leave at a shallow angle along the parent tangent, then bend towards the light.
  const u = .57 + rand()*.23;
  const [base, a] = at(stem.pts, u);
  const len = Math.hypot(tip[0]-base[0], tip[1]-base[1]);
  const lift = Math.min(.16, len*.32);
  const pts = bez(base,
    [base[0] + Math.cos(a)*lift, base[1] + Math.sin(a)*lift],
    [tip[0] + (rand()-.5)*lift, tip[1] + (tip[1] < base[1] ? lift : -lift)],
    tip, 16);
  return { t:'stem', id, pts, segs:[{u0:0,u1:1,layer:0}], w:stem.w*.64,
    d0:stem.d0 + stem.dur*u, dur:180 + 290*len };
}

export function growCanopy(scene, config, theme) {
  const { S, width, height } = scene;
  const accept = diskField();
  const desert = theme.stem.style === 'desert';
  const woody = theme.stem.style === 'branch';
  const growingLeaves = !desert && (!woody || theme.seasons[config.season].foliage);
  const density = (config.design?.leaves ?? 100)/100;
  const groups = [];
  let next = -10000000;
  for (const l of scene.letters) {
    if (l.ch === ' ') continue;
    const place = (x, y, r) => {
      const X = l.tx/S + x, Y = l.ty/S + y;
      if (X < r || X > width/S-r || Y < r || Y > height/S-r) return false;
      return accept(X,Y,r);
    };
    for (const key of ['els','endEls']) {
      if (!l[key]) continue;
      const output = [];
      let parent;
      const stems = [];
      for (const el of l[key]) {
        if (el.t === 'stem') {
          parent = el;
          stems.push(el);
          output.push(el);
        } else if (['padCactus','agave'].includes(el.t)) {
          // Jointed cactus segments need continuous contact along the axis.
          output.push(el);
          parent = null;
        } else if (el.t === 'leaf' || el.t === 'pad') {
          if (parent) groups.push({ leaf:el, output, place });
        } else {
          groups.push({ head:el, parent, output, place });
        }
      }
      l[key] = output;
      if (growingLeaves && !woody && density > 0) {
        for (const stem of stems) groups.push({ stem, output, place });
      }
    }
  }

  // Establish the dominant flowers before filling gaps with smaller foliage.
  for (const { head, parent, output, place } of groups) {
    if (!head) continue;
    const rand = createRng(config.seed, 'shoot:' + head.id);
    const r = head.R * Math.max(1,head.spread || 1);
    for (let i=0; i<24; i++) {
      const angle = rand()*Math.PI*2;
      const distance = i ? Math.sqrt(i/24) * (desert ? .15 : .54) : 0;
      const x = head.x + distance*Math.cos(angle);
      const y = head.y + distance*Math.sin(angle);
      // Prefer the upper and lower edges of the type over its counters.
      if (i < 18 && !desert && y > -.58 && y < -.03) continue;
      const disk = .78*r + .024;
      if (!place(x,y,disk)) continue;
      let d0 = head.d0;
      if (parent && !desert) {
        const tip = parent.pts.at(-1);
        if (Math.hypot(tip[0]-x,tip[1]-y) > .055) {
          const lateral = fork(parent,[x,y],next--,rand);
          output.push(lateral);
          d0 = Math.max(d0,lateral.d0 + lateral.dur*.82);
        }
      }
      output.push({ ...head, x, y, disk, d0, layer:1 });
      break;
    }
  }

  for (const { leaf, stem, output, place } of groups) {
    if (leaf) {
      if (leaf.t === 'leaf' && (!growingLeaves || !density)) continue;
      const r = leaf.L ? leaf.L*.29 : leaf.R*.67;
      const shift = leaf.L ? leaf.L*.56 : leaf.R*.55;
      if (place(leaf.x + shift*Math.cos(leaf.a), leaf.y + shift*Math.sin(leaf.a),r)) {
        output.push({ ...leaf, disk:r });
      }
    } else if (stem) {
      const rand = createRng(config.seed, 'axils:' + stem.id);
      const start = rand() < .5 ? 1 : -1;
      const count = Math.min(6,Math.floor(2.2*density*config.density + rand()));
      for (let j=0; j<count; j++) {
        const u = .25 + .62*(j + rand()*.75)/count;
        const [p,a] = at(stem.pts,u);
        const side = j%2 ? -start : start;
        const angle = a + side*(.57 + rand()*.65);
        const L = (.17 + rand()*.13)*(1.18-u*.52);
        if (!place(p[0]+Math.cos(angle)*L*.56,p[1]+Math.sin(angle)*L*.56,L*.29)) continue;
        output.push({ t:'leaf', id:next--, x:p[0], y:p[1], L, a:angle, bend:side*(.45+rand()*.45),
          layer:j%2, disk:L*.29, d0:stem.d0 + stem.dur*u });
      }
    }
  }

  for (const l of scene.letters) {
    for (const el of [...l.els, ...(l.endEls || []), ...(l.tend || [])]) {
      // V1 used intentional gaps where a stem wove through the lettering.
      // V2 outlines the type instead, so each stem can be continuous.
      if (el.t === 'stem') el.segs = [{u0:0,u1:1,layer:0}];
      const rand = createRng(config.seed, 'petals:' + el.id);
      el.tone = rand()-.5;
      el.curl = rand()*2-1;
      el.tilt = .76 + rand()*.24;
    }
  }
  scene.genVersion = 2;
  return scene;
}
