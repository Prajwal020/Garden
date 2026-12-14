import { downloadBlob } from './zip.js';

/** Renders without the caret and downloads a PNG image of the canvas. */
export function exportPNG(canvas, paintWithoutCaret, filename) {
  paintWithoutCaret();
  canvas.toBlob(blob => {
    if (blob) downloadBlob(blob, filename);
  });
}
