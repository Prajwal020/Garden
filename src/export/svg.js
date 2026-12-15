import { createSvgBackend } from '../render/svg-backend.js';

async function embeddedFont(font,signal) {
  const url = 'https://fonts.googleapis.com/css2?family=' + font.gfont + '&display=swap';
  const response = await fetch(url,{ signal });
  if (!response.ok) throw Error('Failed to load the font stylesheet.');
  const rules = (await response.text()).match(/@font-face\s*\{[^}]+\}/g) || [];
  const family = font.css.split(',')[0].replaceAll('"','');
  const faces = [];
  for (const rule of rules) {
    const source = rule.match(/url\(['"]?(https:\/\/fonts\.gstatic\.com\/[^'")\s]+)['"]?\)/i)?.[1];
    if (!source) continue;
    const range = rule.match(/unicode-range:\s*([\dA-Fa-fUu+,?\s-]+);/)?.[1];
    const file = await fetch(source,{signal});
    if (!file.ok) throw Error('Failed to load the font data.');
    const data = new Uint8Array(await file.arrayBuffer());
    let raw = '';
    for (let i=0; i<data.length; i+=16384) raw += String.fromCharCode(...data.subarray(i,i+16384));
    const type = source.endsWith('.woff2') ? 'woff2' : source.endsWith('.woff') ? 'woff' : 'ttf';
    faces.push(`@font-face{font-family:"${family}";font-weight:700;src:url(data:font/${type};base64,${btoa(raw)});${range ? 'unicode-range:'+range+';' : ''}}`);
  }
  if (!faces.length) throw Error('Cannot embed this font. Check connectivity or use PNG.');
  return faces.join('\n');
}

export async function vectorImage(job, signal) {
  const { width, height, font, config, pal, transform, paint, backdrop } = job;
  let css;
  try { css = await embeddedFont(font, signal); }
  catch {
    signal.throwIfAborted();
    throw Error('SVG needs access to Google Fonts to embed the typeface. Check your connection or use PNG.');
  }
  const d = config.design;
  const background = d && (d.gradient || d.texture || d.light) ? backdrop() : null;
  const svg = createSvgBackend(width, height, pal.bg, font.css, { css, weight:d?.weight, transform, background });
  paint(svg.backend);
  return new Blob([svg.serialize()],{type:'image/svg+xml'});
}
