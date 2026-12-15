// The editor and the project validator share ranges, units and defaults.
const range = (label, value, min, max, step = 1, unit = '') => ({ label, value, min, max, step, unit });
export const fields = {
  size: range('Type size', 100, 20, 180, 1, '%'),
  weight: range('Weight', 700, 700, 900, 10),
  spacing: range('Letter spacing', 0, -8, 50, 1, '%'),
  leading: range('Line height', 210, 90, 300, 5, '%'),
  align: { label: 'Alignment', value: 'center', options: ['left', 'center', 'right'] },
  x: range('Horizontal position', 0, -50, 50, 1, '%'),
  y: range('Vertical position', 0, -50, 50, 1, '%'),
  fit: { label: 'Auto-fit', value: true },
  bloom: range('Flower size', 100, 35, 200, 5, '%'),
  variation: range('Size variation', 100, 0, 180, 5, '%'),
  petals: range('Petal spread', 100, 45, 155, 5, '%'),
  thickness: range('Stem thickness', 100, 25, 220, 5, '%'),
  length: range('Stem length', 100, 30, 160, 5, '%'),
  curve: range('Curvature', 100, 0, 200, 5, '%'),
  branches: range('Branching', 32, 0, 100, 1, '%'),
  leaves: range('Leaf density', 100, 0, 200, 5, '%'),
  angle: range('Growth direction', 0, -180, 180, 5, '°'),
  gradient: range('Gradient', 0, 0, 100, 1, '%'),
  horizon: { label: 'Gradient colour', value: '#305754' },
  texture: range('Paper grain', 0, 0, 100, 1, '%'),
  light: range('Sunlight', 0, 0, 100, 1, '%'),
  wind: range('Wind direction', 0, -180, 180, 5, '°'),
  butterflies: { label: 'Visiting butterfly', value: false },
  speed: range('Growth speed', 100, 25, 300, 5, '%'),
  windSpeed: range('Wind speed', 100, 0, 300, 5, '%'),
  playback: range('Playback speed', 100, 25, 300, 5, '%'),
  duration: range('Duration', 8, 1, 30, 1, 's'),
  loop: { label: 'Loop', value: false }
};
export const initialDesign = Object.freeze(Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f.value])));
export const geometryKeys = ['size','spacing','leading','align','x','y','fit','bloom','variation','petals',
  'thickness','length','curve','branches','leaves','angle'];

export function validSetting(field, value) {
  if (field.options) return field.options.includes(value);
  if (typeof field.value === 'boolean') return typeof value === 'boolean';
  if (typeof field.value === 'string') return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  return Number.isInteger(value) && value >= field.min && value <= field.max && (value - field.min) % field.step === 0;
}
