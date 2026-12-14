/** Central registry for pluggable botanical species definitions and edition themes. */
export class Registry {
  constructor(kind) {
    this.kind = kind;
    this.items = new Map();
    this.order = [];
  }

  register(item) {
    if (!item || !item.id) throw new Error(`Invalid ${this.kind} registration: missing id`);
    if (!this.items.has(item.id)) this.order.push(item.id);
    this.items.set(item.id, item);
    return item;
  }

  get(id) {
    return this.items.get(id) || null;
  }

  has(id) {
    return this.items.has(id);
  }

  list(predicate) {
    const all = this.order.map(id => this.items.get(id));
    return predicate ? all.filter(predicate) : all;
  }
}

export const speciesRegistry = new Registry('species');
export const themeRegistry = new Registry('theme');

export function registerSpecies(species) {
  return speciesRegistry.register(species);
}

export function registerTheme(theme) {
  return themeRegistry.register(theme);
}
