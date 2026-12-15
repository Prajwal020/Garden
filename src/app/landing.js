import { createClock } from '../core/clock.js';
import { createLoop } from '../core/loop.js';
import { emitPath } from '../render/path.js';

function drawPath(g, pts, closed) {
  g.beginPath();
  emitPath(g, pts, closed);
}
function fillPoly(g, pts, col) {
  drawPath(g, pts, true);
  g.fillStyle = col;
  g.fill();
}
function strokeLine(g, pts, col, w) {
  drawPath(g, pts, false);
  g.strokeStyle = col;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke();
}

function drawLeaf(g, bx, by, ang, L, bend, col, veinCol) {
  const ca = Math.cos(ang), sa = Math.sin(ang), px = -sa, py = ca;
  const ax = u => {
    const b = Math.sin(Math.PI * u) * bend * 0.15 * L;
    return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
  };
  const hw = u => L * 0.18 * Math.sin(Math.PI * Math.pow(u, 0.8));
  const s1 = [], s2 = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, c = ax(u), w = hw(u);
    s1.push([c[0] + px * w, c[1] + py * w]);
    s2.push([c[0] - px * w, c[1] - py * w]);
  }
  fillPoly(g, [ax(0), ...s1.slice(1, 10), ax(1), ax(1), ...s2.slice(1, 10).reverse(), ax(0)], col);
  const v = [];
  for (let i = 0; i <= 6; i++) v.push(ax(0.1 + 0.72 * i / 6));
  strokeLine(g, v, veinCol, Math.max(0.8, L * 0.03));
}
function drawPad(g, cx, cy, R, notchAng, col, veinCol) {
  const pts = [[cx, cy]], gap = 0.44;
  for (let i = 0; i <= 20; i++) {
    const th = notchAng + gap / 2 + (Math.PI * 2 - gap) * (i / 20);
    const rr = R * (0.95 + 0.04 * Math.sin(th * 4));
    pts.push([cx + Math.cos(th) * rr, cy + Math.sin(th) * rr * 0.68]);
  }
  fillPoly(g, pts, col);
  for (let k = 0; k < 5; k++) {
    const th = notchAng + gap * 0.8 + (Math.PI * 2 - gap * 1.6) * (k / 4);
    strokeLine(g, [[cx, cy], [cx + Math.cos(th) * R * 0.72, cy + Math.sin(th) * R * 0.72 * 0.68]], veinCol, Math.max(0.7, R * 0.04));
  }
}
function drawRose(g, cx, cy, R, rot, col = '#FF1400', line = '#FFB4A8') {
  const cr = Math.cos(rot), sr = Math.sin(rot), T = (x, y) => [cx + (x * cr - y * sr), cy + (x * sr + y * cr)];
  [
    [0, -0.34, 0.56, 0.54, 0],
    [-0.48, -0.05, 0.58, 0.58, -0.35],
    [0.5, -0.05, 0.58, 0.58, 0.35],
    [-0.4, 0.28, 0.6, 0.46, 0.2],
    [0.45, 0.28, 0.6, 0.46, -0.2],
    [0.04, 0.4, 0.54, 0.36, 0]
  ].forEach((q, idx) => {
    const ca = Math.cos(q[4]), sa = Math.sin(q[4]), pts = [];
    for (let k = 0; k < 22; k++) {
      const th = (k / 22) * Math.PI * 2;
      const rr = 1 + 0.08 * Math.sin(3 * th + idx);
      const lx = Math.cos(th) * q[2] * rr, ly = Math.sin(th) * q[3] * rr;
      pts.push(T((q[0] + lx * ca - ly * sa) * R, (q[1] + lx * sa + ly * ca) * R));
    }
    fillPoly(g, pts, col);
  });
  const sp = [];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60, th = 0.8 + u * 2.1 * Math.PI * 2, rr = R * (0.08 + 0.54 * u);
    sp.push(T(Math.cos(th) * rr * 1.05, Math.sin(th) * rr * 0.72 - 0.1 * R));
  }
  strokeLine(g, sp, line, Math.max(1, R * 0.048));
}
function drawPoppy(g, cx, cy, R, rot) {
  const cr = Math.cos(rot), sr = Math.sin(rot), T = (x, y) => [cx + (x * cr - y * sr), cy + (x * sr + y * cr)];
  [
    [0, -0.32, 0.62, 0.5, 0],
    [-0.42, -0.02, 0.54, 0.56, -0.32],
    [0.42, -0.02, 0.54, 0.56, 0.32],
    [0, 0.26, 0.64, 0.44, 0]
  ].forEach((q, idx) => {
    const ca = Math.cos(q[4]), sa = Math.sin(q[4]), pts = [];
    for (let k = 0; k < 24; k++) {
      const th = (k / 24) * Math.PI * 2;
      const rf = 1 + 0.1 * Math.sin(4 * th + idx * 1.4);
      const lx = Math.cos(th) * q[2] * rf, ly = Math.sin(th) * q[3] * rf;
      pts.push(T((q[0] + lx * ca - ly * sa) * R, (q[1] + lx * sa + ly * ca) * R));
    }
    fillPoly(g, pts, '#E04D2E');
  });
  const pod = [];
  for (let k = 0; k < 14; k++) {
    const th = (k / 14) * Math.PI * 2;
    pod.push(T(Math.cos(th) * R * 0.23, Math.sin(th) * R * 0.2 - 0.04 * R));
  }
  fillPoly(g, pod, '#1F241E');
  for (let i = 0; i < 8; i++) {
    const th = (i / 8) * Math.PI * 2;
    strokeLine(
      g,
      [T(Math.cos(th) * R * 0.12, Math.sin(th) * R * 0.1 - 0.04 * R), T(Math.cos(th) * R * 0.34, Math.sin(th) * R * 0.29 - 0.04 * R)],
      '#EEA727',
      Math.max(0.9, R * 0.04)
    );
  }
}
function drawDaisy(g, cx, cy, R, rot, pCol = '#EEA727', cCol = '#E04D2E', count = 11, wid = 0.2) {
  const cr = Math.cos(rot), sr = Math.sin(rot), T = (x, y) => [cx + (x * cr - y * sr), cy + (x * sr + y * cr)];
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang), pts = [];
    for (let k = 0; k < 12; k++) {
      const th = (k / 12) * Math.PI * 2;
      const u = 0.5 + 0.5 * Math.cos(th);
      const lx = (0.18 + u * 0.82) * R;
      const ly = Math.sin(th) * R * wid * (0.45 + 0.55 * Math.sin(u * Math.PI * 0.85));
      pts.push(T(lx * ca - ly * sa, lx * sa + ly * ca));
    }
    fillPoly(g, pts, pCol);
  }
  const disc = [];
  for (let k = 0; k < 14; k++) {
    const th = (k / 14) * Math.PI * 2;
    disc.push(T(Math.cos(th) * R * 0.28, Math.sin(th) * R * 0.28));
  }
  fillPoly(g, disc, cCol);
}
function drawLotus(g, cx, cy, R, rot, col = '#FF7B89', podCol = '#FFD166', vein = '#FFE8C8') {
  const cr = Math.cos(rot), sr = Math.sin(rot), T = (x, y) => [cx + (x * cr - y * sr), cy + (x * sr + y * cr)];
  fillPoly(g, [T(-0.26 * R, -0.32 * R), T(0.26 * R, -0.32 * R), T(0.16 * R, 0.08 * R), T(-0.16 * R, 0.08 * R)], podCol);
  [[-0.78, 1.04, 0.34, false], [0.78, 1.04, 0.34, false], [-0.4, 1.16, 0.38, true], [0.4, 1.16, 0.38, true], [0, 1.22, 0.44, true]].forEach(([ang, len, wid, v]) => {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const P = (lx, ly) => T(lx * ca - ly * sa, 0.46 * R + (lx * sa + ly * ca));
    const l = len * R, w = wid * R;
    fillPoly(g, [P(0, 0), P(-w * 0.9, -l * 0.34), P(-w * 0.75, -l * 0.74), P(0, -l), P(w * 0.75, -l * 0.74), P(w * 0.9, -l * 0.34)], col);
    if (v) strokeLine(g, [P(0, -l * 0.16), P(0, -l * 0.84)], vein, Math.max(0.8, R * 0.036));
  });
}
function drawLily(g, cx, cy, R, rot) {
  const cr = Math.cos(rot), sr = Math.sin(rot), T = (x, y) => [cx + (x * cr - y * sr), cy + (x * sr + y * cr)];
  [[8, 0.2, 1.0, 0.24], [8, 0.2 + Math.PI / 8, 0.74, 0.19]].forEach(([cnt, ph, sl, sw]) => {
    for (let i = 0; i < cnt; i++) {
      const ang = ph + (i / cnt) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
      const P = (lx, ly) => T(lx * ca - ly * sa, (lx * sa + ly * ca) * 0.82);
      const l = R * sl, w = R * sw;
      fillPoly(g, [P(0.14 * l, 0), P(0.45 * l, -w), P(l, 0), P(0.45 * l, w)], '#FF7B89');
    }
  });
  const disc = [];
  for (let k = 0; k < 14; k++) {
    const th = (k / 14) * Math.PI * 2;
    disc.push(T(Math.cos(th) * R * 0.26, Math.sin(th) * R * 0.26 * 0.82));
  }
  fillPoly(g, disc, '#FFD166');
}
function drawSakura(g, cx, cy, R, rot, col = '#FFB7C5') {
  const cr = Math.cos(rot), sr = Math.sin(rot), T = (x, y) => [cx + (x * cr - y * sr), cy + (x * sr + y * cr)];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
    const P = (lx, ly) => T(lx * ca - ly * sa, lx * sa + ly * ca);
    const l = R * 1.05, w = R * 0.44;
    fillPoly(g, [P(0.1 * l, 0), P(0.42 * l, -w * 0.76), P(0.86 * l, -w * 0.85), P(l, -w * 0.3), P(0.84 * l, 0), P(l, w * 0.3), P(0.86 * l, w * 0.85), P(0.42 * l, w * 0.76)], col);
  }
  const eye = [];
  for (let k = 0; k < 12; k++) {
    const th = (k / 12) * Math.PI * 2;
    eye.push(T(Math.cos(th) * R * 0.18, Math.sin(th) * R * 0.18));
  }
  fillPoly(g, eye, '#D9386A');
}
function drawMoonflower(g, cx, cy, R, rot) {
  const cr = Math.cos(rot), sr = Math.sin(rot), T = (x, y) => [cx + (x * cr - y * sr), cy + (x * sr + y * cr)];
  const pts = [];
  for (let k = 0; k < 30; k++) {
    const th = (k / 30) * Math.PI * 2;
    const st = 0.72 + 0.34 * Math.pow(0.5 + 0.5 * Math.cos(5 * th), 0.75);
    pts.push(T(Math.cos(th) * R * st, Math.sin(th) * R * st));
  }
  fillPoly(g, pts, '#FF5C8A');
  for (let i = 0; i < 5; i++) {
    const th = (i / 5) * Math.PI * 2;
    strokeLine(g, [T(0, 0), T(Math.cos(th) * R * 0.96, Math.sin(th) * R * 0.96)], '#FFFFFF', Math.max(0.8, R * 0.04));
  }
}
function drawCactusPad(g, cx, cy, R, rot) {
  const cr = Math.cos(rot), sr = Math.sin(rot), T = (x, y) => [cx + (x * cr - y * sr), cy + (x * sr + y * cr)];
  const pts = [];
  for (let k = 0; k < 18; k++) {
    const th = (k / 18) * Math.PI * 2;
    pts.push(T(Math.cos(th) * 0.64 * R, Math.sin(th) * 0.96 * R));
  }
  fillPoly(g, pts, '#2B6A4F');
  [[-0.22, -0.3], [0.2, -0.2], [0, 0.2]].forEach(([ax, ay]) => {
    const bx = ax * R, by = ay * R;
    strokeLine(g, [T(bx - 0.1 * R, by - 0.08 * R), T(bx + 0.1 * R, by + 0.08 * R)], '#FFF8EC', Math.max(0.8, R * 0.035));
    strokeLine(g, [T(bx + 0.1 * R, by - 0.08 * R), T(bx - 0.1 * R, by + 0.08 * R)], '#FFF8EC', Math.max(0.8, R * 0.035));
  });
}
function drawCactusFlower(g, cx, cy, R, rot) {
  const cr = Math.cos(rot), sr = Math.sin(rot), T = (x, y) => [cx + (x * cr - y * sr), cy + (x * sr + y * cr)];
  [-0.85, -0.42, 0, 0.42, 0.85].forEach((ang, idx) => {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const P = (lx, ly) => T(lx * ca - ly * sa, 0.36 * R + (lx * sa + ly * ca));
    const l = R * (idx === 2 ? 1.15 : 0.98), w = R * 0.25;
    fillPoly(g, [P(0, 0), P(-w, -l * 0.55), P(0, -l), P(w, -l * 0.55)], idx % 2 === 0 ? '#E64827' : '#E89005');
  });
}

