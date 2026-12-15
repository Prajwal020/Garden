// Build reveal times in logical reading order. Positions always come from
// the complete layout, so showing more text never moves previous glyphs.
export function revealPlan(letters, config) {
  const { order, pace } = config.creative;
  const glyphs = [];
  let word = -1, space = true;
  for (let i = 0; i < letters.length; i++) {
    if (letters[i].ch === ' ') { space = true; continue; }
    if (space) word++;
    space = false;
    glyphs.push({ index: i, word });
  }
  const n = glyphs.length;
  const count = order === 'words' ? word + 1 : n;
  const duration = config.design.duration * 1000;
  const span = Math.min(duration * .68, Math.max(0,count - 1) * (order === 'words' ? 680 : 210));
  const interval = span * 100 / pace / Math.max(1, count - 1);
  const limit = duration * .76;
  const times = Array(letters.length).fill(0);
  for (let i = 0; i < n; i++) {
    const rank = order === 'words' ? glyphs[i].word
      : order === 'reverse' ? n - i - 1
      : order === 'center' ? Math.floor(Math.abs(i - (n - 1) / 2)) : i;
    times[glyphs[i].index] = rank * Math.min(interval, limit / Math.max(1,count - 1));
  }
  return times;
}

export function revealLetters(scene, config, t) {
  const starts = revealPlan(scene.letters, config);
  const letters = [];
  scene.letters.forEach((l,i) => {
    const birth = starts[i];
    if (birth > t) return;
    letters.push({ ...l, x: l.tx, y: l.ty, birth, tb: birth, cut: l.endEls ? birth + 80 : null });
  });
  const end = config.design.duration * 1000;
  const remaining = end - Math.max(0, ...starts);
  // Keep the growth rate constant through the reveal, even in short clips.
  return { letters, speed: Math.max(config.design.speed / 100, 3000 / remaining) };
}
