import { protectType } from './ink.js';
import { drawWeather } from '../environment/seasons.js';
import { drawCard } from './card.js';
import { creation, isLetter } from '../state/creative.js';
import { revealLetters } from '../core/reveal.js';
import { renderScene, renderPosterFrame } from '../core/scene.js';
import { createRng } from '../core/rng.js';
import { drawRipples } from '../environment/ripples.js';
import { drawPetalShape, drawPosterAmbience } from '../environment/particles.js';
import { ButterflySystem } from '../environment/organisms.js';

// Cache expensive grain and light layers per destination, including export canvases.
const backgrounds = new WeakMap();

export function background(g, w, h, pal, config) {
  const d = config.design;
  if (d && (d.gradient || d.light || d.texture)) {
    let layer = backgrounds.get(g);
    if (!layer || layer.config !== config || layer.w !== w || layer.h !== h) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      drawBackground(canvas.getContext('2d'), w,h,pal,config);
      layer = { canvas, config, w, h };
      backgrounds.set(g,layer);
    }
    g.drawImage(layer.canvas,0,0,w,h);
  } else {
    g.fillStyle = pal.bg;
    g.fillRect(0,0,w,h);
  }
}

function drawBackground(g, w, h, pal, config) {
  const d = config.design;
  g.fillStyle = pal.bg;
  g.fillRect(0, 0, w, h);
  if (!d || !(d.gradient || d.light || d.texture)) return;
  g.save();
  if (d.gradient) {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, pal.bg);
    grad.addColorStop(1, d.horizon);
    g.globalAlpha = d.gradient / 100;
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  if (d.light) {
    const grad = g.createRadialGradient(w * .72, h * .15, 0, w * .72, h * .15, Math.hypot(w, h) * .68);
    grad.addColorStop(0, '#ffedb1');
    grad.addColorStop(1, '#ffdeb000');
    g.globalAlpha = d.light / 190;
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  if (d.texture) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 128;
    const ctx = tile.getContext('2d');
    const rand = createRng(config.seed, 'grain');
    const pixels = ctx.createImageData(128, 128);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data.fill(rand() < 0.5 ? 0 : 255, i, i + 3);
      pixels.data[i + 3] = rand() * 38;
    }
    ctx.putImageData(pixels, 0, 0);
    g.fillStyle = g.createPattern(tile, 'repeat');
    g.globalAlpha = d.texture / 100;
    g.fillRect(0, 0, w, h);
  }
  g.restore();
}

export function drawVisitors(B, t, scene, config, theme, C) {
  const { width: w, height: h } = scene;
  const d = config.design;
  if (!d) return;
  const phase = t / (d.duration * 1000);
  const rand = createRng(config.seed, 'studio-air');
  if (config.particles !== 'none') {
    const falling = config.particles === 'petals';
    for (let i = 0; i < Math.round(28 * (B.particles ?? 1)); i++) {
      const u = (rand() + phase) % 1;
      const y = (falling ? u : 1 - u) * h;
      const x = (rand() + Math.sin(u * 6.28 + i) * 0.035) * w;
      const s = Math.min(w, h) * (0.004 + rand() * 0.009) * Math.sin(Math.PI * u);
      const col = i % 2 ? C.red : C.accent;
      if (falling) drawPetalShape(B, x, y, s, i + 6.28 * phase, col);
      else B.fill([[x, y-s/2], [x+s/2,y], [x,y+s/2], [x-s/2,y]], col);
    }
  }
  if (d.butterflies) {
    const p = phase * Math.PI * 2;
    new ButterflySystem(theme).drawButterfly(B, w * (.5 + .31 * Math.sin(p)), h * (.32 + .14 * Math.cos(2*p)),
      Math.min(w,h) * .033, Math.cos(p), .6 + .4 * Math.sin(t / 65), C);
  }
}

// A frame depends only on the snapshot and its absolute time. No live input,
// position easing, cursor, or previous frames enter playback or file exports.
export function drawArtwork(B, scene, config, theme, pal, t) {
  const d = config.design;
  B = protectType(B,config,pal.C);
  const drawUnderlay = theme.ripples ? drawRipples : null;
  if (config.mode === 'poster') {
    renderPosterFrame(scene, t, B, { pal, props: config, theme, drawUnderlay,
      posterFly: (...args) => new ButterflySystem(theme).posterFly(...args),
      drawAmbience: config.season && config.season !== 'spring' ? null
        : (bk, time, poster, colors) => drawPosterAmbience(theme.particles, bk, time, poster, colors)
    });
  } else {
    const step = Math.min(90, (d?.duration || 8) * 400 / Math.max(1, scene.letters.length));
    const reveal = isLetter(config) ? revealLetters(scene, config, t) : null;
    const letters = reveal?.letters ?? scene.letters.map((l, i) => {
      const birth = i * step;
      return { ...l, x: l.tx, y: l.ty, birth, tb: birth, cut: l.endEls ? birth + step : null };
    });
    const speed = reveal?.speed ?? (d?.speed ?? 100) / 100;
    renderScene({ letters, genVersion:config.genVersion, seed:config.seed, S: scene.S, C: pal.C, theme, live: true,
      speed, sway: config.sway, design: d,
      boil: config.boil, recoil: theme.defaultProps?.recoil ?? 20
    }, t, B, { drawUnderlay });
  }
  drawVisitors(B, t, scene, config, theme, pal.C);
  drawWeather(B, t, scene, config, theme);
  if (creation(config) === 'card') drawCard(B,scene,config.creative,pal.C);
  B.finishType?.();
}
