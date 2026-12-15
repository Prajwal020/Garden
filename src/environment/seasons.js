import { drawLeaf } from '../botanicals/stems.js';
import { createRng } from '../core/rng.js';

// Use the same branches throughout the year. Blossom clusters can have
// off-stem flowers, so tie the new leaves back to a point on the wood.
export function applySeason(scene, { foliage, weather }) {
  const rand = createRng(scene.seed, 'foliage');
  function onBranch(elements) {
    if (!foliage) return elements.filter(e => e.t === 'stem');
    const points = elements.filter(e => e.t === 'stem').flatMap(e => e.pts);
    const colour = () => foliage[Math.floor(rand() * foliage.length)];
    const result = [];
    for (const e of elements) {
      if (e.t === 'stem') { result.push(e); continue; }
      if (weather === 'leaves' && rand() < .34) continue;
      if (e.t === 'leaf') { result.push({ ...e, foliage: colour() }); continue; }
      let x = e.x, y = e.y, best = Infinity;
      for (const [px, py] of points) {
        const distance = (px-e.x)**2 + (py-e.y)**2;
        if (distance < best) { best = distance; x = px; y = py; }
      }
      for (const side of [-1, 1]) {
        result.push({ t: 'leaf', id: side * e.id, x, y, a: e.ph1 + side * .64,
          L: e.R * (1.25 + rand() * .6), bend: side * .8,
          layer: e.layer, d0: e.d0, foliage: colour() });
      }
    }
    return result;
  }
  for (const l of scene.letters) {
    l.els = onBranch(l.els);
    if (l.endEls) l.endEls = onBranch(l.endEls);
  }
  return scene;
}

export function drawWeather(B, t, scene, config, theme) {
  const season = theme.seasons?.[config.season];
  if (!season?.weather) return;
  const { width, height } = scene;
  const snow = season.weather === 'snow';
  const rand = createRng(config.seed, 'weather');
  const tau = 2 * Math.PI;
  const period = scene.T || (snow ? 16000 : 9800);
  for (let i = 0; i < Math.round((snow ? 85 : 23) * (B.particles ?? 1)); i++) {
    const u = (rand() + t / period) % 1;
    const x = width * (rand() + .039 * Math.sin(i + tau * u));
    const y = height * u;
    const r = Math.min(width, height) * (.001 + rand() * .0024) * Math.sin(Math.PI * u);
    if (snow) {
      B.fill(Array.from({length: 10}, (_,j) =>
        [x + r * Math.cos(tau * j / 10), y + r * Math.sin(tau * j / 10)]), '#E7F0FF');
    } else {
      const blue = season.foliage[i % season.foliage.length];
      drawLeaf(B, x, y, i + tau * u, r * 11, Math.sin(i + tau * u * 2),
        { blue, vein: '#763E25' }, theme.leafOpts);
    }
  }
}
