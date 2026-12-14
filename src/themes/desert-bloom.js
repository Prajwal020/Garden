import { registerTheme } from '../core/registry.js';

export const desertBloomTheme = {
  id: 'desert-bloom',
  channel: 'tg-desert-live',
  planting: { pick: () => 'cactusFlower', rotation: 0.6, alt: 0.4 },
  title: 'Type Garden — Desert Bloom',
  exportSlug: 'desert-bloom',
  pngName: 'desert-bloom.png',
  svgName: 'desert-bloom.svg',
  posterPrefix: 'desert-bloom-',
  defaultText: 'arid bloom',
  defaultSeed: 19,
  font: {
    css: '"Space Grotesk",sans-serif',
    svgFamily: 'Space Grotesk, sans-serif',
    gfont: 'Space+Grotesk:wght@700'
  },
  presets: [
    { id: 'breathe', label: 'Heat shimmer', sub: 'Subtle sway · 3.5s', T: 3500 },
    { id: 'grow', label: 'Grow & wither', sub: 'Sprout, then back · 6s', T: 6000 },
    { id: 'typed', label: 'Typed', sub: 'Type, bloom, repeat · 5s', T: 5000 },
    { id: 'wind', label: 'Dust gust', sub: 'Dry breeze · 4s', T: 4000 },
    { id: 'reach', label: 'Sun arc', sub: 'Follows desert sun · 6s', T: 6000 },
    { id: 'scatter', label: 'Scatter', sub: 'Random bloom, fade · 6s', T: 6000 },
    { id: 'visit', label: 'Visitor', sub: 'Butterfly drops by · 7s', T: 7000 }
  ],
  palettes: [
    ['Sonoran sun', '#F3E3C3', '#E64827', '#2B6A4F', '#FFF8EC', '#1D1712', '#E89005'],
    ['Terracotta', '#D96B43', '#FFF3DF', '#1A4331', '#E89005', '#1C110C', '#FFD166'],
    ['Mesa dusk', '#2A161D', '#FF5C8A', '#529972', '#FFF1E6', '#FAF0EA', '#FFB703'],
    ['Joshua night', '#0F1512', '#F3A712', '#4D9078', '#FFF8EB', '#F4F1E8', '#FF595E'],
    ['Mojave clay', '#EAD2C1', '#C81D4E', '#355E4B', '#FFF9F2', '#231614', '#E07A22'],
    ['Chalk desert', '#F4F4F0', '#E63946', '#1D4E4E', '#FFFDF8', '#141A18', '#F4A261'],
    ['Twilight canyon', '#1B1A2E', '#FF758F', '#55A67E', '#FFE8D6', '#F8F4F0', '#FFD166'],
    ['Saguaro ink', '#111914', '#FF5400', '#74C69D', '#FFF9EB', '#F2F5EE', '#FFBD00'],
    ['Ochre paper', '#E9C46A', '#9B2226', '#1D4D3B', '#FFFDF4', '#1E1A12', '#E76F51'],
    ['Mono desert', '#0C0C0C', '#FFFFFF', '#6E7A71', '#0C0C0C', '#FFFFFF', '#BDBDBD']
  ],
  boil: { stepMs: 190, computeAmp: S => Math.max(0.45, S * 0.005), rotAmp: 0.015 },
  stem: { style: 'desert', width: 0.048, veinRatio: 0.14 },
  leafOpts: {},
  faceTurn: {
    reach: 280,
    minD: 45,
    lerp: 0.06,
    reachMin: 240,
    reachMul: 2.8,
    leanLerp: 0.05,
    leanMaxH: 2.2,
    leanQ: 0.4,
    leanL: 0.4,
    leanX: 0.05,
    leanY: 0.025
  },
  bounce: { maxT: 1.6, damp: 4.8, freq: 14, ampX: 0.04, ampY: 0 },
  sway: null,
  particles: 'none',
  butterfly: { mode: 'contrast', darkSpotKey: 'text' },
  wither: 240,
  posterMotion: { breatheRot: 0.06, reachOrbKey: 'accent', reachOrbScale: 0.09 },
  growth: {
    style: 'desert',
    posterBounds: { stemR: 0.04, bloomRMul: 1.25 }
  },
  ui: {
    fineStart: 'type to sprout',
    cutAction: 'space blooms',
    backspaceAction: 'backspace withers',
    enterAction: 'enter clears',
    regrowLabel: 'Regrow desert',
    inputAriaLabel: 'Type to grow desert cacti',
    twoDotSwatch: false,
    setTintVars: false,
    syncPageBg: true,
    dynamicModeStyles: true,
    lightBorderCol: 'rgba(29, 23, 18, 0.24)',
    darkBorderCol: 'rgba(255, 255, 255, 0.22)'
  }
};

registerTheme(desertBloomTheme);
