import { createCanvasBackend } from './canvas-backend.js';

// Rasterize only settled shapes in economical previews. Anchors, wind,
// layering and jitter still update every frame. Invalidate with the scene.
export function createMotifs(g, quality, genVersion) {
  const images = new WeakMap();
  // Supersample fine V2 stamens before rotation, within the same pixel cap.
  const ratio = genVersion === 2 ? 2 : Math.min(quality.dpr, window.devicePixelRatio || 1);
  let pixels = 0;

  function stamp(key, x, y, angle, radius, draw, lean, depth) {
    let image = images.get(key);
    if (!image) {
      const side = 2 * Math.ceil((radius+2)*ratio);
      if (pixels + side*side > 4000000) return false;
      pixels += side*side;
      image = document.createElement('canvas');
      image.width = image.height = side;
      const ctx = image.getContext('2d');
      ctx.setTransform(ratio,0,0,ratio,side/2,side/2);
      draw(createCanvasBackend(ctx,null,700,quality));
      images.set(key,image);
    }
    const size = image.width / ratio;
    g.save();
    g.translate(x,y);
    // Match makeBloomTransform's cursor lean. All V2 petals share one depth.
    if (lean && Math.abs(lean[0])+Math.abs(lean[1]) > 1e-8) {
      const dx = lean[0], dy = lean[1];
      const k = -.25 / Math.hypot(dx,dy);
      g.transform(1+k*dx*dx,k*dx*dy,k*dx*dy,1+k*dy*dy,dx*depth,dy*depth);
    }
    g.rotate(angle);
    g.drawImage(image,-size/2,-size/2,size,size);
    g.restore();
    return true;
  }
  return { stamp, settled:1100 };
}
