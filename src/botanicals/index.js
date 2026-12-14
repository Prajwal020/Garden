import { speciesRegistry } from '../core/registry.js';
import { roseSpecies } from './rose.js';
import { poppySpecies, daisySpecies, bellSpecies } from './wildflowers.js';
import { lotusSpecies, lilySpecies, irisSpecies, cattailSpecies } from './aquatics.js';
import { asterSpecies, moonflowerSpecies, lanternSpecies } from './nocturnal.js';
import { sakuraSpecies, budSpecies } from './sakura.js';
import { padCactusSpecies, agaveSpecies, cactusFlowerSpecies, cactusSpecies } from './desert.js';
import { cloverSpecies } from './clover.js';

const BUILTIN_SPECIES = [
  roseSpecies,
  poppySpecies,
  daisySpecies,
  bellSpecies,
  lotusSpecies,
  lilySpecies,
  irisSpecies,
  cattailSpecies,
  sakuraSpecies,
  budSpecies,
  asterSpecies,
  moonflowerSpecies,
  lanternSpecies,
  padCactusSpecies,
  agaveSpecies,
  cactusFlowerSpecies,
  cactusSpecies,
  cloverSpecies
];

export function registerAllSpecies() {
  for (const s of BUILTIN_SPECIES) speciesRegistry.register(s);
  return speciesRegistry;
}
