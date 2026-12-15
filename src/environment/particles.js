import { h } from '../core/rng.js';

export function drawPetalShape(B, x, y, s, rot, col) {
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const T = (lx, ly) => [x + (lx * cr - ly * sr) * s, y + (lx * sr + ly * cr) * s];
  B.fill([T(0, -0.55), T(-0.42, -0.1), T(-0.28, 0.55), T(0, 0.36), T(0.28, 0.55), T(0.42, -0.1)], col);
}

/**
 * Interactive particle system supporting Night Bloom spores, Sakura petals, and Studio motes.
 */
export class ParticleSystem {
  constructor(mode) {
    this.mode = mode; // 'none' | 'spores' | 'petals' | 'motes'
    this.items = [];
  }

  setMode(mode) {
    this.mode = mode;
    this.items = [];
  }

  clear() {
    this.items = [];
  }

  emit({ x, y, count, S, now, rand, studioParticleMode = 'none' }) {
    if (this.mode === 'none') return;
    if (this.mode === 'spores') {
      for (let i = 0; i < count; i++) {
        if (this.items.length >= 90) this.items.shift();
        const ang = -Math.PI / 2 + (rand() - 0.5) * 1.9;
        const spd = 0.018 + rand() * 0.045;
        this.items.push({
          x: x + (rand() - 0.5) * S * 0.45,
          y: y + (rand() - 0.5) * S * 0.45,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.015,
          r: Math.max(1.5, S * (0.012 + rand() * 0.016)),
          t0: now,
          life: 2400 + rand() * 2200,
          ph: rand() * 6.28,
          alt: rand() < 0.45
        });
      }
    } else if (this.mode === 'petals') {
      for (let i = 0; i < count; i++) {
        if (this.items.length >= 85) this.items.shift();
        this.items.push({
          x: x + (rand() - 0.5) * S * 0.45,
          y: y + (rand() - 0.5) * S * 0.3,
          vx: (rand() - 0.25) * 0.055,
          vy: 0.028 + rand() * 0.04,
          sz: Math.max(4, S * (0.036 + rand() * 0.028)),
          rot: rand() * 6.28,
          spin: (rand() - 0.5) * 0.003,
          ph: rand() * 6.28,
          alt: rand() < 0.45
        });
      }
    } else if (this.mode === 'motes') {
      if (studioParticleMode === 'none') return;
      const isPetal = studioParticleMode === 'petals';
      for (let i = 0; i < count; i++) {
        if (this.items.length >= 85) this.items.shift();
        this.items.push({
          x: x + (rand() - 0.5) * S * 0.45,
          y: y + (rand() - 0.5) * S * 0.35,
          vx: (rand() - 0.35) * 0.045,
          vy: isPetal ? 0.025 + rand() * 0.035 : -0.025 - rand() * 0.03,
          sz: Math.max(3, S * (isPetal ? 0.035 : 0.015)),
          rot: rand() * 6.28,
          spin: (rand() - 0.5) * 0.003,
          ph: rand() * 6.28,
          t0: now,
          life: isPetal ? 5000 : 2800,
          alt: rand() < 0.45
        });
      }
    }
  }

  updateAndDraw(B, now, dt, C, { width, height, pointerPos, studioParticleMode = 'none' }) {
    if (!this.items.length || this.mode === 'none') return;

    if (this.mode === 'spores') {
      this.items = this.items.filter(sp => {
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
      this.items = this.items.filter(pt => {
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
      this.items = this.items.filter(m => {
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
    for (let i = 0; i < 14; i++) {
      const sx = (0.1 + 0.8 * h(i * 19.3)) * 1080 + Math.sin(phLoop + i) * 18;
      const sy = (((h(i * 7.7) - tt / poster.T) % 1) + 1) % 1 * 900 + 90;
      const sr = 3.5 * (0.5 + 0.5 * Math.sin(phLoop * 2 + i));
      B.fill([[sx, sy - sr], [sx + sr, sy], [sx, sy + sr], [sx - sr, sy]], i % 2 ? C.red : C.accent);
    }
  } else if (mode === 'petals') {
    if (poster.preset === 'breathe' || poster.preset === 'wind' || poster.preset === 'visit') {
      const u = tt / poster.T;
      const phL = u * Math.PI * 2;
      for (let i = 0; i < 16; i++) {
        const py = ((h(i * 11.1) + u) % 1) * 1160 - 40;
        const px = ((h(i * 5.7) + u * 0.35) % 1) * 1160 - 40 + Math.sin(phL + i * 1.4) * 32;
        drawPetalShape(B, px, py, Math.max(8, poster.S * 0.052), phL + i * 1.7, i % 2 ? C.accent : C.red);
      }
    }
  }
}
