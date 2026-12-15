// Fit the largest readable type by testing line widths at the requested
// aspect ratio. Only spaces become soft breaks. Explicit newlines survive.
export function reflowText(text, width, height, design, measure) {
  if (!design.fit || !text.includes(' ')) return text;
  const paragraphs = text.split('\n').map(line => line.split(' ').map(word => ({
    word, width:Array.from(word).reduce((n,ch) => n + measure(ch) + design.spacing/100,0)
  })));
  const space = measure(' ') + design.spacing/100;
  const wrap = size => {
    const rows = [];
    for (const paragraph of paragraphs) {
      let row = [], used = 0;
      for (const token of paragraph) {
        if (row.length && token.word && (used + space + token.width)*size > width*.8) {
          rows.push(row.join(' '));
          row = [];
          used = 0;
        }
        used += token.width + (row.length ? space : 0);
        row.push(token.word);
      }
      rows.push(row.join(' '));
    }
    return rows;
  };
  const widest = Math.max(.001,...paragraphs.flat().map(w => w.width));
  let low = 0;
  let high = Math.min(height*.28*design.size/100, width*.8/widest);
  for (let step=0; step<18; step++) {
    const size = (low + high)/2;
    const lines = wrap(size).length;
    if ((2 + (lines-1)*design.leading/100)*size <= height*.84) low = size;
    else high = size;
  }
  return wrap(low).join('\n');
}

export function artworkDensity(value,width,height) {
  // Short, wide canvases allow less vertical space above the cap height.
  const factor = Math.min(1.18,Math.max(.72,Math.pow(height/width,.32)));
  return Math.min(1.6, Math.max(.5,value*factor));
}
