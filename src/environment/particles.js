import { h } from '../core/rng.js';
import { points } from '../render/path.js';

const petalShape = points(6);

export function drawPetalShape(B, x, y, s, rot, col) {
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const pts = B.immediate ? petalShape : points(6);
  const set = (i, lx, ly) => {
    pts[i][0] = x + (lx * cr - ly * sr) * s;
    pts[i][1] = y + (lx * sr + ly * cr) * s;
  };
  set(0, 0, -0.55);
  set(1, -0.42, -0.1);
  set(2, -0.28, 0.55);
  set(3, 0, 0.36);
  set(4, 0.28, 0.55);
  set(5, 0.42, -0.1);
  B.fill(pts, col);
}

/**
 * Interactive particle system supporting Night Bloom spores, Sakura petals, and Studio motes.
 */
export class ParticleSystem {
  constructor(mode) {
    this.mode = mode; // 'none' | 'spores' | 'petals' | 'motes'
    this.items = [];
    this.pool = [];
    this.scale = 1;
  }

  setMode(mode) {
    this.clear();
    this.mode = mode;
  }

  clear() {
    while (this.items.length) this.pool.push(this.items.pop());
  }

  setScale(scale) {
    this.scale = scale;
    const count = Math.round((this.mode === 'spores' ? 90 : 85) * scale);
    while (this.items.length > count) this.pool.push(this.items.shift());
  }

  take(limit) {
    if (this.items.length >= Math.round(limit*this.scale)) return this.items.shift();
    return this.pool.pop() || {};
  }

  retain(draw) {
    let end = 0;
    for (let i=0; i<this.items.length; i++) {
      const item = this.items[i];
      if (draw(item)) this.items[end++] = item;
      else this.pool.push(item);
    }
    this.items.length = end;
  }

  emit({ x, y, count, S, now, rand, studioParticleMode = 'none' }) {
    if (this.mode === 'none') return;
    if (this.mode === 'spores') {
      for (let i = 0; i < count; i++) {
        const item = this.take(90);
        const ang = -Math.PI / 2 + (rand() - 0.5) * 1.9;
        const spd = 0.018 + rand() * 0.045;
        item.x = x + (rand() - 0.5) * S * 0.45;
        item.y = y + (rand() - 0.5) * S * 0.45;
        item.vx = Math.cos(ang) * spd;
        item.vy = Math.sin(ang) * spd - 0.015;
        item.r = Math.max(1.5, S * (0.012 + rand() * 0.016));
        item.t0 = now;
        item.life = 2400 + rand() * 2200;
        item.ph = rand() * 6.28;
        item.alt = rand() < 0.45;
        this.items.push(item);
      }
    } else if (this.mode === 'petals') {
      for (let i = 0; i < count; i++) {
        const item = this.take(85);
        item.x = x + (rand() - 0.5) * S * 0.45;
        item.y = y + (rand() - 0.5) * S * 0.3;
        item.vx = (rand() - 0.25) * 0.055;
        item.vy = 0.028 + rand() * 0.04;
        item.sz = Math.max(4, S * (0.036 + rand() * 0.028));
        item.rot = rand() * 6.28;
        item.spin = (rand() - 0.5) * 0.003;
        item.ph = rand() * 6.28;
        item.alt = rand() < 0.45;
        this.items.push(item);
      }
    } else if (this.mode === 'motes') {
      if (studioParticleMode === 'none') return;
      const isPetal = studioParticleMode === 'petals';
      for (let i = 0; i < count; i++) {
        const item = this.take(85);
        item.x = x + (rand() - 0.5) * S * 0.45;
        item.y = y + (rand() - 0.5) * S * 0.35;
        item.vx = (rand() - 0.35) * 0.045;
        item.vy = isPetal ? 0.025 + rand() * 0.035 : -0.025 - rand() * 0.03;
        item.sz = Math.max(3, S * (isPetal ? 0.035 : 0.015));
        item.rot = rand() * 6.28;
        item.spin = (rand() - 0.5) * 0.003;
        item.ph = rand() * 6.28;
        item.t0 = now;
        item.life = isPetal ? 5000 : 2800;
        item.alt = rand() < 0.45;
        this.items.push(item);
      }
    }
  }

