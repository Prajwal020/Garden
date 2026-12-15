// One outstanding animation callback, including resize bursts and still previews.
export function createLoop({ clock, target, onFrame, onResize, still }) {
  let running = false, visible = true, dirty = true, resized = false, raf = 0;
  const tick = () => {
    raf = 0;
    if (!running || document.hidden || !visible) return;
    if (resized) {
      resized = false;
      onResize();
    }
    if (dirty || !still?.()) onFrame();
    dirty = false;
    if (!raf && !clock.isPaused() && !still?.()) raf = requestAnimationFrame(tick);
  };
  function invalidate() {
    dirty = true;
    if (running && !clock.isPaused() && !document.hidden && visible && !raf) raf = requestAnimationFrame(tick);
  }
  function sync() {
    if (document.hidden || !visible) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else invalidate();
  }
  function resize() {
    resized = true;
    invalidate();
  }
  const size = new ResizeObserver(resize);
  const view = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.target === target) visible = entry.isIntersecting;
    sync();
  });
  function observe() {
    size.observe(target);
    view.observe(target);
  }
  return {
    invalidate, resize,
    track(element) {
      if (target === element) return;
      view.disconnect();
      size.disconnect();
      target = element;
      visible = true;
      if (running) observe();
      invalidate();
    },
    start() {
      if (running) return;
      running = true;
      document.addEventListener('visibilitychange', sync);
      window.addEventListener('resize', resize);
      observe();
      tick();
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      view.disconnect();
      size.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', sync);
    }
  };
}
