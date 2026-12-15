import { reflowText, artworkDensity } from '../typography/reflow.js';
import { generateV1 } from './generator-v1.js';
import { creation } from '../state/creative.js';
import { initialDesign } from '../state/design.js';

function arrange(scene, text, d, measure) {
  const { width, height, letters } = scene;
  const lines = [{ entries: [], width: 0 }];
  const chars = Array.from(text);
  letters.forEach((l, i) => {
    const row = lines.at(-1);
    const width = measure(l.ch);
    if (chars[i] === '\n') {
      row.entries.push({ l, offset: row.width, width: 0 });
      lines.push({ entries: [], width: 0 });
    } else {
      if (row.entries.length) row.width += d.spacing / 100;
      row.entries.push({ l, offset: row.width + width / 2, width });
      row.width += width;
    }
  });
  const leading = d.leading / 100;
  const requested = height * 0.28 * d.size / 100;
  const widest = Math.max(0.01, ...lines.map(l => l.width));
  const S = d.fit ? Math.min(requested, width * 0.8 / widest, height * 0.84 / (2 + (lines.length - 1) * leading)) : requested;
  const block = Math.max(width * 0.8, widest * S);
  const align = { left: 0, center: 0.5, right: 1 }[d.align];
  lines.forEach((line, i) => {
    const start = width * (0.5 + d.x / 100) - block / 2 + (block - line.width * S) * align;
    const y = height * (0.5 + d.y / 100) + ((i - (lines.length - 1) / 2) * leading + 0.33) * S;
    for (const { l, offset, width: w } of line.entries) {
      l.tx = start + offset * S;
      l.ty = y;
      l.tw = w * S;
      l.line = i;
    }
  });
  scene.S = S;
}

// Compose a new arrangement from v1 plants. Never mutate a cached v1 prefix.
export function composeGarden(config, context) {
  const d = config.design;
  const growth = context.theme.growth;
  const adjusted = {
    ...growth, branchProb: d.branches / 100,
    vineAmp: growth.vineAmp.map(v => v * d.curve / 100),
    vineBend: growth.vineBend * d.curve / 100,
    leafyRange: growth.leafyRange.map(v => v * d.leaves / 100)
  };
  const theme = { ...context.theme, growth: adjusted };
  const kind = creation(config);
  const {width,height,measureWidth} = context;
  const density = kind === 'art' ? artworkDensity(config.density,width,height) : config.density;
  const scene = generateV1({ ...config, density, liveText: config.liveText.replaceAll('\n', ' ') },
    { ...context, theme, prefix: null });
  const text = kind === 'garden' ? (config.mode === 'poster' ? config.text : config.liveText)
    : reflowText(config.liveText,width,height,d,measureWidth);
  if (kind !== 'garden' || text.includes('\n') || ['size','spacing','leading','fit','align','x','y'].some(k => d[k] !== initialDesign[k])) {
    arrange(scene, text, d, context.measureWidth);
  }
  const rad = d.angle * Math.PI / 180;
  const a = Math.cos(rad) * d.length / 100, b = Math.sin(rad) * d.length / 100;
  const turn = ([x, y]) => [x * a - (y + 0.32) * b, x * b + (y + 0.32) * a - 0.32];
  const cx = scene.width * (0.5 + d.x / 100);
  const cy = scene.height * (0.5 + d.y / 100);
  const content = kind === 'card' ? .34 : .46;
  let scale = 1;
  for (const l of scene.letters) {
    const include = (x, y, r) => {
      scale = Math.min(scale,
        scene.width * content / (Math.abs(l.tx - cx + x * scene.S) + r * scene.S),
        scene.height * content / (Math.abs(l.ty - cy + y * scene.S) + r * scene.S));
    };
    if (kind !== 'garden' && l.ch !== ' ') {
      include(-l.tw / scene.S / 2,-.8,.03);
      include(l.tw / scene.S / 2,.2,.03);
    }
    for (const e of [...l.els, ...(l.endEls || []), ...(l.tend || [])]) {
      if (e.t === 'stem') {
        e.pts = e.pts.map(turn);
        for (const [x,y] of e.pts) include(x,y,.035);
        e.w = (e.w || 1) * d.thickness / 100;
      } else {
        [e.x, e.y] = turn([e.x, e.y]);
        if (e.t === 'leaf') {
          e.a += rad;
          include(e.x,e.y,e.L);
        } else {
          e.R = Math.max(0.035, 0.2 + (e.R - 0.2) * d.variation / 100) * d.bloom / 100;
          if (d.petals !== 100) e.spread = d.petals / 100;
          include(e.x,e.y,1.3 * e.R * Math.max(1,e.spread || 1));
        }
      }
    }
  }
  if (d.fit && scale < 1) {
    scene.S *= scale;
    for (const l of scene.letters) {
      l.tx = cx + (l.tx - cx) * scale;
      l.ty = cy + (l.ty - cy) * scale;
      l.tw *= scale;
    }
  }
  return scene;
}