  updateAndDraw(B, now, dt, C, { width, height, pointerPos, studioParticleMode = 'none' }) {
    if (!this.items.length || this.mode === 'none') return;

    if (this.mode === 'spores') {
      this.retain(sp => {
        const age = now - sp.t0;
        if (age >= sp.life) return false;
        const u = age / sp.life;
        if (pointerPos) {
          const dx = pointerPos[0] - sp.x;
          const dy = pointerPos[1] - sp.y;
          const d = Math.hypot(dx, dy);
          if (d < 220 && d > 8) {
            sp.vx += (dx / d) * 0.00018 * dt;
            sp.vy += (dy / d) * 0.00018 * dt;
          }
        }
        sp.x += sp.vx * dt + Math.sin(now / 600 + sp.ph) * 0.35;
        sp.y += sp.vy * dt;
        sp.vx *= 0.99;
        sp.vy *= 0.992;
        const fade = u < 0.15 ? u / 0.15 : 1 - Math.pow((u - 0.15) / 0.85, 2);
        const r = sp.r * Math.max(0.05, fade);
        const col = sp.alt ? C.accent : C.red;
        B.fill([[sp.x, sp.y - r], [sp.x + r, sp.y], [sp.x, sp.y + r], [sp.x - r, sp.y]], col);
        return true;
      });
    } else if (this.mode === 'petals') {
      const H = height || 800;
      const W = width || 1200;
      this.retain(pt => {
        const sway = Math.sin(now / 520 + pt.ph) * 0.032;
        pt.x += (pt.vx + sway) * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.spin * dt;
        if (pt.y > H + 40 || pt.x > W + 60 || pt.x < -60) return false;
        drawPetalShape(B, pt.x, pt.y, pt.sz, pt.rot, pt.alt ? C.accent : C.red);
        return true;
      });
    } else if (this.mode === 'motes') {
      if (studioParticleMode === 'none') return;
      const isPetal = studioParticleMode === 'petals';
      const H = height || 800;
      const W = width || 1200;
      this.retain(m => {
        const age = now - m.t0;
        if (!isPetal && age >= m.life) return false;
        m.x += (m.vx + Math.sin(now / 520 + m.ph) * 0.025) * dt;
        m.y += m.vy * dt;
        m.rot += m.spin * dt;
        if (m.y > H + 40 || m.y < -60 || m.x < -60 || m.x > W + 60) return false;
        const col = m.alt ? C.accent : C.red;
        if (isPetal) {
          drawPetalShape(B, m.x, m.y, m.sz, m.rot, col);
        } else {
          const u = age / m.life;
          const r = m.sz * Math.max(0.1, 1 - u * u);
          B.fill([[m.x, m.y - r], [m.x + r, m.y], [m.x, m.y + r], [m.x - r, m.y]], col);
        }
        return true;
      });
    }
  }
}

/** Deterministic looping ambient particles used in 1080x1080 Poster exports. */
export function drawPosterAmbience(mode, B, tt, poster, C) {
  if (mode === 'spores') {
    const phLoop = (tt / poster.T) * Math.PI * 2;
    for (let i = 0; i < Math.round(14 * (B.particles ?? 1)); i++) {
      const sx = (0.1 + 0.8 * h(i * 19.3)) * 1080 + Math.sin(phLoop + i) * 18;
      const sy = (((h(i * 7.7) - tt / poster.T) % 1) + 1) % 1 * 900 + 90;
      const sr = 3.5 * (0.5 + 0.5 * Math.sin(phLoop * 2 + i));
      B.fill([[sx, sy - sr], [sx + sr, sy], [sx, sy + sr], [sx - sr, sy]], i % 2 ? C.red : C.accent);
    }
  } else if (mode === 'petals') {
    if (poster.preset === 'breathe' || poster.preset === 'wind' || poster.preset === 'visit') {
      const u = tt / poster.T;
      const phL = u * Math.PI * 2;
      for (let i = 0; i < Math.round(16 * (B.particles ?? 1)); i++) {
        const py = ((h(i * 11.1) + u) % 1) * 1160 - 40;
        const px = ((h(i * 5.7) + u * 0.35) % 1) * 1160 - 40 + Math.sin(phL + i * 1.4) * 32;
        drawPetalShape(B, px, py, Math.max(8, poster.S * 0.052), phL + i * 1.7, i % 2 ? C.accent : C.red);
      }
    }
  }
}
