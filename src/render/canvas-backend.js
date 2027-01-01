import { emitPath } from './path.js';

/** Creates a Canvas 2D vector drawing backend for `renderScene`. */
export function createCanvasBackend(g, fontGetter, weight = 700, quality) {
  const fontCss = typeof fontGetter === 'function' ? fontGetter : () => fontGetter;
  return {
    immediate: true,
    detail: quality?.detail ?? 1,
    particles: quality?.particles ?? 1,
    effects: quality?.effects ?? 2,
    fill(p, col) {
      g.beginPath();
      emitPath(g, p, true, quality?.detail);
      g.fillStyle = col;
      g.fill();
    },
    stroke(p, col, w) {
      g.beginPath();
      emitPath(g, p, false, quality?.detail);
      g.strokeStyle = col;
      g.lineWidth = w;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.stroke();
    },
    rect(x, y, w, h, col) {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    },
    outline(ch, x, y, S, col, width) {
      g.font = `700 ${S}px ${fontCss()}`;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.strokeStyle = col;
      g.lineJoin = 'round';
      g.lineWidth = width + S * (weight - 700) / 5500;
      g.strokeText(ch,x,y);
    },
    text(ch, x, y, S, col) {
      g.font = `700 ${S}px ${fontCss()}`;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.fillStyle = col;
      if (weight > 700) {
        g.strokeStyle = col;
        g.lineJoin = 'round';
        g.lineWidth = S * (weight - 700) / 5500;
        g.strokeText(ch, x, y);
      }
      g.fillText(ch, x, y);
    }
  };
}
