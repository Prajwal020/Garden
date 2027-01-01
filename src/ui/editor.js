import { mountCreative } from './creative.js';
import { fields, initialDesign } from '../state/design.js';
import { defaultConfig, MAX_TEXT } from '../state/config.js';
import { speciesRegistry } from '../core/registry.js';

const local = {
  density: { label: 'Vine density', min: .5, max: 1.6, step: .1, unit: '×' },
  boil: { label: 'Line boil', min: 0, max: 1.6, step: .1, unit: '×' },
  sway: { label: 'Wind intensity', min: 0, max: 2, step: .1, unit: '×' }
};
const colours = { bg: 'Background', red: 'Flower', blue: 'Foliage', accent: 'Accent', text: 'Lettering', line: 'Detail' };
const reset = (key, label) => `<button type="button" class="reset" data-reset="${key}" title="Reset ${label}" aria-label="Reset ${label}">↺</button>`;
const row = (key, label, control) => `<div class="property"><label for="edit-${key}">${label}</label>${control}${reset(key,label)}</div>`;
const select = (key, label, choices) => row(key, label, `<select id="edit-${key}" data-key="${key}">${choices.map(({id,label}) => `<option value="${id}">${label}</option>`).join('')}</select>`);
function field(key) {
  const { label, value, options, min, max, step } = fields[key] || local[key];
  if (options) return select(key, label, options.map(id => ({ id, label: id })));
  const attrs = `id="edit-${key}" data-key="${key}"`;
  if (min != null) return row(key,label,`<div class="meter"><input type="range" ${attrs} min="${min}" max="${max}" step="${step}"><span></span></div>`);
  return row(key,label,`<input ${attrs} type="${typeof value === 'boolean' ? 'checkbox' : 'color'}">`);
}
const group = (title, content, open = '') => `<details ${open}><summary>${title}</summary><div class="properties">${content}</div></details>`;
const sliders = (...names) => names.map(field).join('');
const action = (name, label, style = '') => `<button type="button" data-edit="${name}" class="${style}">${label}</button>`;
const chip = plant => `<button type="button" data-plant="${plant.id}">${plant.label}</button>`;
const swatch = (key, label) => row(key, label, `<input type="color" id="edit-${key}" data-key="${key}">`);

