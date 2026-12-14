import { registerTheme } from '../core/registry.js';
import { at } from '../core/math.js';

export const sunlitMeadowTheme = {
  id: 'sunlit-meadow',
  channel: 'tg-meadow-live',
  planting: { pick: r => r() < 0.5 ? 'poppy' : 'daisy', rotation: 0.7, petals: [10, 4], alt: 0.35 },
  title: 'Type Garden — Sunlit Meadow',
  exportSlug: 'sunlit-meadow',
  pngName: 'sunlit-meadow.png',
  svgName: 'sunlit-meadow.svg',
  posterPrefix: 'meadow-',
  defaultText: 'in bloom',
  defaultSeed: 7,
  font: {
    css: '"Fraunces",Georgia,serif',
    svgFamily: 'Fraunces, Georgia, serif',
    gfont: 'Fraunces:opsz,wght@9..144,700'
  },
  presets: [
    { id: 'breathe', label: 'Breathe', sub: 'Meadow breeze · 4s', T: 4000 },
    { id: 'grow', label: 'Grow & wither', sub: 'Bloom, then back · 6s', T: 6000 },
    { id: 'typed', label: 'Typed', sub: 'Type, cut, repeat · 5s', T: 5000 },
    { id: 'wind', label: 'Gust', sub: 'Wind sweeps through · 4s', T: 4000 },
    { id: 'reach', label: 'Reach', sub: 'Stems follow a sunbeam · 6s', T: 6000 },
    { id: 'scatter', label: 'Scatter', sub: 'Random bloom, fade · 6s', T: 6000 },
    { id: 'visit', label: 'Visitor', sub: 'Butterfly drops by · 7s', T: 7000 }
  ],
  palettes: [
    ['Sunlit meadow', '#F6F1E6', '#E04D2E', '#2D5A3C', '#FFF7E4', '#1F241E', '#EEA727'],
    ['Pressed paper', '#EFE7D6', '#C83E4D', '#355070', '#FFF8EC', '#1D1B18', '#E29D26'],
    ['Deep forest', '#0F241B', '#FF6B4A', '#6BBF84', '#FFE5A3', '#F5EFE2', '#FFD166'],
    ['Golden hour', '#FCE7B2', '#D9381E', '#1E5631', '#FFF6DF', '#1D1A14', '#2B59C3'],
    ['Bluebell wood', '#EAEFF2', '#4361EE', '#2A6F4E', '#FFFDF5', '#16202A', '#FF758F'],
    ['Terracotta', '#2B1810', '#F4A261', '#7FA979', '#FFF1D0', '#FAF3E0', '#FFD166'],
    ['Lavender haze', '#F2EBF5', '#7B2CBF', '#3A6B4C', '#FFF6FE', '#1F1629', '#E05780'],
    ['Midnight meadow', '#0D1829', '#FFB7C5', '#7FD18B', '#FFF6DE', '#F4F1EA', '#FFD166'],
    ['Sage & chalk', '#D8E2DC', '#D64045', '#1D3557', '#FFF8F0', '#1B2420', '#E69F24'],
    ['Rose noir', '#000000', '#FF1400', '#3257FF', '#FFB4A8', '#FFFFFF', '#FFD23F']
  ],
  boil: { stepMs: 210, computeAmp: S => Math.max(0.45, S * 0.0055), rotAmp: 0.018 },
  stem: { style: 'vine', width: 0.022, thornLen: 0.04, thornW: 0.02 },
  leafOpts: {},
  faceTurn: { reach: 300, minD: 40, lerp: 0.08, reachMin: 260, reachMul: 3.2, leanLerp: 0.07 },
  bounce: { maxT: 2.5, damp: 3.0, freq: 10, ampX: 0.065, ampY: 0.03 },
  sway: { freq: 1.15, ampX: 0.014, ampY: 0.004, yFreqMult: 0.75 },
  particles: 'none',
  butterfly: { mode: 'contrast', darkSpotKey: 'text' },
  wither: 260,
  posterMotion: { breatheRot: 0.11, reachOrbKey: 'accent', reachOrbScale: 0.09 },
  growth: {
    style: 'vine',
    wordMix: roll => (roll < 0.4 ? 'poppy' : roll < 0.75 ? 'daisy' : 'mixed'),
    bloomProb: [0.36, 0.28],
    leafyRange: [0.65, 0.75],
    leanRange: [-0.5, 0.55],
    bigRange: [0.88, 0.42],
    curvyRange: [0.8, 0.55],
    bridgeProb: [0.45, 0.35],
    vineAmp: [0.34, 0.42],
    vineWaves: [1, 1.5],
    vineBend: 1.15,
    minDur: 340,
    durMul: 640,
    thorns: { chance: 0.45, maxCount: 2, uRange: [0.2, 0.55] },
    leafCfg: [2.8, 0.24, 0.62, 0.55, 0.5, 0.14, 0.2, 1.2],
    fanCutoff: 0.45,
    leafCutoff: 0.62,
    defaultBloomTip: 'bloom',
    bloomKinds: ['bloom', 'poppy', 'daisy', 'bell'],
    firstLetterTip: 'bloom',
    downCfg: [0.4, -0.1, 0.35, 0.8, 0.35, 0.35, 160, r => (r() < 0.6 ? 'bell' : null)],
    bridgeTip: r => (r() < 0.48 ? 'curl' : r() < 0.5 ? 'leaf' : 'bloom'),
    endCfg: [0.6, 0.9, 0.5, 0.4, 0.45, 90],
    endTip: (r, i) => (i === 0 || r() < 0.55 ? 'bloom' : 'fan'),
    branchProb: 0.32,
    pickSpecies(r, p) {
      const u = r();
      if (p.mix === 'poppy') return u < 0.52 ? 'poppy' : u < 0.82 ? 'daisy' : 'bell';
      if (p.mix === 'daisy') return u < 0.52 ? 'daisy' : u < 0.82 ? 'poppy' : 'bell';
      return u < 0.36 ? 'poppy' : u < 0.72 ? 'daisy' : 'bell';
    },
    makeBloom(r, p, o, kind, tp, ta, td, tl, nid, P) {
      const R = (0.13 + r() * 0.14) * p.big * (o.depth ? 0.78 : 1) * (kind === 'bell' ? 0.9 : 1);
      const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
      const layer = over ? (r() < 0.22 ? 1 : 0) : (r() < 0.6 ? 1 : tl);
      const ph1 = r() * 6.28;
      const ph2 = r() * 6.28;
      const petals = 10 + Math.floor(r() * 4);
      const alt = r() < 0.35;
      const rot = kind === 'bell' ? ta + Math.PI * 0.5 + (r() - 0.5) * 0.45 : (r() - 0.5) * 0.9;
      const primary = { t: kind, id: nid(), x: tp[0], y: tp[1], R, rot, ph1, ph2, petals, alt, layer, d0: td };
      let extra = null;
      if (kind === 'bell' && r() < 0.55) {
        const [bp, ba] = at(P, 0.76);
        extra = {
          t: 'bell',
          id: nid(),
          x: bp[0],
          y: bp[1],
          R: R * 0.72,
          rot: ba + Math.PI * 0.55 + (r() < 0.5 ? 0.25 : -0.25),
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          alt: !alt,
          layer,
          d0: td - 80
        };
      } else if (kind !== 'bell' && r() < 0.24) {
        const oo = ta + (r() < 0.5 ? 1 : -1) * 1.25;
        const comp = kind === 'poppy' ? (r() < 0.5 ? 'bell' : 'daisy') : 'daisy';
        extra = {
          t: comp,
          id: nid(),
          x: tp[0] + Math.cos(oo) * R * 1.35,
          y: tp[1] + Math.sin(oo) * R * 1.35,
          R: R * (0.58 + r() * 0.25),
          rot: (r() - 0.5) * 1.1,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          petals: 9 + Math.floor(r() * 4),
          alt: r() < 0.5,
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
    regrowLabel: 'Regrow meadow',
    inputAriaLabel: 'Type to grow a meadow',
    twoDotSwatch: false,
    setTintVars: true,
    syncPageBg: true,
    dynamicModeStyles: true,
    lightBorderCol: 'rgba(31, 36, 30, 0.24)',
    darkBorderCol: 'rgba(255, 255, 255, 0.22)'
  }
};

registerTheme(sunlitMeadowTheme);
