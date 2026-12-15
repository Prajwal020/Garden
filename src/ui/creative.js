import { artSizes, guides, validPage, frames, cardSizes, initialCreative, occasions, orders, templatePatch, isLetter } from '../state/creative.js';

const options = list => Object.entries(list).map(([key,entry]) =>
  `<option value="${key}">${entry.label || entry}</option>`).join('');
const property = (name,label,control) => `<div class="property"><label for="make-${name}">${label}</label>
  ${control}<button type="button" class="reset" data-restore="${name}" aria-label="Reset ${label}">↺</button></div>`;
const select = (name,label,choices) => property(name,label,`<select id="make-${name}">${options(choices)}</select>`);

export function mountCreative(engine,panel) {
  const area = document.createElement('div');
  area.className = 'creation-tools';
  area.innerHTML = `
    <label>Create<select id="make-kind">
      <option value="garden">Free type</option>
      <option value="letter">Living Letter</option>
      <option value="card">Greeting card</option>
      <option value="art">Wallpaper &amp; artwork</option>
    </select></label>
    <div class="occasion">${select('occasion','Occasion',occasions)}</div>
    <div class="message-field"></div>
    <div class="letter-options">
      ${select('order','Reveal order',orders)}
      ${property('pace','Reveal speed','<div class="meter"><input id="make-pace" type="range" min="50" max="200" step="5"><span></span></div>')}
    </div>
    <div class="card-options">
      ${select('frame','Card frame',frames)}
      ${select('cardSize','Card size',cardSizes)}
      <p class="print-size"></p>
    </div>
    <div class="art-options">
      ${select('artSize','Canvas size',artSizes)}
      <div class="custom-size">
        ${property('width','Width (px)','<input type="number" id="make-width" min="16" max="4096" required>')}
        ${property('height','Height (px)','<input type="number" id="make-height" min="16" max="4096" required>')}
      </div>
      ${select('guide','Safe zone',guides)}
      <p class="art-size"></p>
    </div>
    <div class="creative-actions">
      <button type="button" data-preview>Preview</button>
      <button type="button" class="primary" data-send>Export &amp; share</button>
    </div>
    <p class="send-hint" role="status"></p>`;
  panel.querySelector('.sections').prepend(area);
  const words = panel.querySelector('.words');
  const original = words.parentElement;
  const q = sel => area.querySelector(sel);
  const field = name => q('#make-' + name);
  const patch = (values,gesture) => engine.upd({creative:{...engine.state.creative,...values}},gesture);
  field('kind').onchange = e => {
    const kind = e.target.value;
    const s = engine.state;
    const sample = ['letter','card'].includes(kind) && s.creative.kind === 'garden' && (!s.liveText || s.liveText === engine.theme.demoText);
    const edit = sample ? templatePatch(s,'thanks') : {};
    engine.upd({ ...edit, creative: { ...(edit.creative || s.creative), kind } });
    original.parentElement.open = kind === 'garden';
  };
  let custom = false;
  field('artSize').onchange = e => {
    custom = e.target.value === 'custom';
    q('.custom-size').hidden = !custom;
    if (custom) field('width').focus();
    else {
      const [width,height] = e.target.value.split('x').map(Number);
      patch({width,height});
    }
  };
  field('guide').onchange = e => patch({guide:e.target.value});
  for (const key of ['width','height']) {
    field(key).onchange = () => {
      const width = field('width').valueAsNumber, height = field('height').valueAsNumber;
      if (validPage(width,height)) patch({width,height});
      else {
        q('.art-size').textContent = 'Enter 16–4096 px per side, up to 12 megapixels.';
        field(key).value = engine.state.creative[key];
      }
    };
  }
  field('frame').onchange = e => patch({frame:e.target.value});
  field('cardSize').onchange = e => patch({cardSize:e.target.value});
  field('occasion').onchange = e => engine.upd(templatePatch(engine.state,e.target.value));
  field('order').onchange = e => patch({order:e.target.value});
  let gesture;
  field('pace').oninput = e => patch({pace:e.target.valueAsNumber}, gesture ??= Symbol());
  field('pace').onchange = () => { gesture = null; };
  for (const reset of area.querySelectorAll('[data-restore]')) {
    const key = reset.dataset.restore;
    reset.onclick = () => {
      if (key === 'artSize') {
        custom = false;
        field(key).value = initialCreative.width + 'x' + initialCreative.height;
        q('.custom-size').hidden = true;
        patch({width:initialCreative.width,height:initialCreative.height});
      } else patch({ [key]:initialCreative[key] });
    };
  }
  q('[data-preview]').onclick = async () => {
    if (!await engine.output.preview()) q('.send-hint').textContent = 'Too large for a link. Downloaded project JSON.';
  };
  q('[data-send]').onclick = () => engine.output.open();

  return () => {
    const s = engine.state, c = s.creative;
    const letter = isLetter(s), art = c.kind === 'art';
    const size = c.width + 'x' + c.height;
    q('.occasion').hidden = !letter;
    q('.art-options').hidden = !art;
    field('artSize').value = !custom && Object.hasOwn(artSizes,size) ? size : 'custom';
    q('.custom-size').hidden = field('artSize').value !== 'custom';
    field('width').value = c.width;
    field('height').value = c.height;
    field('guide').value = c.guide;
    q('.art-size').textContent = c.width + ' × ' + c.height + ' px · Guides are hidden in files and presentations.';
    for (const key of ['kind','occasion','order','pace','cardSize','frame']) field(key).value = c[key];
    field('pace').nextElementSibling.textContent = c.pace + '%';
    q('.letter-options').hidden = !letter;
    q('.card-options').hidden = c.kind !== 'card';
    q('.print-size').textContent = c.cardSize.replace('x',' × ') + ' px · 300 pixels per inch at print size';
    q('.creative-actions').hidden = !letter && !art;
    q('.send-hint').hidden = !letter;
    q('.send-hint').textContent = 'Tap the finished letter to replay. Use Back or Esc to leave the preview.';
    const parent = letter || art ? q('.message-field') : original;
    if (words.parentElement !== parent) parent.prepend(words);
    words.querySelector('textarea').setAttribute('aria-label',letter ? 'Message' : 'Garden text');
  };
}
