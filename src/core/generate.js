import { applySeason } from '../environment/seasons.js';
import { hashStr } from './rng.js';
import { creation } from '../state/creative.js';
import { geometryKeys, initialDesign } from '../state/design.js';
import { composeGarden } from './composition.js';
import { growCanopy } from './generator-v2.js';
import { generateV1 } from './generator-v1.js';

// Keep generator selection explicit. Never reinterpret a future project as v1.
export function generate(config, context) {
  if (config.genVersion === 2) {
    // Grow the same supporting branches in every season. Spring flower placement
    // determines V2 side shoots, so replace the blossoms only after that pass.
    if (config.season && config.season !== 'spring') {
      const spring = generate({ ...config, season:'spring' }, context);
      const foliage = applySeason(spring, context.theme.seasons[config.season]);
      return growCanopy(foliage, config, context.theme);
    }
    // Reuse the edition's layout and stem scaffold, never an already decorated prefix.
    const base = generate({ ...config, genVersion: 1 }, { ...context, prefix: null });
    return growCanopy(base, config, context.theme);
  }
  if (config.genVersion === 1) {
    if (config.design && (creation(config) !== 'garden' || config.liveText.includes('\n') || geometryKeys.some(k => config.design[k] !== initialDesign[k]))) {
      return composeGarden(config, context);
    }
    if (config.season && config.season !== 'spring') {
      // A cached live prefix already contains seasonal foliage. Start from fresh branches.
      return applySeason(generateV1(config, { ...context, prefix: null }), context.theme.seasons[config.season]);
    }
    return generateV1(config, context);
  }
  throw new Error('Unsupported generator version.');
}

// A canonical key also guards against 32-bit hash collisions in the scene cache.
export function generationKey(config) {
  const { genVersion, edition, seed, density, species, fontId, mode, text, preset, liveText } = config;
  return JSON.stringify([genVersion, edition, seed, density, species, fontId, mode,
    ...(config.season && config.season !== 'spring' ? [config.season] : []),
    ...(config.creative && creation(config) !== 'garden' ? [creation(config)] : []),
    ...(config.design ? geometryKeys.map(key => config.design[key]) : []),
    ...(mode === 'poster' ? [text, preset] : [liveText])]);
}

export function generationHash(config) {
  return hashStr(generationKey(config)).toString(16).padStart(8, '0');
}

// Hash the generated geometry before attaching live animation or pointer state.
export function sceneHash(scene) {
  const canonical = JSON.stringify(scene, (key, value) => {
    if (key === 'seed') return undefined;
    if (typeof value !== 'number') return value;
    if (!Number.isFinite(value)) throw new Error('Invalid scene geometry.');
    return Math.round(value * 10000) / 10000;
  });
  return hashStr(canonical).toString(16).padStart(8, '0');
}
