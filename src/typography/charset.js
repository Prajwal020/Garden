export const FONT_NOTICE = 'This typeface cannot draw some of these characters; a fallback font is used';

export const LATIN_SUBSET_RANGE =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

export function parseUnicodeRange(rangeStr) {
  const ranges = [];
  for (const part of String(rangeStr || '').split(',')) {
    const token = part.trim().toUpperCase();
    if (!token.startsWith('U+')) continue;
    const body = token.slice(2);
    if (body.includes('?')) {
      const lo = parseInt(body.replaceAll('?', '0'), 16);
      const hi = parseInt(body.replaceAll('?', 'F'), 16);
      if (Number.isFinite(lo) && Number.isFinite(hi)) ranges.push([lo, hi]);
      continue;
    }
    const [a, b] = body.split('-');
    const lo = parseInt(a, 16);
    const hi = b != null ? parseInt(b, 16) : lo;
    if (Number.isFinite(lo) && Number.isFinite(hi)) ranges.push([lo, hi]);
  }
  return ranges;
}

const DEFAULT_RANGES = parseUnicodeRange(LATIN_SUBSET_RANGE);

export function unsupportedChars(text, ranges = DEFAULT_RANGES) {
  if (!text) return [];
  const missing = [];
  const seen = new Set();
  for (const ch of text) {
    if (/\s/u.test(ch)) continue;
    const cp = ch.codePointAt(0);
    let ok = false;
    for (let i = 0; i < ranges.length; i++) {
      if (cp >= ranges[i][0] && cp <= ranges[i][1]) { ok = true; break; }
    }
    if (!ok && !seen.has(cp)) {
      seen.add(cp);
      missing.push(ch);
    }
  }
  return missing;
}

export function primaryFontFamily(fontCss) {
  const first = String(fontCss || '').split(',')[0].trim();
  return first.replace(/^['"]|['"]$/g, '').toLowerCase();
}

export function hasUnsupportedChars(text, fontCss) {
  if (!text || !text.trim()) return false;
  let ranges = DEFAULT_RANGES;
  if (typeof document !== 'undefined' && document.fonts) {
    const target = primaryFontFamily(fontCss);
    const parsed = [];
    for (const face of document.fonts) {
      const fam = primaryFontFamily(face.family);
      if (fam === target && face.unicodeRange) parsed.push(...parseUnicodeRange(face.unicodeRange));
    }
    if (parsed.length) ranges = parsed;
  }
  return unsupportedChars(text, ranges).length > 0;
}
