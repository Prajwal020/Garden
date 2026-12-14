/**
 * Manages the animation frame loop and window resize subscription with clean teardown.
 */
export function createLoop({ clock, onFrame, onResize }) {
  let rafId = 0;
  let running = false;

  const tick = () => {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    if (!clock || !clock.isPaused()) {
      onFrame();
    }
  };

  return {
    start() {
      if (running) return;
      running = true;
      if (onResize) window.addEventListener('resize', onResize);
      tick();
      if (clock && clock.isPaused()) onFrame();
    },
    stop() {
      if (!running) return;
      running = false;
      cancelAnimationFrame(rafId);
      rafId = 0;
      if (onResize) window.removeEventListener('resize', onResize);
    }
  };
}
