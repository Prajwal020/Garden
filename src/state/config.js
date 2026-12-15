import { speciesRegistry } from '../core/registry.js';
import { cardSizes, frames, guides, validPage, initialCreative, occasions, orders } from './creative.js';
import { fields, initialDesign, validSetting } from './design.js';

export const SCHEMA_VERSION = 4;
export const MAX_TEXT = 2048;
export const MAX_FILE_BYTES = 64 * 1024;

export class ProjectError extends Error {}

function check(valid, field) {
  if (!valid) throw new ProjectError('Invalid project ' + field + '.');
}

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function exactKeys(value, keys, field) {
  check(object(value) && Object.keys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value, key)), field);
}

function defaults(theme) {
  return {
    schemaVersion: SCHEMA_VERSION,
    genVersion: 1,
    ...(theme.isStudio ? { design: initialDesign, creative: initialCreative } : {}),
    ...(theme.seasons ? { season: 'spring' } : {}),
    edition: theme.id,
    seed: theme.defaultSeed,
    mode: 'type',
    liveText: theme.demoText || '',
    text: theme.defaultText,
    preset: 'breathe',
    palette: 0,
    customColors: null,
    fontId: theme.defaultFontId ?? null,
    species: theme.defaultSpecies ?? null,
    particles: theme.defaultParticles ?? 'none',
    density: theme.defaultProps?.density ?? 1,
    boil: theme.defaultProps?.boil ?? true,
    sway: theme.defaultProps?.sway ?? !!theme.sway
  };
}

function validSeed(seed) {
  return Number.isInteger(seed) && seed >= -2147483648 && seed <= 4294967295;
}

export function defaultConfig(theme, seed) {
  const config = defaults(theme);
  if (validSeed(seed)) config.seed = seed;
  return validateConfig(config, theme);
}

export function validText(text) {
  return typeof text === 'string' && text.length <= MAX_TEXT && !/[\u0000-\u001f\u007f]/u.test(text);
}

function slider(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max && Number.isInteger(value * 10);
}

// Copy only the schema fields, in canonical order. Nested values are immutable too.
export function validateConfig(value, theme) {
  check(object(value), 'format');
  if (value.schemaVersion !== SCHEMA_VERSION) throw new ProjectError('Unsupported project version.');
  if (![1, 2].includes(value.genVersion)) throw new ProjectError('Unsupported generator version.');
  if (value.edition !== theme.id) throw new ProjectError('Open this project in its original garden edition.');
  const base = defaults(theme);
  const keys = Object.keys(base);
  exactKeys(value, keys, 'fields');
  const c = Object.fromEntries(keys.map(key => [key, value[key]]));
  check(validSeed(c.seed), 'seed');
  check(['type', 'poster'].includes(c.mode), 'mode');
  check(validText(c.text) && (theme.isStudio && typeof c.liveText === 'string'
    ? validText(c.liveText.replaceAll('\n', ' ')) : validText(c.liveText)), 'text');
  check(theme.presets.some(p => p.id === c.preset), 'motion preset');
  check(Number.isInteger(c.palette) && c.palette >= 0 && c.palette < theme.palettes.length, 'palette');

  if (theme.seasons) check(typeof c.season === 'string' && Object.hasOwn(theme.seasons, c.season), 'season');
  if (theme.isStudio) {
    exactKeys(c.creative, Object.keys(initialCreative), 'creative settings');
    const { width, height, guide, frame, cardSize, kind, occasion, order, pace } = c.creative;
    check(['garden','letter','card','art'].includes(kind), 'creation');
    check(typeof occasion === 'string' && Object.hasOwn(occasions, occasion), 'occasion');
    check(typeof order === 'string' && Object.hasOwn(orders, order), 'reveal order');
    check(Number.isInteger(pace) && pace >= 50 && pace <= 200 && pace % 5 === 0, 'reveal speed');
    check(typeof frame === 'string' && Object.hasOwn(frames,frame), 'card frame');
    check(typeof cardSize === 'string' && Object.hasOwn(cardSizes,cardSize), 'card size');
    check(validPage(width,height), 'art dimensions');
    check(typeof guide === 'string' && Object.hasOwn(guides,guide), 'guide');
    c.creative = Object.freeze({ width, height, guide, frame, cardSize, kind, occasion, order, pace });
    exactKeys(c.design, Object.keys(fields), 'studio settings');
    c.design = Object.freeze(Object.fromEntries(Object.entries(fields).map(([key, field]) => {
      check(validSetting(field, c.design[key]), field.label);
      return [key, c.design[key]];
    })));
    check(theme.fonts.some(f => f.id === c.fontId), 'font');
    check(theme.studioParticles.some(p => p.id === c.particles), 'particles');
    check(Array.isArray(c.species) && c.species.length > 0 &&
      c.species.every(id => speciesRegistry.get(id)?.studioDefault) &&
      new Set(c.species).size === c.species.length, 'species');
    c.species = Object.freeze([...c.species]);
    check(slider(c.density, 0.5, 1.6) && slider(c.boil, 0, 1.6) && slider(c.sway, 0, 2), 'slider value');
    if (c.customColors !== null) {
      const channels = ['bg', 'red', 'blue', 'accent', 'line', 'text'];
      exactKeys(c.customColors, channels, 'colors');
      c.customColors = Object.freeze(Object.fromEntries(channels.map(key => {
        const color = c.customColors[key];
        check(typeof color === 'string' && /^#[a-f0-9]{6}$/i.test(color), 'color');
        return [key, color];
      })));
    }
  } else {
    for (const key of ['fontId', 'species', 'particles', 'density', 'boil', 'sway', 'customColors']) {
      check(c[key] === base[key], key);
    }
  }
  return Object.freeze(c);
}

// The schema 1 compatibility format has a single text field and implies generator 1.
export function migrateConfig(value, theme) {
  check(object(value) && Number.isInteger(value.schemaVersion), 'format');
  if (value.schemaVersion < 4 && (value.genVersion ?? 1) !== 1) {
    throw new ProjectError('Unsupported generator version.');
  }
  if (value.schemaVersion === 1) {
    check(!Object.hasOwn(value, 'liveText'), 'version 1 fields');
    value = { genVersion: 1, ...value, schemaVersion: 2, liveText: value.text };
  }
  if (value.schemaVersion === 2) {
    value = { ...(theme.isStudio ? { design: initialDesign } : {}), ...value, schemaVersion: 3 };
  }
  if (value.schemaVersion === 3) {
    value = { ...value, ...(theme.isStudio ? { creative: initialCreative } : {}),
      ...(theme.seasons ? { season: 'spring' } : {}), schemaVersion: 4 };
  }
  return validateConfig(value, theme);
}

export function parseProject(source, theme) {
  if (typeof source !== 'string' || new TextEncoder().encode(source).length > MAX_FILE_BYTES) {
    throw new ProjectError('Choose a project file of 64 KB or less.');
  }
  let value;
  try {
    value = JSON.parse(source);
  } catch {
    throw new ProjectError('This file contains invalid JSON. Choose a Garden project.');
  }
  return migrateConfig(value, theme);
}
