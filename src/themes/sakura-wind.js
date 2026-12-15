import { registerTheme } from '../core/registry.js';

export const sakuraWindTheme = {
  id: 'sakura-wind',
  channel: 'tg-sakura-live',
  planting: { pick: () => 'sakura', rotation: 0.7, alt: 0.35 },
  emission: { onSpace: 11, onWither: 5, onTap: 7, onSwipe: 2, offsetY: 0.55 },
  title: 'Type Garden — Sakura Wind',
  exportSlug: 'sakura-wind',
  pngName: 'sakura-wind.png',
  svgName: 'sakura-wind.svg',
  posterPrefix: 'sakura-wind-',
  defaultText: 'sakura wind',
  defaultSeed: 14,
  seasons: {
    spring: { label: 'Spring · Cherry blossoms', palette: 0 },
    summer: { label: 'Summer · Green canopy', palette: 3, foliage: ['#84B556','#47896A','#B3CC70'] },
    autumn: { label: 'Autumn · Falling leaves', palette: 7, foliage: ['#C74E28','#E98A32','#ECB346'], weather: 'leaves' },
    winter: { label: 'Winter · Light snow', palette: 8, weather: 'snow' }
  },
  font: {
    css: '"Bodoni Moda",Georgia,serif',
    svgFamily: 'Bodoni Moda, Georgia, serif',
    gfont: 'Bodoni+Moda:opsz,wght@6..96,700'
  },
  presets: [
    { id: 'breathe', label: 'Petal drift', sub: 'Soft fall · 4s', T: 4000 },
    { id: 'grow', label: 'Bloom & fall', sub: 'Open, then back · 6s', T: 6000 },
    { id: 'typed', label: 'Typed', sub: 'Type, cut, repeat · 5s', T: 5000 },
    { id: 'wind', label: 'Spring gust', sub: 'Wind sheds petals · 4s', T: 4000 },
    { id: 'reach', label: 'Lantern', sub: 'Follows warm orb · 6s', T: 6000 },
    { id: 'scatter', label: 'Scatter', sub: 'Random bloom, fade · 6s', T: 6000 },
    { id: 'visit', label: 'Visitor', sub: 'Butterfly drops by · 7s', T: 7000 }
  ],
  palettes: [
    ['Sakura night', '#140F16', '#FFB7C5', '#6E4E5A', '#D9386A', '#FAF4F6', '#FFE5ED'],
    ['Spring sky', '#EDF4F7', '#F2849E', '#4F3B36', '#B51748', '#1D181A', '#FFCCD8'],
    ['Dawn mist', '#F7ECEE', '#E86A8D', '#5D4037', '#9D174D', '#22181C', '#FBCFE8'],
    ['Kyoto moss', '#12221C', '#FFC2D1', '#7D6857', '#E11D48', '#F6F3EC', '#FFE5EC'],
    ['Twilight blue', '#0E172E', '#FF9EB5', '#5C647E', '#F43F5E', '#F8FAFC', '#FFDCE6'],
    ['Ume plum', '#240B14', '#FF7096', '#8D6E63', '#FFF0F3', '#FFF5F7', '#FFC2D1'],
    ['Paper ink', '#F4EFE6', '#D6456B', '#2B2523', '#FFF5F7', '#171413', '#F4A3B8'],
    ['Gold leaf', '#1B1610', '#FFD1DC', '#8C7051', '#D97706', '#FFFDF7', '#FFF0F3'],
    ['Moonlit snow', '#0A0D14', '#E8EEF5', '#64748B', '#F472B6', '#FFFFFF', '#FBCFE8'],
    ['Rose noir', '#000000', '#FF1400', '#3257FF', '#FFB4A8', '#FFFFFF', '#FFD2C4']
  ],
  boil: { stepMs: 180, computeAmp: S => Math.max(0.5, S * 0.006), rotAmp: 0.02 },
  stem: { style: 'branch', width: 0.022, depthW: 0.65, baseW: 1.15 },
  leafOpts: { bendAmp: 0.14, hwFactor: 0.2, hwExp: 0.8 },
  faceTurn: {
    reach: 300,
    minD: 40,
    lerp: 0.08,
    reachMin: 260,
    reachMul: 3.2,
    leanLerp: 0.07,
    leanX: 0.09,
    leanY: 0.045
  },
  bounce: { maxT: 2.2, damp: 3.4, freq: 10, ampX: 0.055, ampY: 0.025 },
  sway: { freq: 1.2, ampX: 0.012, ampY: 0 },
  particles: 'petals',
  butterfly: { mode: 'contrast', darkSpotKey: 'line' },
  wither: 260,
  posterMotion: { breatheX: 0.028, breatheRot: 0.11, reachOrbKey: 'accent', reachOrbScale: 0.09 },
  growth: {
    style: 'branch',
    bloomProb: [0.52, 0.25],
    leafyRange: [0.45, 0.5],
    leanRange: [-0.5, 0.65],
    bigRange: [0.9, 0.4],
    curvyRange: null,
    bridgeProb: [0.42, 0.32],
    minDur: 300,
    durMul: 580,
    depthW: 0.65,
    baseW: 1.15,
    thorns: null,
    branchBuds: true,
    weave: { maxCuts: 2.5, minCut: 0.18, spanCut: 0.65, gapProb: 0.25, gapSpan: 0 },
    leafCfg: [1.8, 0.25, 0.6, 0.55, 0.5, 0.12, 0.14, 0.9],
    fanCfg: [0.6, 0.3, 0.2, 0.2, 0.8],
    tipLeafL: [0.14, 0.14],
    budCutoff: 0.72,
    defaultBloomTip: 'sakura',
    bloomKinds: ['sakura'],
    firstLetterTip: 'sakura',
    upCfg: [0.28, 0.7, 0.62, 0.48, 120],
    downCfg: [0.35, -0.12, 0.3, 0.7, 0.34, 0.3, 150, null],
    bridgeBulge: [0.35, 0.38],
    bridgePts: 30,
    bridgeTip: r => (r() < 0.6 ? 'sakura' : 'bud'),
    leftCfg: [0.38, 1.1, 0.45, 0.28, 110, () => 'sakura'],
    tendCfg: [0.4, 1.2, 0.42, 0.22, 'bud'],
    endCfg: [0.55, 0.85, 0.48, 0.4, 0.42, 85],
    endTip: () => 'sakura',
    branchProb: 0.42,
    branchCfg: [0.35, 0.38, 0.55, 0.45, 0.4, 0.22],
    pickSpecies: () => 'sakura',
    makeBloom(r, p, o, kind, tp, ta, td, tl, nid) {
      const R = (0.12 + r() * 0.12) * p.big * (o.depth ? 0.78 : 1);
      const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
      const layer = over ? (r() < 0.22 ? 1 : 0) : (r() < 0.65 ? 1 : tl);
      const primary = {
        t: 'sakura',
        id: nid(),
        x: tp[0],
        y: tp[1],
        R,
        rot: (r() - 0.5) * 1.0,
        ph1: r() * 6.28,
        ph2: r() * 6.28,
        alt: r() < 0.38,
        layer,
        d0: td
      };
      let extra = null;
      if (r() < 0.42) {
        const oo = ta + (r() < 0.5 ? 1 : -1) * 1.15;
        extra = {
          t: 'sakura',
          id: nid(),
          x: tp[0] + Math.cos(oo) * R * 1.25,
          y: tp[1] + Math.sin(oo) * R * 1.25,
          R: R * (0.68 + r() * 0.24),
          rot: (r() - 0.5) * 1.1,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          alt: r() < 0.45,
          layer,
          d0: td + 100
        };
      }
      return { primary, extra };
    }
  },
  ui: {
    fineStart: 'type to bloom',
    cutAction: 'space sheds',
    backspaceAction: 'backspace shakes',
    enterAction: 'enter clears',
    regrowLabel: 'Regrow branches',
    inputAriaLabel: 'Type to grow sakura branches',
    twoDotSwatch: false,
    setTintVars: false,
    syncPageBg: true,
    dynamicModeStyles: true,
    lightBorderCol: 'rgba(29, 24, 26, 0.22)',
    darkBorderCol: 'rgba(250, 244, 246, 0.22)'
  }
};

registerTheme(sakuraWindTheme);
