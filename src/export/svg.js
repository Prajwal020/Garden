import { createSvgBackend } from '../render/svg-backend.js';
import { renderScene } from '../core/scene.js';
import { downloadBlob } from './zip.js';

/** Vectorizes the current scene using the shared SVG backend and triggers a download. */
export function exportSVG({ width, height, bg, svgFontFamily, gfontQuery, scene, now, drawUnderlay, filename }) {
  const { backend, serialize } = createSvgBackend(width, height, bg, svgFontFamily, gfontQuery);
  renderScene(scene, now, backend, { drawUnderlay });
  downloadBlob(new Blob([serialize()], { type: 'image/svg+xml' }), filename);
}
