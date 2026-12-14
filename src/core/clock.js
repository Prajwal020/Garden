/**
 * Creates a clock wrapper supporting an injected `window.__tgClock` override
 * for deterministic frozen-time rendering and tests.
 */
export function createClock() {
  return {
    now() {
      const c = typeof window !== 'undefined' ? window.__tgClock : null;
      return (c && typeof c.now === 'function') ? c.now() : performance.now();
    },
    isPaused() {
      const c = typeof window !== 'undefined' ? window.__tgClock : null;
      return !!(c && c.paused);
    }
  };
}
