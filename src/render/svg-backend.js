import { emitPath } from './path.js';

/** Creates an SVG string backend sharing the identical `renderScene` draw protocol. */
export function createSvgBackend(width, height, bg, svgFontFamily, options = {}) {
  const parts = [];
  const round = v => Math.round(v * 1000) / 1000;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pb = () => ({
    d: '',
    moveTo(x, y) { this.d += `M${round(x)} ${round(y)}`; },
    lineTo(x, y) { this.d += `L${round(x)} ${round(y)}`; },
    quadraticCurveTo(a, b, x, y) { this.d += `Q${round(a)} ${round(b)} ${round(x)} ${round(y)}`; },
    closePath() { this.d += 'Z'; }
  });

  const backend = {
    fill(p, col) {
      const b = pb();
      emitPath(b, p, true);
      parts.push(`<path d="${b.d}" fill="${col}"/>`);
    },
    stroke(p, col, w) {
      const b = pb();
      emitPath(b, p, false);
      parts.push(`<path d="${b.d}" fill="none" stroke="${col}" stroke-width="${round(w)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    },
    rect(x, y, w, h, col) {
      parts.push(`<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${col}"/>`);
    },
    outline(ch, x, y, S, col, width) {
      const w = width + S * ((options.weight ?? 700) - 700) / 5500;
      parts.push(`<text x="${round(x)}" y="${round(y)}" text-anchor="middle" font-family="${esc(svgFontFamily)}" font-weight="700" font-size="${round(S)}" fill="none" stroke="${col}" stroke-width="${round(w)}" stroke-linejoin="round">${esc(ch)}</text>`);
    },
    text(ch, x, y, S, col) {
      const bold = options.weight > 700 ? ` stroke="${col}" stroke-width="${round(S*(options.weight-700)/5500)}" stroke-linejoin="round"` : '';
      parts.push(
        `<text x="${round(x)}" y="${round(y)}" text-anchor="middle" font-family="${esc(svgFontFamily)}" font-weight="700" font-size="${round(S)}" fill="${col}"${bold}>${esc(ch)}</text>`
      );
    }
  };

  return {
    backend,
    serialize() {
      const defs = options.css ? '<defs><style><![CDATA[' + options.css + ']]></style></defs>' : '';
      const backdrop = options.background
        ? `<image width="${width}" height="${height}" href="${options.background}"/>`
        : `<rect width="100%" height="100%" fill="${bg}"/>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${defs}${backdrop}<g transform="${options.transform || 'scale(1)'}">${parts.join('')}</g></svg>`;
    }
  };
}
