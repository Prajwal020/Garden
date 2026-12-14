import { registerTheme } from '../core/registry.js';

export const studioTheme = {
  id: 'studio',
  channel: 'tg-studio-live',
  planting: { pick: (r, list) => list[Math.floor(r() * list.length)], rotation: 0.7, turns: 1.6, petals: [10, 4], alt: 0.35 },
  emission: { onSpace: 10, onChar: 4, onTap: 6, offsetY: 0.5 },
  title: 'Type Garden — Garden Studio',
  exportSlug: 'garden-studio',
  pngName: 'garden-studio.png',
  svgName: 'garden-studio.svg',
  posterPrefix: 'studio-',
  isStudio: true,
  compact: true,
  demoText: 'studio',
  altDemoText: 'wild type',
  defaultText: 'mix & grow',
  defaultSeed: 23,
  defaultFontId: 'fraunces',
  defaultSpecies: ['rose', 'poppy', 'lotus', 'sakura'],
  defaultParticles: 'spores',
  fonts: [
    { id: 'playfair', label: 'Playfair', css: '"Playfair Display",Georgia,serif', gfont: 'Playfair+Display:wght@700' },
    { id: 'fraunces', label: 'Fraunces', css: '"Fraunces",Georgia,serif', gfont: 'Fraunces:opsz,wght@9..144,700' },
    { id: 'cormorant', label: 'Cormorant', css: '"Cormorant Garamond",Georgia,serif', gfont: 'Cormorant+Garamond:wght@700' },
    { id: 'bodoni', label: 'Bodoni', css: '"Bodoni Moda",Georgia,serif', gfont: 'Bodoni+Moda:opsz,wght@6..96,700' },
    { id: 'syne', label: 'Syne', css: '"Syne",sans-serif', gfont: 'Syne:wght@700' },
    { id: 'space', label: 'Space Grotesk', css: '"Space Grotesk",sans-serif', gfont: 'Space+Grotesk:wght@700' }
  ],
  studioParticles: [
    { id: 'none', label: 'None' },
    { id: 'spores', label: 'Spores' },
    { id: 'petals', label: 'Petals' }
  ],
  presets: [
    { id: 'breathe', label: 'Breathe', sub: 'Slow sway · 3.5s', T: 3500 },
    { id: 'grow', label: 'Grow & wither', sub: 'Bloom, then back · 6s', T: 6000 },
    { id: 'typed', label: 'Typed', sub: 'Type, cut, repeat · 5s', T: 5000 },
    { id: 'wind', label: 'Gust', sub: 'Wind sweeps through · 4s', T: 4000 },
    { id: 'reach', label: 'Reach', sub: 'Stems follow a light · 6s', T: 6000 },
    { id: 'scatter', label: 'Scatter', sub: 'Random bloom, fade · 6s', T: 6000 },
    { id: 'visit', label: 'Visitor', sub: 'Butterfly drops by · 7s', T: 7000 }
  ],
  palettes: [
    ['Studio noir', '#0C0E10', '#FF4F38', '#3B82F6', '#FFD2C4', '#FFFFFF', '#FFD166'],
    ['Sunlit meadow', '#F6F1E6', '#E04D2E', '#2D5A3C', '#FFF7E4', '#1F241E', '#EEA727'],
    ['Jade pond', '#091E22', '#FF7B89', '#2E9E7A', '#FFE8C8', '#F6F3EA', '#FFD166'],
    ['Bioluminescent', '#05070D', '#D8FF3E', '#22D3EE', '#FFFFFF', '#F4F7FF', '#FF5C8A'],
    ['Sakura night', '#140F16', '#FFB7C5', '#6E4E5A', '#D9386A', '#FAF4F6', '#FFE5ED'],
    ['Sonoran sun', '#F3E3C3', '#E64827', '#2B6A4F', '#FFF8EC', '#1D1712', '#E89005'],
    ['Paper', '#F3EEE4', '#FF3B1F', '#1C2B8F', '#FFD2C4', '#111111', '#E89005'],
    ['Orchid', '#140A1F', '#E63CFF', '#2FB8A6', '#F9D1FF', '#FFFFFF', '#FFD166'],
    ['Moss', '#133A2A', '#FFB7C5', '#7FD18B', '#FFFFFF', '#F6F1E7', '#FFD166'],
    ['Rose noir', '#000000', '#FF1400', '#3257FF', '#FFB4A8', '#FFFFFF', '#FFD23F']
  ],
  defaultProps: { boil: 1, recoil: 20, density: 1, sway: 0.6, showHint: true },
  boil: { stepMs: 120, computeAmp: (S, amt) => Math.max(0.4, S * 0.008 * amt), rotAmp: 0.025 },
  stem: { style: 'vine', width: 0.022, thornLen: 0.042, thornW: 0.02 },
  leafOpts: {},
  faceTurn: { reach: 300, minD: 40, lerp: 0.09, reachMin: 260, reachMul: 3.2, leanLerp: 0.07 },
  bounce: { maxT: 2.5, damp: 3.2, freq: 11, ampX: 0.07, ampY: 0.035 },
  sway: { freq: 1.15, ampX: 0.015, ampY: 0 },
  particles: 'motes',
  butterfly: { mode: 'contrast', darkSpotKey: 'text' },
  wither: 260,
  posterMotion: { breatheRot: 0.12, reachOrbKey: 'line', reachOrbScale: 0.09 },
  growth: {
    style: 'vine',
    bloomProb: [0.36, 0.28],
    leafyRange: [0.6, 0.75],
    leanRange: [-0.5, 0.58],
    bigRange: [0.88, 0.42],
    curvyRange: [0.8, 0.55],
    bridgeProb: [0.45, 0.35],
    vineAmp: [0.34, 0.42],
    vineWaves: [1, 1.5],
    vineBend: 1.15,
    minDur: 320,
    durMul: 620,
    thorns: { maxCount: 2, uRange: [0.2, 0.6] },
    leafCfg: [2.6, 0.25, 0.6, 0.55, 0.5, 0.14, 0.19, 1.1],
    fanCutoff: 0.46,
    leafCutoff: 0.62,
    defaultBloomTip: 'bloom',
    bloomKinds: ['bloom'],
    firstLetterTip: 'bloom',
    bridgeTip: r => (r() < 0.5 ? 'curl' : r() < 0.5 ? 'leaf' : 'bloom'),
    endCfg: [0.6, 0.9, 0.5, 0.4, 0.45, 90],
    endTip: (r, i) => (i === 0 || r() < 0.6 ? 'bloom' : 'fan'),
    branchProb: 0.32,
    pickSpecies(r, p, speciesList) {
      const list = speciesList && speciesList.length ? speciesList : ['rose'];
      return list[Math.floor(r() * list.length)];
    },
    makeBloom(r, p, o, kind, tp, ta, td, tl, nid) {
      const R = (0.13 + r() * 0.14) * p.big * (o.depth ? 0.78 : 1);
      const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
      const layer = over ? (r() < 0.22 ? 1 : 0) : (r() < 0.62 ? 1 : tl);
      return {
        primary: {
          t: kind,
          id: nid(),
          x: tp[0],
          y: tp[1],
          R,
          rot: kind === 'cactus' ? ta + Math.PI * 0.5 : (r() - 0.5) * 0.9,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          turns: 1.8 + r() * 1,
          petals: 9 + Math.floor(r() * 5),
          alt: r() < 0.38,
          layer,
          d0: td
        },
        extra: null
      };
    }
  },
  ui: {
    fineStart: 'type to grow',
    cutAction: 'space cuts',
    backspaceAction: 'backspace withers',
    enterAction: 'enter clears',
    regrowLabel: 'Regrow garden',
    inputAriaLabel: 'Type to grow a custom studio garden',
    twoDotSwatch: false,
    setTintVars: false,
    syncPageBg: true,
    dynamicModeStyles: true,
    lightBorderCol: 'rgba(20, 20, 20, 0.24)',
    darkBorderCol: 'rgba(255, 255, 255, 0.22)'
  }
};

registerTheme(studioTheme);
