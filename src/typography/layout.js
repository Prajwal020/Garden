/** Measures and caches glyph advance width normalized to S = 1. */
export function measureGlyphWidth(ctx, cache, fontCss, ch) {
  if (cache[ch] != null) return cache[ch];
  ctx.font = `700 100px ${fontCss}`;
  let w = ctx.measureText(ch).width / 100;
  if (ch === ' ') w *= 1.4;
  cache[ch] = w;
  return w;
}

/**
 * Pure typography fitting and multi-line layout.
 * Assigns target `tx`, `ty`, `tw`, `line` onto each letter in `letters`.
 */
export function layoutCore(letters, W, H, prevWrapped, measureWidth) {
  const maxW = W * 0.8;
  const S0 = H * 0.28;
  const LH = 2.1;
  const ws = letters.map(l => measureWidth(l.ch));
  const words = [];
  let cur = null;

  letters.forEach((l, i) => {
    if (l.ch === ' ') {
      if (cur) { words.push(cur); cur = null; }
      words.push({ sp: true, idx: [i] });
    } else {
      if (!cur) cur = { idx: [] };
      cur.idx.push(i);
    }
  });
  if (cur) words.push(cur);

  const lineW = (li, S) => {
    let e = li.length;
    while (e > 0 && letters[li[e - 1]].ch === ' ') e--;
    let w = 0;
    for (let k = 0; k < e; k++) w += ws[li[k]];
    return w * S;
  };

  const wrap = S => {
    const lines = [[]];
    let lw = 0;
    for (const w of words) {
      const ww = w.idx.reduce((s, i) => s + ws[i], 0) * S;
      if (!w.sp && lw > 0 && lw + ww > maxW) {
        lines.push([]);
        lw = 0;
      }
      lines[lines.length - 1].push(...w.idx);
      lw += ww;
    }
    return lines;
  };

  let lines = [letters.map((_, i) => i)];
  const unit = lineW(lines[0], 1);
  let S = unit > 0 ? Math.min(S0, maxW / unit) : S0;
  const multi = words.filter(w => !w.sp).length > 1;
  let wrapped = multi && (S < H * 0.1 || (prevWrapped && S < H * 0.14));

  if (wrapped) {
    let lo = H * 0.03;
    let hi = H * 0.15;
    for (let k = 0; k < 22; k++) {
      const mid = (lo + hi) / 2;
      const ls = wrap(mid);
      const ok = ls.every(li => lineW(li, mid) <= maxW) && ls.length * LH * mid <= H * 0.82;
      if (ok) lo = mid;
      else hi = mid;
    }
    S = lo;
    lines = wrap(S);
    if (lines.length < 2) wrapped = false;
  }

  const n = lines.length;
  const lh = LH * S;
  lines.forEach((li, k) => {
    let x = W / 2 - lineW(li, S) / 2;
    const y = H / 2 + (k - (n - 1) / 2) * lh + 0.33 * S;
    li.forEach(i => {
      const l = letters[i];
      const w = ws[i] * S;
      l.tx = x + w / 2;
      l.ty = y;
      l.tw = w;
      l.line = k;
      x += w;
    });
  });

  return { S, wrapped, n };
}
