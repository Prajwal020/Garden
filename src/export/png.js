import { downloadBlob } from './zip.js';

/** Renders without the caret and downloads a PNG image of the canvas. */
export function exportPNG(canvas, paintWithoutCaret, filename, notify) {
  paintWithoutCaret();
  canvas.toBlob(blob => {
    if (blob) downloadBlob(blob, filename);
    notify?.(blob ? 'Download ready · ' + filename : 'Could not create the PNG.');
  });
}
