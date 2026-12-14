import { registerTheme } from '../core/registry.js';

export const lotusPondTheme = {
  id: 'lotus-pond',
  channel: 'tg-lotus-live',
  planting: { pick: r => r() < 0.55 ? 'lotus' : 'lily', rotation: 0.6, petals: [8, 3], alt: 0.3 },
  extraColor: 'ripple',
  title: 'Type Garden — Lotus Pond',
  exportSlug: 'lotus-pond',
  pngName: 'lotus-pond.png',
  svgName: 'lotus-pond.svg',
  posterPrefix: 'lotus-pond-',
  defaultText: 'still water',
  defaultSeed: 11,
  font: {
    css: '"Cormorant Garamond",Georgia,serif',
    svgFamily: 'Cormorant Garamond, Georgia, serif',
    gfont: 'Cormorant+Garamond:wght@700'
  },
  presets: [
    { id: 'breathe', label: 'Float', sub: 'Pond drift · 4s', T: 4000 },
    { id: 'grow', label: 'Grow & wither', sub: 'Bloom, then back · 6s', T: 6000 },
    { id: 'typed', label: 'Typed', sub: 'Type, cut, repeat · 5s', T: 5000 },
    { id: 'wind', label: 'Ripple gust', sub: 'Breeze skims pond · 4s', T: 4000 },
    { id: 'reach', label: 'Firefly', sub: 'Blooms follow light · 6s', T: 6000 },
    { id: 'scatter', label: 'Scatter', sub: 'Random bloom, fade · 6s', T: 6000 },
    { id: 'visit', label: 'Visitor', sub: 'Butterfly drops by · 7s', T: 7000 }
  ],
  palettes: [
    ['Jade pond', '#091E22', '#FF7B89', '#2E9E7A', '#FFE8C8', '#F6F3EA', '#FFD166', '#12353B'],
    ['Koi ink', '#0B1320', '#FF5938', '#48A999', '#FFF1D6', '#F4F6F8', '#FFB703', '#15243A'],
    ['Morning mist', '#EBF2F0', '#D94F70', '#2D6A5B', '#FFF9EB', '#142422', '#E8A838', '#D3E2DD'],
    ['Moonlit lotus', '#111026', '#F4B8E4', '#52B788', '#FFF8EB', '#F3F0FA', '#90E0EF', '#1D1B40'],
    ['Celadon', '#DCE8E2', '#C9425B', '#1F5C4E', '#FFFDF5', '#132621', '#3A6EA5', '#C5DAD0'],
    ['Monsoon dusk', '#1C1924', '#FF758F', '#5E9E8B', '#FFE8D6', '#F7EFEA', '#F4A261', '#2B2639'],
    ['Sunlit lily', '#F5EFE0', '#2E6F95', '#2A7254', '#FFFDF7', '#182420', '#E06D53', '#E2DAC2'],
    ['Emerald basin', '#0A291F', '#FFF0DB', '#57CC99', '#FFB4A2', '#F7FBF8', '#FFD166', '#133F30'],
    ['Amber koi', '#1F120E', '#FF8C42', '#4EA88A', '#FFF3DF', '#FAF2EA', '#FFD166', '#311E18'],
    ['Silver rain', '#101418', '#E5E9EC', '#6C8A82', '#9FB4FF', '#FFFFFF', '#A8DADC', '#1C242B']
  ],
  boil: { stepMs: 220, computeAmp: S => Math.max(0.4, S * 0.0045), rotAmp: 0.015 },
  stem: { style: 'vine', width: 0.022 },
  leafOpts: { bendAmp: 0.14, hwFactor: 0.13, hwExp: 0.72, veinSpan: 0.74, veinScale: 0.028 },
  faceTurn: { reach: 300, minD: 40, lerp: 0.08, reachMin: 260, reachMul: 3.2, leanLerp: 0.07 },
  bounce: { maxT: 2.5, damp: 3.0, freq: 9.5, ampX: 0.06, ampY: 0.028 },
  sway: { freq: 1.05, ampX: 0.015, ampY: 0.005, yFreqMult: 0.85 },
  ripples: true,
  particles: 'none',
  butterfly: { mode: 'contrast', darkSpotKey: 'text' },
  wither: 260,
  posterMotion: { breatheRot: 0.1, reachOrbKey: 'accent', reachOrbScale: 0.085 },
  growth: {
    style: 'vine',
    wordMix: roll => (roll < 0.42 ? 'lotus' : roll < 0.72 ? 'lily' : 'mixed'),
    bloomProb: [0.38, 0.28],
    leafyRange: [0.65, 0.75],
    leanRange: [-0.5, 0.5],
    bigRange: [0.9, 0.42],
    curvyRange: [0.72, 0.55],
    bridgeProb: [0.45, 0.35],
    vineAmp: [0.28, 0.38],
    vineWaves: [1, 1.4],
    vineBend: 1.05,
    minDur: 360,
    durMul: 650,
    thorns: null,
    padProb: 0.45,
    tipPadProb: 0.45,
    leafCfg: [2.6, 0.22, 0.62, 0.45, 0.45, 0.16, 0.22, 1.0],
    fanCfg: [0.55, 0.3, 0.22, 0.22, 0.7],
    tipLeafL: [0.18, 0.18],
    fanCutoff: 0.48,
    leafCutoff: 0.65,
    defaultBloomTip: 'bloom',
    bloomKinds: ['bloom', 'lotus', 'lily', 'iris', 'cattail'],
    firstLetterTip: 'lotus',
    upCfg: [0.28, 0.65, 0.62, 0.5, 130],
    downCfg: [0.38, -0.06, 0.25, 0.9, 0.3, 0.28, 160, r => (r() < 0.55 ? 'leaf' : 'lily')],
    bridgeTip: r => (r() < 0.45 ? 'curl' : r() < 0.5 ? 'leaf' : 'bloom'),
    leftCfg: [0.35, 1.1, 0.45, 0.3, 120, r => (r() < 0.4 ? 'leaf' : 'curl')],
    tendCfg: [0.42, 1.3, 0.45, 0.25, 'curl'],
    endCfg: [0.55, 0.85, 0.45, 0.4, 0.45, 90],
    endTip: (r, i) => (i === 0 ? 'lotus' : r() < 0.65 ? 'bloom' : 'fan'),
    branchProb: 0.32,
    branchCfg: [0.35, 0.35, 0.65, 0.4, 0.35, 0.22],
    posterBounds: { bottomOffset: 0.14, padRMul: 1.55 },
    pickSpecies(r, p) {
      const u = r();
      if (p.mix === 'lotus') return u < 0.52 ? 'lotus' : u < 0.78 ? 'lily' : u < 0.92 ? 'iris' : 'cattail';
      if (p.mix === 'lily') return u < 0.48 ? 'lily' : u < 0.78 ? 'lotus' : u < 0.92 ? 'iris' : 'cattail';
      return u < 0.38 ? 'lotus' : u < 0.68 ? 'lily' : u < 0.88 ? 'iris' : 'cattail';
    },
    makeBloom(r, p, o, kind, tp, ta, td, tl, nid) {
      const R = (0.14 + r() * 0.14) * p.big * (o.depth ? 0.78 : 1);
      const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
      const layer = over ? (r() < 0.22 ? 1 : 0) : (r() < 0.6 ? 1 : tl);
      const ph1 = r() * 6.28;
      const ph2 = r() * 6.28;
      const petals = 8 + Math.floor(r() * 3);
      const alt = r() < 0.28;
      const rot = kind === 'cattail' ? ta + Math.PI * 0.5 : (r() - 0.5) * 0.65;
      const primary = { t: kind, id: nid(), x: tp[0], y: tp[1], R, rot, ph1, ph2, petals, alt, layer, d0: td };
      let extra = null;
      if ((kind === 'lotus' || kind === 'lily') && r() < 0.25) {
        const oo = ta + (r() < 0.5 ? 1 : -1) * 1.3;
        const comp = kind === 'lotus' ? 'lily' : 'lotus';
        extra = {
          t: comp,
          id: nid(),
          x: tp[0] + Math.cos(oo) * R * 1.38,
          y: tp[1] + Math.sin(oo) * R * 1.38,
          R: R * (0.58 + r() * 0.24),
          rot: (r() - 0.5) * 0.8,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          petals: 8 + Math.floor(r() * 2),
          alt: r() < 0.4,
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
    regrowLabel: 'Regrow pond',
    inputAriaLabel: 'Type to grow a lotus pond',
    twoDotSwatch: false,
    setTintVars: true,
    syncPageBg: true,
    dynamicModeStyles: true,
    lightBorderCol: 'rgba(20, 36, 34, 0.22)',
    darkBorderCol: 'rgba(246, 243, 234, 0.22)'
  }
};

registerTheme(lotusPondTheme);
