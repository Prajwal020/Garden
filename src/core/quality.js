// Preview settings stay out of the project, scene hash and export pipeline.
export const tiers = {
  low:      { dpr:1,   particles:.35, detail:3, effects:0 },
  balanced: { dpr:1.5, particles:.7,  detail:2, effects:1 },
  high:     { dpr:2,   particles:1,   detail:1, effects:2 },
  ultra:    { dpr:3,   particles:1.5, detail:1, effects:2 }
};

export class Quality {
  constructor() { this.set('auto'); }

  get settings() { return tiers[this.active]; }

  set(mode) {
    if (mode !== 'auto' && !Object.hasOwn(tiers,mode)) throw RangeError('Unknown quality');
    this.mode = mode;
    this.active = mode === 'auto' ? 'high' : mode;
    this.frames = this.elapsed = this.fast = 0;
  }

  // Drop one step after a slow window. Require sustained headroom to go up.
  sample(dt) {
    if (this.mode !== 'auto' || dt <= 0 || dt > 250) return false;
    this.elapsed += dt;
    if (++this.frames < 30) return false;
    const mean = this.elapsed / this.frames;
    this.frames = this.elapsed = 0;
    this.fast = mean < 14 ? this.fast + 1 : 0;
    const previous = this.active;
    if (mean > 18) this.active = previous === 'high' ? 'balanced' : 'low';
    else if (this.fast >= 4) {
      this.active = previous === 'low' ? 'balanced' : 'high';
      this.fast = 0;
    }
    return previous !== this.active;
  }
}
