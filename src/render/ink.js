// All theme and custom channels are opaque #rrggbb.
export function mix(a, b, t) {
  const A = parseInt(a.slice(1),16), B = parseInt(b.slice(1),16);
  let result = 0;
  for (const shift of [16,8,0]) {
    result |= Math.round(((A >> shift) & 255)*(1-t) + ((B >> shift) & 255)*t) << shift;
  }
  return '#' + result.toString(16).padStart(6,'0');
}

function luminance(hex) {
  const linear = i => {
    const v = parseInt(hex.slice(i,i+2),16)/255;
    return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
  };
  return .2126*linear(1) + .7152*linear(3) + .0722*linear(5);
}

export function contrast(a,b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}

export const MIN_CONTRAST = 4.5;
export function outlineColor(ink,ground) {
  if (contrast(ink,ground) >= MIN_CONTRAST) return ground;
  return contrast(ink,'#000000') > contrast(ink,'#ffffff') ? '#000000' : '#ffffff';
}

// Defer every glyph until the last plant, floating petal and visitor is drawn.
// Stroke all outlines first so a neighbour cannot cut through a thin serif.
export function protectType(B, config, C) {
  if (config.genVersion !== 2 || B.finishType) return B;
  const edge = outlineColor(C.text,C.vein);
  const glyphs = [];
  return {
    ...B,
    text(...args) { glyphs.push(args); },
    finishType() {
      for (const [ch,x,y,S] of glyphs) B.outline(ch,x,y,S,edge,Math.max(3,S*.037));
      for (const args of glyphs) B.text(...args);
      glyphs.length = 0;
    }
  };
}
