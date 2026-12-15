import { hashStr } from './rng.js';
import { geometryKeys, initialDesign } from '../state/design.js';
import { composeGarden } from './composition.js';
import { generateV1 } from './generator-v1.js';

// Keep generator selection explicit. Never reinterpret a future project as v1.
export function generate(config, context) {
  if (config.genVersion === 1) {
    if (config.design && (config.liveText.includes('\n') || geometryKeys.some(k => config.design[k] !== initialDesign[k]))) {
      return composeGarden(config, context);
    }
    return generateV1(config, context);
  }
  throw new Error('Unsupported generator version.');
}

// A canonical key also guards against 32-bit hash collisions in the scene cache.
export function generationKey(config) {
  const { genVersion, edition, seed, density, species, fontId, mode, text, preset, liveText } = config;
  return JSON.stringify([genVersion, edition, seed, density, species, fontId, mode,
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
