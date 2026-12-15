import { createSvgBackend } from '../render/svg-backend.js';

async function embeddedFont(font,signal) {
  const family = font.css.split(',')[0].replace(/["']/g,'');
  for (const sheet of document.styleSheets) {
    for (const rule of sheet.cssRules) {
      if (rule.type !== CSSRule.FONT_FACE_RULE || rule.style.fontFamily.replace(/["']/g,'') !== family) continue;
      const source = rule.style.getPropertyValue('src').match(/url\(["']?([^"')]+)["']?\)/)?.[1];
      if (!source) continue;
      let url = source;
      if (!source.startsWith('data:')) {
        const file = await fetch(new URL(source, sheet.href),{signal});
        if (!file.ok) throw Error('Missing font data.');
        const data = new Uint8Array(await file.arrayBuffer());
        let raw = '';
        for (let i=0; i<data.length; i+=16384) raw += String.fromCharCode(...data.subarray(i,i+16384));
        url = 'data:font/woff2;base64,' + btoa(raw);
      }
      const name = family.toLowerCase().replaceAll(' ','') + '-OFL.txt';
      const embedded = document.querySelector('#font-licenses');
      const license = embedded ? JSON.parse(embedded.textContent)[name]
        : await fetch('./fonts/' + name, {signal}).then(response => response.ok && response.text());
      if (!license) throw Error('Missing font license.');
      return `/* ${license} */\n@font-face{font-family:"${family}";font-weight:700;src:url(${url}) format("woff2");}`;
    }
  }
  throw Error('Missing font face.');
}

export async function vectorImage(job, signal) {
  const { width, height, font, config, pal, transform, paint, backdrop } = job;
  let css;
  try { css = await embeddedFont(font, signal); }
  catch {
    signal.throwIfAborted();
    throw Error('SVG could not embed the local typeface. Restore the font files or use PNG.');
  }
  const d = config.design;
  const background = d && (d.gradient || d.texture || d.light) ? backdrop() : null;
  const svg = createSvgBackend(width, height, pal.bg, font.css, { css, weight:d?.weight, transform, background });
  paint(svg.backend);
  return new Blob([svg.serialize()],{type:'image/svg+xml'});
}
