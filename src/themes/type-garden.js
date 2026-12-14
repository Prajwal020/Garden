import { registerTheme } from '../core/registry.js';

export const typeGardenTheme = {
  id: 'type-garden',
  channel: 'tg-live',
  planting: { pick: () => 'rose', rotation: 0.8, turns: 1.4 },
  title: 'Type Garden',
  exportSlug: 'garden',
  pngName: 'garden.png',
  svgName: 'garden.svg',
  posterPrefix: 'garden-',
  defaultText: 'in bloom',
  defaultSeed: 7,
  font: {
    css: '"Playfair Display",Georgia,serif',
    svgFamily: 'Playfair Display, Georgia, serif',
    gfont: 'Playfair+Display:wght@700'
  },
  presets: [
    { id: 'breathe', label: 'Breathe', sub: 'Slow sway · 3s', T: 3000 },
    { id: 'grow', label: 'Grow & wither', sub: 'Bloom, then back · 6s', T: 6000 },
    { id: 'typed', label: 'Typed', sub: 'Type, cut, repeat · 5s', T: 5000 },
    { id: 'wind', label: 'Gust', sub: 'Wind sweeps through · 4s', T: 4000 },
    { id: 'reach', label: 'Reach', sub: 'Stems follow a light · 6s', T: 6000 },
    { id: 'scatter', label: 'Scatter', sub: 'Random bloom, fade · 6s', T: 6000 },
    { id: 'visit', label: 'Visitor', sub: 'Butterfly drops by · 7s', T: 7000 }
  ],
  palettes: [
    ['Rose noir', '#000000', '#FF1400', '#3257FF', '#FFB4A8', '#FFFFFF'],
    ['Paper', '#F3EEE4', '#FF3B1F', '#1C2B8F', '#FFD2C4', '#111111'],
    ['Midnight', '#0D1B4C', '#FF5A4E', '#9FB4FF', '#FFD6CF', '#FFFFFF'],
    ['Citrus', '#0E1A12', '#FF8A00', '#1FA463', '#FFE2B8', '#FFF6E8'],
    ['Orchid', '#140A1F', '#E63CFF', '#2FB8A6', '#F9D1FF', '#FFFFFF'],
    ['Moss', '#133A2A', '#FFB7C5', '#7FD18B', '#FFFFFF', '#F6F1E7'],
    ['Tomato', '#FF1400', '#FFF1E0', '#0B0B0B', '#FF1400', '#000000'],
    ['Butter', '#FFE9A8', '#E4002B', '#0F5132', '#FFC2C2', '#1A1A1A'],
    ['Blush', '#FAD4D8', '#C8102E', '#274690', '#FFE3E6', '#1A1A1A'],
    ['Mono', '#000000', '#F2F2F2', '#6E6E6E', '#000000', '#FFFFFF']
  ],
  boil: { stepMs: 120, computeAmp: S => Math.max(0.8, S * 0.01), rotAmp: 0.035 },
  stem: { style: 'vine', width: 0.022, thornLen: 0.045, thornW: 0.022 },
  leafOpts: {},
  faceTurn: { reach: 300, minD: 40, lerp: 0.09, reachMin: 260, reachMul: 3.2, leanLerp: 0.07 },
  bounce: { maxT: 2.5, damp: 3.2, freq: 11, ampX: 0.07, ampY: 0.035 },
  sway: null,
  particles: 'none',
  butterfly: { mode: 'fixed' },
  wither: 260,
  posterMotion: { breatheRot: 0.12, reachOrbKey: 'line', reachOrbScale: 0.09 },
  growth: {
    style: 'vine',
    bloomProb: [0.3, 0.3],
    leafyRange: [0.6, 0.8],
    leanRange: [-0.5, 0.6],
    bigRange: [0.85, 0.45],
    curvyRange: [0.8, 0.6],
    bridgeProb: [0.45, 0.35],
    vineAmp: [0.35, 0.45],
    vineWaves: [1, 1.6],
    vineBend: 1.2,
    minDur: 320,
    durMul: 620,
    thorns: { maxCount: 2.5, uRange: [0.15, 0.65] },
    leafCfg: [2.8, 0.25, 0.6, 0.55, 0.5, 0.14, 0.2, 1.2],
    fanCutoff: 0.45,
    leafCutoff: 0.6,
    defaultBloomTip: 'rose',
    bloomKinds: ['rose'],
    firstLetterTip: 'rose',
    bridgeTip: r => (r() < 0.5 ? 'curl' : r() < 0.5 ? 'leaf' : 'rose'),
    endTip: (r, i) => (i === 0 || r() < 0.5 ? 'rose' : 'fan'),
    pickSpecies: () => 'rose',
    makeBloom(r, p, o, kind, tp, ta, td, tl, nid) {
      const R = (0.13 + r() * 0.15) * p.big * (o.depth ? 0.75 : 1);
      const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
      const layer = over ? (r() < 0.22 ? 1 : 0) : (r() < 0.6 ? 1 : tl);
      const primary = {
        t: 'rose',
        id: nid(),
        x: tp[0],
        y: tp[1],
        R,
        rot: (r() - 0.5) * 1.0,
        ph1: r() * 6.28,
        ph2: r() * 6.28,
        turns: 1.8 + r() * 1,
        layer,
        d0: td
      };
      let extra = null;
      if (r() < 0.2) {
        const oo = ta + (r() < 0.5 ? 1 : -1) * 1.3;
        extra = {
          t: 'rose',
          id: nid(),
          x: tp[0] + Math.cos(oo) * R * 1.4,
          y: tp[1] + Math.sin(oo) * R * 1.4,
          R: R * (0.6 + r() * 0.3),
          rot: (r() - 0.5) * 1.2,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          turns: 1.8 + r(),
          layer,
          d0: td + 120
        };
      }
      return { primary, extra };
    }
  },
  ui: {
    fineStart: 'type to grow',
    cutAction: 'space cuts',
    backspaceAction: 'backspace withers',
    enterAction: 'enter clears',
    regrowLabel: 'Regrow garden',
    inputAriaLabel: 'Type to grow a garden',
    twoDotSwatch: true,
    setTintVars: true,
    syncPageBg: false,
    dynamicModeStyles: false,
    staticInactiveSwatchBorder: '#3A3A3A'
  }
};

registerTheme(typeGardenTheme);