export function mountEditor(engine) {
  const { theme, shell } = engine;
  const defaults = defaultConfig(theme);
  const compact = matchMedia('(max-width: 760px), (pointer: coarse)');
  const launch = shell.els.studioToggle;
  const panel = document.createElement('dialog');
  panel.className = 'editor';
  panel.setAttribute('aria-label', 'Garden editor');
  panel.innerHTML = `
    <header><h2>Studio</h2>${action('undo','Undo')}${action('redo','Redo')}${action('close','Done','primary')}</header>
    <div class="sections">
      ${group('Text', `
        <div class="words"><textarea data-key="liveText" aria-label="Garden text" rows="2" maxlength="${MAX_TEXT}" placeholder="Type to grow…"></textarea>${reset('liveText','Garden text')}</div>
        <p class="font-notice-inline" hidden></p>
        <div class="space">${action('sample','Sample text')}</div>
        ${select('fontId','Typeface',theme.fonts)}
        ${sliders('size','fit','weight','spacing','leading','align','x','y')}
      `, 'open')}
      ${group('Plants', `
        <div class="plant-list">${speciesRegistry.list(sp => sp.studioDefault).map(chip).join('')}${reset('species','Species')}</div>
        ${sliders('density','bloom','variation','petals','thickness','length','curve','branches','leaves','angle')}
        <div class="space">${action('regrow','Regrow garden')}</div>
      `)}
      ${group('Environment', `
        ${swatch('bg','Background')}
        ${sliders('gradient','horizon','texture','light','wind','sway')}
        ${select('particles','Particles',theme.studioParticles)}
        ${field('butterflies')}
        <div class="space">${action('morning','Dawn')}${action('midday','Noon')}${action('evening','Dusk')}${reset('day','Time of day')}</div>
      `)}
      ${group('Motion', sliders('speed','duration','windSpeed','boil','playback','loop'))}
      ${group('Colour', `
        ${select('palette','Palette',theme.palettes.map(([label], id) => ({ label, id })))}
        ${Object.entries(colours).filter(([key]) => key !== 'bg').map(([k,l]) => swatch(k,l)).join('')}
        <div class="space">${action('mix','Randomize')}${action('restore','Restore default')}</div>
      `)}
      ${group('Output', `
        ${row('seed','Seed','<input id="edit-seed" data-key="seed" type="number" min="-2147483648" max="4294967295" required>')}
        <div class="space">${action('random','New seed')}${action('copy','Copy seed')}</div>
        <p role="status"></p>
        <div class="space">${action('focus','Focus mode')}${action('export','Export','primary')}</div>
      `)}
    </div>
    <footer>
      <div class="space">${action('play','Play')}${action('restart','Restart')}<span class="elapsed"></span></div>
      <input type="range" aria-label="Playback position" min="0" step="1">
    </footer>`;
  document.body.append(panel);
  const syncCreative = mountCreative(engine,panel);
  const q = sel => panel.querySelector(sel);
  const fontInline = q('.font-notice-inline');
  function syncFontNote(unsupported, message = '') {
    fontInline.hidden = !unsupported;
    const text = unsupported ? message : '';
    if (fontInline.textContent !== text) fontInline.textContent = text;
  }
  const act = name => q('[data-edit="' + name + '"]');
  const message = text => { q('[role=status]').textContent = text; };
  const controls = [...panel.querySelectorAll('[data-key]')];
  const progress = q('footer input');
  const day = {
    morning: { horizon: '#ffb39f', gradient: 62, light: 55 },
    midday: { horizon: '#a8d9ff', gradient: 50, light: 85 },
    evening: { horizon: '#633475', gradient: 76, light: 18 }
  };
  const colors = () => {
    const { bg, C } = engine.pal();
    return { bg, red: C.red, blue: C.blue, line: C.line, text: C.text, accent: C.accent };
  };
  const design = (patch, gesture) => engine.upd({ design: { ...engine.state.design, ...patch } }, gesture);
  function change(key, value, gesture) {
    if (Object.hasOwn(fields,key)) {
      const patch = { [key]: value };
      if (key === 'horizon' && !engine.state.design.gradient) patch.gradient = 55;
      design(patch,gesture);
    } else if (Object.hasOwn(colours,key)) {
      engine.upd({ customColors: { ...colors(), [key]: value } },gesture);
    } else if (key === 'palette') engine.upd({ palette: Number(value), customColors: null },gesture);
    else engine.upd({ [key]: value },gesture);
  }
  for (const el of controls) {
    const key = el.dataset.key;
    let gesture;
    el.addEventListener(key === 'seed' ? 'change' : 'input', () => {
      if (!el.checkValidity()) { el.reportValidity(); sync(); return; }
      const number = ['number','range'].includes(el.type);
      const value = number ? el.valueAsNumber : el.type === 'checkbox' ? el.checked : el.value;
      if (key === 'liveText' && /[\x00-\x09\x0b-\x1f\x7f]/.test(value)) { sync(); return; }
      change(key,value,gesture ??= Symbol());
    });
    for (const event of ['pointerup','pointercancel','change','blur']) el.addEventListener(event, () => { gesture = null; });
  }
  for (const el of panel.querySelectorAll('[data-reset]')) {
    el.onclick = () => {
      const key = el.dataset.reset;
      if (key === 'day') design({ gradient: 0, light: 0, horizon: initialDesign.horizon });
      else if (Object.hasOwn(colours,key)) change(key,theme.palettes[engine.state.palette][['','bg','red','blue','line','text','accent'].indexOf(key)]);
      else if (Object.hasOwn(fields,key)) design({ [key]: initialDesign[key] });
      else change(key,defaults[key]);
    };
  }
  const plants = [...panel.querySelectorAll('[data-plant]')];
  for (const el of plants) el.onclick = () => {
    const list = engine.state.species, id = el.dataset.plant;
    const species = list.includes(id) ? list.filter(x => x !== id) : [...list,id];
    if (species.length) engine.upd({ species });
  };
  for (const [key, preset] of Object.entries(day)) act(key).onclick = () => design(preset);
  const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
  act('sample').onclick = () => change('liveText',theme.altDemoText);
  act('regrow').onclick = () => change('seed',Math.floor(engine.seedRand()*1e6));
  act('mix').onclick = () => change('palette',(engine.state.palette + 1 + random() % (theme.palettes.length-1)) % theme.palettes.length);
  act('restore').onclick = () => change('palette',0);
  act('random').onclick = () => change('seed',random());
  act('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(String(engine.state.seed)); message('Seed copied.'); }
    catch { q('#edit-seed').select(); message('Select and copy the seed above.'); }
  };
  act('undo').onclick = () => engine.undo();
  act('redo').onclick = () => engine.undo(true);
  act('restart').onclick = () => engine.seek(0,true);
  act('play').onclick = () => {
    const { playing, ms } = engine.timeline || {};
    engine.seek(ms >= Number(progress.max) ? 0 : ms || 0, !playing);
  };
  progress.oninput = () => engine.seek(progress.valueAsNumber);
  function updateTime() {
    if (!panel.open) return;
    const { ms = 0, playing } = engine.timeline || {};
    const duration = engine.state.design.duration;
    progress.max = duration * 1000;
    progress.value = ms;
    const stamp = (ms / 1000).toFixed(1) + ' / ' + duration + 's';
    if (q('.elapsed').textContent !== stamp) q('.elapsed').textContent = stamp;
    const label = playing ? 'Pause' : 'Play';
    if (act('play').textContent !== label) act('play').textContent = label;
  }
  function sync() {
    const s = engine.state;
    launch.hidden = s.mode !== 'type';
    if (s.mode !== 'type' && panel.open) close();
    if (!panel.open) return;
    syncCreative();
    act('sample').hidden = s.creative.kind !== 'garden';
    const values = { ...s, ...s.design, ...colors() };
    for (const el of controls) {
      const key = el.dataset.key, v = values[key];
      if (el.type === 'checkbox') el.checked = v;
      else if (el.value !== String(v)) el.value = v;
      if (el.type === 'range') el.nextElementSibling.textContent = v + (fields[key] || local[key]).unit;
    }
    for (const el of plants) el.setAttribute('aria-pressed',s.species.includes(el.dataset.plant));
    act('undo').disabled = !engine.history.past.length;
    act('redo').disabled = !engine.history.future.length;
    engine.syncFontNote?.();
    updateTime();
  }

  let initialState, preview;
  function open() {
    if (panel.open) return;
    if (compact.matches) panel.showModal();
    else panel.show();
    shell.els.app.classList.add('editing');
    if (engine.timeline) engine.timeline.rendered = null;
    sync();
    initialState = engine.state;
    preview = null;
    if (!engine.timeline) {
      const still = engine.motion.matches;
      preview = { ms: still ? engine.state.design.duration * 1000 : 0, playing: !still, last: engine.now() };
      engine.timeline = preview;
      engine.loop.invalidate();
    }
    updateTime();
    act('close').focus({ preventScroll: true });
  }
  function close() {
    if (initialState === engine.state && engine.timeline === preview && engine.state.creative.kind === 'garden') engine.timeline = null;
    panel.close();
    shell.els.app.classList.remove('editing');
    engine.loop.invalidate();
    if (engine.timeline) engine.timeline.rendered = null;
    launch.focus({ preventScroll: true });
  }
  const exit = document.createElement('button');
  exit.className = 'exit-focus';
  exit.hidden = true;
  exit.textContent = 'Exit focus';
  document.body.append(exit);
  act('focus').onclick = () => {
    close();
    shell.els.app.classList.add('focused');
    exit.hidden = false;
    exit.focus();
  };
  exit.onclick = () => {
    shell.els.app.classList.remove('focused');
    exit.hidden = true;
    open();
  };
  const escape = e => {
    if (e.key !== 'Escape' || document.querySelector('dialog:modal:not(.editor)')) return;
    if (!exit.hidden) exit.click();
    else if (panel.open) { e.preventDefault(); close(); }
  };
  const resize = () => { if (panel.open) close(); };
  window.addEventListener('keydown', escape);
  compact.addEventListener('change',resize);
  panel.oncancel = e => { e.preventDefault(); close(); };
  launch.onclick = open;
  act('close').onclick = close;
  act('export').onclick = () => engine.output.open();
  return {
    compact, open, sync, syncFontNote, updateTime, bounds: () => panel.getBoundingClientRect(), get visible() { return panel.open; },
    destroy() {
      window.removeEventListener('keydown',escape);
      compact.removeEventListener('change',resize);
      launch.onclick = null;
      panel.remove();
      exit.remove();
    }
  };
}
