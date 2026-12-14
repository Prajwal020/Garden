/** FNV-1a string hash for deriving isolated PRNG stream names. */
export function hashStr(str) {
  let h = 2166136261 | 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic 32-bit mulberry32 PRNG returning floats in [0, 1). */
export function mulberry32(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Creates an isolated seeded PRNG stream for a subsystem (e.g. 'type', 'ambient'). */
export function createRng(seed, streamName = 'type') {
  return mulberry32(((seed | 0) * 7919 + 1) ^ hashStr(String(streamName)));
}

/** Fast continuous pseudo-hash used for deterministic hand-inked vertex boil. */
export function h(n) {
  const x = Math.sin(n) * 43758.5453;
  return x - Math.floor(x);
}
