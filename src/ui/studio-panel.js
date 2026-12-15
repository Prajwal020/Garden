import { speciesRegistry } from '../core/registry.js';

/**
 * Builds and updates the custom Studio drawer (typeface chips, species toggles,
 * density/boil/sway sliders, particles, custom color pickers, regrow/demo actions).
 */
export function mountStudioPanel({ toggleEl, panelEl, theme, callbacks }) {
  panelEl.innerHTML = `
    <div class="st-sec">
      <div class="st-lbl"><span>Typeface</span></div>
      <div class="st-chips" data-st="fonts"></div>
    </div>
    <div class="st-sec">
      <div class="st-lbl"><span>Flowers</span><span>click to toggle</span></div>
      <div class="st-chips" data-st="species"></div>
    </div>
    <div class="st-sec">
      <div class="st-lbl"><span>Vine Density</span><span data-val="density">1.0×</span></div>
      <input type="range" min="0.5" max="1.6" step="0.1" value="1" data-range="density">
      <div class="st-lbl"><span>Line Boil</span><span data-val="boil">1.0×</span></div>
      <input type="range" min="0" max="1.6" step="0.1" value="1" data-range="boil">
      <div class="st-lbl"><span>Breeze Sway</span><span data-val="sway">0.6×</span></div>
      <input type="range" min="0" max="2" step="0.1" value="0.6" data-range="sway">
    </div>
    <div class="st-sec">
      <div class="st-lbl"><span>Particles</span></div>
      <div class="st-chips" data-st="particles"></div>
    </div>
    <div class="st-sec">
      <div class="st-lbl"><span>Custom Colors</span></div>
      <div class="st-colors">
        <label class="st-col"><input type="color" data-col="bg"><span>Bg</span></label>
        <label class="st-col"><input type="color" data-col="red"><span>Bloom</span></label>
        <label class="st-col"><input type="color" data-col="accent"><span>Accent</span></label>
        <label class="st-col"><input type="color" data-col="blue"><span>Stem</span></label>
        <label class="st-col"><input type="color" data-col="text"><span>Text</span></label>
      </div>
    </div>
    <div class="st-row">
      <button type="button" class="st-act" data-st="regrow">Regrow garden</button>
      <button type="button" class="st-act" data-st="demo">Sample text</button>
    </div>
  `;

  toggleEl.addEventListener('click', e => {
    e.stopPropagation();
    callbacks.onToggleOpen();
  });

  const fontsBox = panelEl.querySelector('[data-st="fonts"]');
  const fontChips = theme.fonts.map(f => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'st-chip';
    b.textContent = f.label;
    b.addEventListener('click', e => {
      e.stopPropagation();
      callbacks.onFontChange(f);
    });
    fontsBox.appendChild(b);
    return { id: f.id, el: b };
  });

  let selected;
  const speciesBox = panelEl.querySelector('[data-st="species"]');
  const speciesChips = speciesRegistry.list(sp => sp.studioDefault).map(sp => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'st-chip';
    b.textContent = sp.label;
    b.addEventListener('click', e => {
      e.stopPropagation();
      const cur = selected.slice();
      const idx = cur.indexOf(sp.id);
      if (idx >= 0) {
        if (cur.length > 1) cur.splice(idx, 1);
      } else {
        cur.push(sp.id);
      }
      callbacks.onSpeciesChange(cur);
    });
    speciesBox.appendChild(b);
    return { id: sp.id, el: b };
  });

  const partBox = panelEl.querySelector('[data-st="particles"]');
  const particleChips = theme.studioParticles.map(pt => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'st-chip';
    b.textContent = pt.label;
    b.addEventListener('click', e => {
      e.stopPropagation();
      callbacks.onParticleChange(pt.id);
    });
    partBox.appendChild(b);
    return { id: pt.id, el: b };
  });

  // Repeated input events in one drag share a token. A change ends the gesture.
  function bindGesture(input, update) {
    let gesture;
    input.addEventListener('input', () => update(input.value, gesture ??= Symbol()));
    for (const event of ['change', 'pointerup', 'pointercancel', 'blur']) {
      input.addEventListener(event, () => { gesture = null; });
    }
  }

  const ranges = [...panelEl.querySelectorAll('[data-range]')];
  for (const input of ranges) {
    const key = input.dataset.range;
    input.setAttribute('aria-label', input.previousElementSibling.firstElementChild.textContent);
    bindGesture(input, (v, gesture) => callbacks.onSlider(key, Number(v), gesture));
  }

  const colInputs = {};
  ['bg', 'red', 'accent', 'blue', 'text'].forEach(key => {
    const inp = panelEl.querySelector(`[data-col="${key}"]`);
    if (inp) {
      colInputs[key] = inp;
      bindGesture(inp, (v, gesture) => callbacks.onColorChange(key, v, gesture));
    }
  });

  panelEl.querySelector('[data-st="regrow"]').addEventListener('click', e => {
    e.stopPropagation();
    callbacks.onRegrow();
  });
  panelEl.querySelector('[data-st="demo"]').addEventListener('click', e => {
    e.stopPropagation();
    callbacks.onDemo();
  });

  return {
    update({ state: st, pal }) {
      selected = st.species;
      for (const input of ranges) {
        const key = input.dataset.range;
        input.value = st[key];
        panelEl.querySelector(`[data-val="${key}"]`).textContent = st[key].toFixed(1) + '×';
      }
      const isType = st.mode === 'type';
      const creating = st.creative.kind !== 'garden';
      toggleEl.setAttribute('aria-expanded', String(isType && st.studioOpen && !creating));
      toggleEl.style.display = isType ? 'inline-block' : 'none';
      toggleEl.textContent = creating ? 'Studio ▾' : st.studioOpen ? 'Studio ▴' : 'Studio ▾';
      panelEl.hidden = !isType || !st.studioOpen;

      for (const fc of fontChips) fc.el.setAttribute('data-active', st.fontId === fc.id ? 'true' : 'false');
      for (const sc of speciesChips) sc.el.setAttribute('data-active', st.species.includes(sc.id) ? 'true' : 'false');
      for (const pc of particleChips) pc.el.setAttribute('data-active', st.particles === pc.id ? 'true' : 'false');

      for (const chip of panelEl.querySelectorAll('[data-active]')) chip.setAttribute('aria-pressed',chip.dataset.active);
      colInputs.bg.value = pal.bg;
      colInputs.red.value = pal.C.red;
      colInputs.accent.value = pal.C.accent;
      colInputs.blue.value = pal.C.blue;
      colInputs.text.value = pal.C.text;
    }
  };
}
