import { mulberry32 } from '../core/rng.js';
import { drawFlower } from '../botanicals/flowers-v2.js';
import { eo } from '../core/math.js';
import { speciesRegistry } from '../core/registry.js';

// Temporary blooms grow independently of the letters and never enter Poster.
export class Planting {
  constructor(theme) {
    this.theme = theme;
    this.blooms = [];
    this.lastPlant = 0;
  }

  tap(x, y, now, width, height, rand) {
    const prev = this.lastTap;
    this.lastTap = { x, y, now };
    if (!prev || now - prev.now >= 340 || Math.hypot(x - prev.x, y - prev.y) >= 40 ||
        now - this.lastPlant <= 1800) return;
    this.lastPlant = now;
    this.lastTap = null;
    return {
      x: Math.round(x / width * 1000) / 1000,
      y: Math.round(y / height * 1000) / 1000,
      s: Math.floor(rand() * 1e6)
    };
  }

  add(point, now, species) {
    if (!Number.isFinite(point?.x) || !Number.isFinite(point.y)) return;
    const r = mulberry32((point.s | 0) || 1);
    const { pick, rotation, turns, petals, alt } = this.theme.planting;
    const kind = pick(r, species);
    const rot = (r() - 0.5) * rotation;
    const e = { ph1: r() * 6.283, ph2: r() * 6.283 };
    if (turns) e.turns = turns + r() * 0.5;
    if (petals) e.petals = petals[0] + Math.floor(r() * petals[1]);
    if (alt) e.alt = r() < alt;
    const clamp = v => Math.max(0, Math.min(1, v));
    this.blooms.push({ x: clamp(point.x), y: clamp(point.y), now, kind, rot, e });
    if (this.blooms.length > 14) this.blooms.shift();
  }

  draw(B, g, time, width, height, S, colors, genVersion, still = false) {
    if (!this.blooms.length) return;
    this.blooms = this.blooms.filter(b => time - b.now < 60000);
    g.save();
    for (const b of this.blooms) {
      const age = still ? 5000 : time - b.now;
      const fade = eo((age - 57800) / 2200);
      g.globalAlpha = 1 - fade;
      const flower = {
        x: b.x * width, y: b.y * height + fade * S * 0.3,
        R: S * 0.24 * (1 - 0.35 * fade), rot: b.rot + fade * 0.6, e: b.e, age, tl: null
      };
      if (genVersion === 2) {
        flower.e = { ...b.e, t:b.kind, tilt:.92, tone:Math.sin(b.e.ph1)*.35, curl:Math.cos(b.e.ph2) };
        if (drawFlower(B,flower,colors)) continue;
      }
      speciesRegistry.get(b.kind).draw(B, flower, colors, !!this.theme.compact);
    }
    g.restore();
  }
}
