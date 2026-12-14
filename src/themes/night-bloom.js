import { registerTheme } from '../core/registry.js';

export const nightBloomTheme = {
  id: 'night-bloom',
  channel: 'tg-night-live',
  planting: { pick: r => r() < 0.55 ? 'aster' : 'moonflower', rotation: 0.8, petals: [12, 4], alt: 0.4 },
  emission: { onSpace: 14, onChar: 5, onTap: 8, offsetY: 0.5, charOffsetY: 0.55 },
  extraColor: 'halo',
  title: 'Type Garden — Night Bloom',
  exportSlug: 'night-bloom',
  pngName: 'night-bloom.png',
  svgName: 'night-bloom.svg',
  posterPrefix: 'night-bloom-',
  defaultText: 'night glow',
  defaultSeed: 9,
  font: {
    css: '"Syne",sans-serif',
    svgFamily: 'Syne, sans-serif',
    gfont: 'Syne:wght@700'
  },
  presets: [
    { id: 'breathe', label: 'Pulse', sub: 'Slow glow · 3.5s', T: 3500 },
    { id: 'grow', label: 'Grow & wither', sub: 'Bloom, then back · 6s', T: 6000 },
    { id: 'typed', label: 'Typed', sub: 'Type, cut, repeat · 5s', T: 5000 },
    { id: 'wind', label: 'Solar wind', sub: 'Wave sweeps through · 4s', T: 4000 },
    { id: 'reach', label: 'Magnet', sub: 'Follows glowing orb · 6s', T: 6000 },
    { id: 'scatter', label: 'Scatter', sub: 'Random bloom, fade · 6s', T: 6000 },
    { id: 'visit', label: 'Visitor', sub: 'Moth drops by · 7s', T: 7000 }
  ],
  palettes: [
    ['Bioluminescence', '#05070D', '#D8FF3E', '#22D3EE', '#FFFFFF', '#F4F7FF', '#FF5C8A', '#111B2E'],
    ['Ultraviolet', '#0A0514', '#E63CFF', '#38BDF8', '#FFF5FF', '#F8F6FF', '#D8FF3E', '#1F1135'],
    ['Abyssal coral', '#040C10', '#FF5C8A', '#2DD4BF', '#FFF0F5', '#ECFEFF', '#FDE047', '#0E242E'],
    ['Aurora mint', '#04120E', '#34D399', '#60A5FA', '#ECFDF5', '#F0FDF4', '#F472B6', '#0E2920'],
    ['Solar flare', '#0C0604', '#FF7A1A', '#A78BFA', '#FFF7ED', '#FFFBEB', '#38BDF8', '#26130C'],
    ['Neon lotus', '#080B18', '#F472B6', '#4ADE80', '#FFFFFF', '#F8FAFC', '#FACC15', '#161E3C'],
    ['Ghost orchid', '#07090C', '#E2E8F0', '#94A3B8', '#38BDF8', '#FFFFFF', '#A78BFA', '#161E29'],
    ['Deep plasma', '#0F0417', '#FF3366', '#00F5D4', '#FFFFFF', '#FDF4FF', '#FEE440', '#240B36'],
    ['Firefly dusk', '#0D1109', '#FACC15', '#4ADE80', '#FEF9C3', '#FAFCEB', '#FB7185', '#1F2914'],
    ['Paper nocturne', '#F1F5F9', '#2563EB', '#0F766E', '#FFFFFF', '#0F172A', '#E11D48', '#DCE5EF']
  ],
  boil: { stepMs: 120, computeAmp: S => Math.max(0.7, S * 0.008), rotAmp: 0.025 },
  stem: { style: 'vine', width: 0.02 },
  leafOpts: { hwFactor: 0.16, hwExp: 0.78, damping: 8, frequency: 16 },
  faceTurn: {
    reach: 360,
    minD: 35,
    lerp: 0.12,
    reachFn: S => Math.max(300, S * 3.5),
    leanLerp: 0.1,
    leanX: 0.13,
    leanY: 0.06
  },
  bounce: { maxT: 2.5, damp: 3.2, freq: 11, ampX: 0.07, ampY: 0.035 },
  sway: null,
  particles: 'spores',
  butterfly: { mode: 'fixed' },
  wither: 260,
  posterMotion: { breatheRot: 0.12, reachOrbKey: 'red', reachOrbScale: 0.085 },
  growth: {
    style: 'vine',
    depthW: 0.8,
    wordMix: roll => (roll < 0.45 ? 'aster' : roll < 0.78 ? 'moonflower' : 'mixed'),
    bloomProb: [0.36, 0.3],
    leafyRange: [0.6, 0.7],
    leanRange: [-0.5, 0.6],
    bigRange: [0.9, 0.45],
    curvyRange: [0.8, 0.6],
    bridgeProb: [0.45, 0.35],
    vineAmp: [0.35, 0.45],
    vineWaves: [1, 1.6],
    vineBend: 1.2,
    minDur: 280,
    durMul: 560,
    thorns: null,
    leafCfg: [2.5, 0.25, 0.6, 0.55, 0.5, 0.14, 0.19, 1.2],
    fanCutoff: 0.46,
    leafCutoff: 0.62,
    tipDelayFrac: 0.76,
    defaultBloomTip: 'bloom',
    bloomKinds: ['bloom', 'aster', 'moonflower', 'lantern'],
    firstLetterTip: 'bloom',
    upCfg: [0.3, 0.7, 0.6, 0.5, 110],
    downCfg: [0.4, -0.1, 0.35, 0.8, 0.35, 0.35, 150, r => (r() < 0.6 ? 'lantern' : null)],
    bridgeTip: r => (r() < 0.5 ? 'curl' : r() < 0.5 ? 'leaf' : 'bloom'),
    bridgeD0: 80,
    leftCfg: [0.4, 1.2, 0.45, 0.3, 110, () => 'curl'],
    endCfg: [0.6, 0.9, 0.5, 0.4, 0.45, 80],
    endTip: (r, i) => (i === 0 || r() < 0.6 ? 'bloom' : 'fan'),
    posterBounds: { bloomRMul: 1.18 },
    pickSpecies(r, p) {
      const u = r();
      if (p.mix === 'aster') return u < 0.52 ? 'aster' : u < 0.82 ? 'moonflower' : 'lantern';
      if (p.mix === 'moonflower') return u < 0.52 ? 'moonflower' : u < 0.82 ? 'aster' : 'lantern';
      return u < 0.4 ? 'aster' : u < 0.76 ? 'moonflower' : 'lantern';
    },
    makeBloom(r, p, o, kind, tp, ta, td, tl, nid) {
      const R = (0.14 + r() * 0.14) * p.big * (o.depth ? 0.78 : 1);
      const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
      const layer = over ? (r() < 0.22 ? 1 : 0) : (r() < 0.6 ? 1 : tl);
      const rot = kind === 'lantern' ? ta + Math.PI * 0.5 + (r() - 0.5) * 0.35 : (r() - 0.5) * 1.0;
      return {
        primary: {
          t: kind,
          id: nid(),
          x: tp[0],
          y: tp[1],
          R,
          rot,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          petals: 12 + Math.floor(r() * 5),
          alt: r() < 0.38,
          layer,
          d0: td
        },
        extra: null
      };
    }
  },
  ui: {
    fineStart: 'type to glow',
    cutAction: 'space cuts',
    backspaceAction: 'backspace withers',
    enterAction: 'enter clears',
    regrowLabel: 'Regrow blooms',
    inputAriaLabel: 'Type to grow night blooms',
    twoDotSwatch: false,
    setTintVars: false,
    syncPageBg: true,
    dynamicModeStyles: true,
    lightBorderCol: 'rgba(15, 23, 42, 0.24)',
    darkBorderCol: 'rgba(244, 247, 255, 0.22)'
  }
};

registerTheme(nightBloomTheme);
