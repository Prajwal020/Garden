// Templates supply editable values. Rendering only depends on the resulting config.
export const occasions = {
  custom: { label: 'Custom' },
  romantic: {
    label: 'Romantic', liveText: 'I love you', palette: 4, fontId: 'bodoni',
    species: ['rose','sakura'], particles: 'petals', order: 'center', pace: 80
  },
  thanks: {
    label: 'Thank-you', liveText: 'thank you', palette: 1, fontId: 'fraunces',
    species: ['daisy','poppy'], particles: 'none', order: 'words', pace: 80
  },
  birthday: {
    label: 'Birthday', liveText: 'happy\nbirthday', palette: 7, fontId: 'syne',
    species: ['aster','daisy','rose'], particles: 'spores', order: 'forward', pace: 125
  },
  anniversary: {
    label: 'Anniversary', liveText: 'another year\nwith you', palette: 8, fontId: 'cormorant',
    species: ['lotus','rose'], particles: 'petals', order: 'words', pace: 75
  },
  congratulations: {
    label: 'Congratulations', liveText: 'you did it!', palette: 2, fontId: 'playfair',
    species: ['lily','aster','daisy'], particles: 'spores', order: 'center', pace: 115
  }
};

export const orders = { forward: 'Left to right', reverse: 'Right to left', center: 'Centre out', words: 'Word by word' };
export const frames = { sprig:'Botanical', arch:'Garden arch', line:'Fine borders' };
export const cardSizes = {
  '1500x2100': '5 × 7 in', '2100x1500': '7 × 5 in',
  '1200x1800': '4 × 6 in', '1500x1500': '5 × 5 in'
};
export const artSizes = {
  '1920x1080': '16:9 · desktop', '1080x1920': '9:16 · mobile', '1080x1350': '4:5 · portrait',
  '1500x1500': '1:1 · square', '1800x1200': '3:2 · landscape',
  '1170x2532': 'Phone · 1170 × 2532', '1290x2796': 'Phone · 1290 × 2796',
  '2048x2732': 'Tablet · 2048 × 2732', '2560x1440': 'QHD · 2560 × 1440',
  '3840x2160': '4K · 3840 × 2160', custom: 'Custom'
};
export const guides = { none: 'Off', clock: 'Lock screen', desktop: 'Desktop icons' };
export function validPage(w,h) {
  return [w,h].every(n => Number.isInteger(n) && n >= 16 && n <= 4096) && w*h <= 12000000;
}
export const initialCreative = Object.freeze({
  width:1080, height:1920, guide:'none', frame:'sprig', cardSize:'1500x2100', kind: 'garden', occasion: 'custom', order: 'forward', pace: 100 });

export function creation(config) {
  return config.mode === 'type' ? config.creative?.kind || 'garden' : 'garden';
}

export function isLetter(config) {
  return ['letter','card'].includes(creation(config));
}

export function pageSize(config) {
  if (creation(config) === 'card') return config.creative.cardSize.split('x').map(Number);
  if (creation(config) === 'art') return [config.creative.width,config.creative.height];
  return null;
}

export function templatePatch(config, occasion) {
  const creative = { ...config.creative, occasion };
  if (occasion === 'custom') return { creative };
  const { liveText, palette, fontId, species, particles, order, pace } = occasions[occasion];
  return {
    liveText, palette, fontId, species, particles, customColors: null,
    creative: { ...creative, order, pace }
  };
}