function vinePts(bx, by, tx, ty, sway, waveAmp) {
  const pts = [];
  for (let i = 0; i <= 18; i++) {
    const u = i / 18;
    pts.push([bx + (tx - bx) * u + Math.sin(u * Math.PI * 1.4) * waveAmp + sway * u * u, by + (ty - by) * u]);
  }
  return pts;
}

function drawSpecimen(c, now) {
  const { g, w, h, dpr, kind } = c;
  if (!w) return;
  c.hover += ((c.over ? 1 : 0) - c.hover) * 0.1;
  const t = now / 1000;
  const sway = Math.sin(t * 1.35 + c.kind.length) * (4 + 6 * c.hover) + c.mx * 15 * c.hover;
  const cx = w * 0.5;
  const base = h * 0.78;
  const S = Math.min(w * 0.34, h * 0.56);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);

  if (kind === 'rose') {
    const s1 = vinePts(cx - S * 0.08, base - S * 0.15, cx - S * 0.35, base - S * 0.96, sway, -10);
    const s2 = vinePts(cx + S * 0.12, base - S * 0.1, cx + S * 0.48, base - S * 0.72, sway * 0.85, 12);
    strokeLine(g, s1, '#3257FF', Math.max(2, S * 0.032));
    drawLeaf(g, s1[10][0], s1[10][1], -2.35, S * 0.28, 0.3, '#3257FF', '#000000');
    g.font = `700 ${S}px "Playfair Display", Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#FFFFFF';
    g.fillText('g', cx, base);
    strokeLine(g, s2, '#3257FF', Math.max(2, S * 0.03));
    drawLeaf(g, s2[9][0], s2[9][1], -0.45, S * 0.25, -0.35, '#3257FF', '#000000');
    drawRose(g, s1[s1.length - 1][0], s1[s1.length - 1][1], S * 0.28, -0.18 + sway * 0.008);
    drawRose(g, s2[s2.length - 1][0], s2[s2.length - 1][1], S * 0.19, 0.24 + sway * 0.008);
  } else if (kind === 'meadow') {
    const s1 = vinePts(cx - S * 0.24, base - S * 0.18, cx - S * 0.44, base - S * 0.92, sway * 0.9, -9);
    const s2 = vinePts(cx + S * 0.2, base - S * 0.12, cx + S * 0.56, base - S * 0.78, sway * 0.95, 11);
    strokeLine(g, s1, '#2D5A3C', Math.max(2, S * 0.03));
    drawLeaf(g, s1[9][0], s1[9][1], -2.4, S * 0.26, 0.25, '#2D5A3C', '#F6F1E6');
    g.font = `700 ${S}px "Fraunces", Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#1F241E';
    g.fillText('m', cx, base);
    strokeLine(g, s2, '#2D5A3C', Math.max(2, S * 0.028));
    drawLeaf(g, s2[10][0], s2[10][1], -0.4, S * 0.24, -0.3, '#2D5A3C', '#F6F1E6');
    drawPoppy(g, s1[s1.length - 1][0], s1[s1.length - 1][1], S * 0.26, -0.15 + sway * 0.007);
    drawDaisy(g, s2[s2.length - 1][0], s2[s2.length - 1][1], S * 0.24, 0.2 + sway * 0.009);
  } else if (kind === 'lotus') {
    const ry = base + S * 0.06, pulse = 1 + 0.05 * Math.sin(t * 1.4), rPts = [];
    for (let k = 0; k <= 16; k++) {
      const th = Math.PI * 0.08 + Math.PI * 0.84 * (k / 16);
      rPts.push([cx + Math.cos(th) * S * 0.72 * pulse, ry + Math.sin(th) * S * 0.16 * pulse]);
    }
    strokeLine(g, rPts, '#12353B', Math.max(1.2, S * 0.018));
    const s1 = vinePts(cx - S * 0.04, base - S * 0.15, cx - S * 0.36, base - S * 0.94, sway * 0.85, -8);
    const s2 = vinePts(cx + S * 0.12, base - S * 0.08, cx + S * 0.5, base - S * 0.68, sway * 0.9, 10);
    strokeLine(g, s1, '#2E9E7A', Math.max(2, S * 0.03));
    drawPad(g, cx - S * 0.56, base - S * 0.04, S * 0.23, 0.35, '#2E9E7A', '#091E22');
    g.font = `700 ${S}px "Cormorant Garamond", Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#F6F3EA';
    g.fillText('l', cx, base);
    strokeLine(g, s2, '#2E9E7A', Math.max(2, S * 0.028));
    drawPad(g, s2[7][0] + S * 0.18, s2[7][1] + S * 0.06, S * 0.17, 2.7, '#2E9E7A', '#091E22');
    drawLotus(g, s1[s1.length - 1][0], s1[s1.length - 1][1], S * 0.27, -0.08 + sway * 0.006);
    drawLily(g, s2[s2.length - 1][0], s2[s2.length - 1][1], S * 0.22, 0.16 + sway * 0.007);
  } else if (kind === 'night') {
    const s1 = vinePts(cx - S * 0.12, base - S * 0.2, cx - S * 0.44, base - S * 0.92, sway * 0.95, -9);
    const s2 = vinePts(cx + S * 0.16, base - S * 0.12, cx + S * 0.5, base - S * 0.74, sway * 0.85, 11);
    strokeLine(g, s1, '#22D3EE', Math.max(2, S * 0.028));
    g.font = `700 ${S * 0.92}px "Syne", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#F4F7FF';
    g.fillText('n', cx, base);
    strokeLine(g, s2, '#22D3EE', Math.max(2, S * 0.026));
    drawDaisy(g, s1[s1.length - 1][0], s1[s1.length - 1][1], S * 0.27, sway * 0.01, '#D8FF3E', '#FFFFFF', 14, 0.13);
    drawMoonflower(g, s2[s2.length - 1][0], s2[s2.length - 1][1], S * 0.22, 0.2 + sway * 0.01);
    for (let i = 0; i < 6; i++) {
      const sy = ((0.8 - (t * 0.18 + i * 0.17) % 0.8) + 0.1) * h;
      const sx = cx + Math.sin(t + i * 1.9) * S * 0.6;
      const r = 3;
      fillPoly(g, [[sx, sy - r], [sx + r, sy], [sx, sy + r], [sx - r, sy]], i % 2 ? '#D8FF3E' : '#FF5C8A');
    }
  } else if (kind === 'sakura') {
    const s1 = vinePts(cx - S * 0.1, base - S * 0.18, cx - S * 0.42, base - S * 0.92, sway * 0.8, -7);
    const s2 = vinePts(cx + S * 0.14, base - S * 0.15, cx + S * 0.52, base - S * 0.74, sway * 0.75, 8);
    strokeLine(g, s1, '#6E4E5A', Math.max(2.2, S * 0.036));
    g.font = `700 ${S}px "Bodoni Moda", Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#FAF4F6';
    g.fillText('S', cx, base);
    strokeLine(g, s2, '#6E4E5A', Math.max(2, S * 0.03));
    drawSakura(g, s1[s1.length - 1][0], s1[s1.length - 1][1], S * 0.25, sway * 0.008, '#FFB7C5');
    drawSakura(g, s2[s2.length - 1][0], s2[s2.length - 1][1], S * 0.2, 0.3 + sway * 0.008, '#FFE5ED');
    for (let i = 0; i < 5; i++) {
      const py = ((t * 0.22 + i * 0.21) % 1) * h;
      const px = cx + Math.sin(t * 1.6 + i * 2) * S * 0.65;
      const pr = 5.5, cr = Math.cos(t + i), sr = Math.sin(t + i);
      const P = (lx, ly) => [px + (lx * cr - ly * sr) * pr, py + (lx * sr + ly * cr) * pr];
      fillPoly(g, [P(0, -0.55), P(-0.42, -0.1), P(-0.28, 0.55), P(0, 0.36), P(0.28, 0.55), P(0.42, -0.1)], '#FFB7C5');
    }
  } else if (kind === 'desert') {
    const s1 = vinePts(cx - S * 0.22, base - S * 0.2, cx - S * 0.42, base - S * 0.9, sway * 0.4, -5);
    strokeLine(g, s1, '#2B6A4F', Math.max(4, S * 0.08));
    strokeLine(g, s1, '#F3E3C3', Math.max(1, S * 0.012));
    g.font = `700 ${S * 0.95}px "Space Grotesk", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#1D1712';
    g.fillText('D', cx, base);
    drawCactusPad(g, cx + S * 0.42, base - S * 0.45, S * 0.26, 0.35 + sway * 0.004);
    drawCactusFlower(g, cx + S * 0.52, base - S * 0.72, S * 0.2, 0.35 + sway * 0.004);
    drawCactusFlower(g, s1[s1.length - 1][0], s1[s1.length - 1][1], S * 0.22, -0.15 + sway * 0.004);
  } else {
    const s1 = vinePts(cx - S * 0.2, base - S * 0.14, cx - S * 0.48, base - S * 0.9, sway * 0.85, -10);
    const s2 = vinePts(cx + S * 0.18, base - S * 0.12, cx + S * 0.5, base - S * 0.82, sway * 0.9, 10);
    strokeLine(g, s1, '#3B82F6', Math.max(2, S * 0.03));
    strokeLine(g, s2, '#2E9E7A', Math.max(2, S * 0.03));
    g.font = `700 ${S}px "Fraunces", Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#FFFFFF';
    g.fillText('Aa', cx, base);
    drawRose(g, s1[s1.length - 1][0], s1[s1.length - 1][1], S * 0.25, -0.2 + sway * 0.008, '#FF4F38', '#FFD2C4');
    drawLotus(g, s2[s2.length - 1][0], s2[s2.length - 1][1], S * 0.25, 0.16 + sway * 0.008, '#FF7B89', '#FFD166', '#FFE8C8');
    drawSakura(g, cx + S * 0.02, base - S * 0.94, S * 0.18, sway * 0.01, '#FFB7C5');
  }
}

export function initLanding() {
  const clock = createClock();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [...document.querySelectorAll('.card')].map(el => {
    const cv = el.querySelector('canvas');
    cv.setAttribute('role','img');
    cv.setAttribute('aria-label', el.querySelector('h2').textContent + ' botanical lettering');
    const state = { el, cv, g: cv.getContext('2d'), kind: cv.dataset.specimen, hover: 0, mx: 0, my: 0, w: 0, h: 0, dpr: 1 };
    el.addEventListener('pointerenter', () => { state.over = !motion.matches; });
    el.addEventListener('pointerleave', () => { state.over = false; });
    el.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect();
      state.mx = (e.clientX - r.left) / (r.width || 1) - 0.5;
      state.my = (e.clientY - r.top) / (r.height || 1) - 0.5;
    });
    return state;
  });

  const renderAll = t => {
    const ts = t != null ? t : clock.now();
    for (const c of cards) {
      if (c.visible === false && !clock.isPaused()) continue;
      if (motion.matches) { c.hover = 0; c.over = false; }
      drawSpecimen(c, motion.matches ? 0 : ts);
    }
  };

  const resize = () => {
    const d = Math.min(2, window.devicePixelRatio || 1);
    for (const c of cards) {
      const r = c.cv.getBoundingClientRect();
      if (!r.width) continue;
      c.w = r.width;
      c.h = r.height;
      c.dpr = d;
      c.cv.width = Math.round(r.width * d);
      c.cv.height = Math.round(r.height * d);
    }
  };

  const onKeyDown = e => {
    if (e.metaKey || e.ctrlKey || e.altKey || !/^[1-7]$/.test(e.key)) return;
    const match = document.querySelector(`.card[data-key="${e.key}"]`);
    if (match) match.click();
  };
  window.addEventListener('keydown', onKeyDown);

  window.__tgIndex = { cards, frame: renderAll, resize };

  const loop = createLoop({
    clock, target: document.querySelector('.grid'), still: () => motion.matches,
    onFrame: () => renderAll(clock.now()),
    onResize: resize
  });
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = cards.find(c => c.cv === entry.target);
      card.visible = entry.isIntersecting;
    }
    loop.invalidate();
  });
  for (const card of cards) observer.observe(card.cv);
  motion.addEventListener('change',loop.invalidate);
  let closed = false;
  Promise.allSettled([...document.fonts].map(face =>
    document.fonts.load(face.weight + ' 100px ' + face.family)
  )).then(() => {
    if (closed) return;
    resize();
    loop.start();
  });

  return () => {
    closed = true;
    observer.disconnect();
    motion.removeEventListener('change',loop.invalidate);
    loop.stop();
    window.removeEventListener('keydown', onKeyDown);
  };
}
