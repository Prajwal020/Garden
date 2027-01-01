import { contrast, mix, outlineColor } from '../render/ink.js';

/**
 * Renders and binds the shared top-right mode toggle, bottom typing bar, palette swatches,
 * and 1080x1080 Poster workspace panel across all interactive canvas editions.
 */
export function mountShell({ root, theme, callbacks }) {
  const { fineStart, cutAction, backspaceAction, enterAction, regrowLabel, inputAriaLabel } = theme.ui;
  const posterMarkup = `
    <canvas role="img" data-tg="cv"></canvas>
    <input data-tg="input" aria-label="${inputAriaLabel}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false">
    ${theme.isStudio ? `
    <div data-tg="top-left">
      <button data-tg="studio-toggle" class="edit-launch" type="button" aria-label="Edit garden" aria-haspopup="dialog">Edit</button>
    </div>
    ` : ''}
    <div data-tg="modes">
      <div data-tg="navigation">
        <a data-tg="back" href="./index.html" aria-label="Back to gallery" title="Back to gallery">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 8H2m5-5L2 8l5 5"/>
          </svg>
          <span>Back</span>
        </a>
        <button type="button" data-tg="projects" aria-label="Projects" aria-haspopup="dialog" title="Projects and history">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
            <path d="M2 5a1 1 0 0 1 1-1h5l2 2h7a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1Z"/>
          </svg>
          <span>Projects</span>
        </button>
      </div>
    </div>
    <div data-tg="bar">
      <div data-tg="hints">
        <span data-tg="fine">${fineStart}</span><span data-tg="coarse">tap to type</span>
        <span>${cutAction}</span>
        <span data-tg="fine">${backspaceAction}</span><span data-tg="coarse">⌫ ${backspaceAction.split(' ').slice(1).join(' ') || 'withers'}</span>
        <span data-tg="fine">${enterAction}</span><span data-tg="coarse">return ${enterAction.split(' ').slice(1).join(' ') || 'clears'}</span>
      </div>
      <div data-tg="ctrls">
        <button class="canvas-action" data-action="invite">Invite a butterfly</button>
        <button class="canvas-action" data-action="plant">Plant a flower</button>
        <div data-tg="pal"></div>
        <button data-tg="btn" data-action="png">PNG</button>
        <button data-tg="btn" data-action="svg">SVG</button>
      </div>
    </div>
    <div data-tg="font-notice" class="font-notice" role="status" aria-live="polite" hidden></div>
    <div data-tg="poster" hidden>
      <div data-tg="panel">
        <div data-tg="p-header">
          <div data-tg="p-title">Poster</div>
          <div data-tg="p-info"></div>
        </div>
        <div data-tg="p-sec">
          <div data-tg="p-lbl">Words</div>
          <input aria-label="Poster words" data-tg="p-text" spellcheck="false">
          <button data-tg="p-regrow">${regrowLabel}</button>
        </div>
        <div data-tg="p-sec">
          <div data-tg="p-lbl">Motion</div>
          <div data-tg="p-presets"></div>
        </div>
        <div data-tg="p-sec">
          <div data-tg="p-lbl">Palette</div>
          <div data-tg="p-pals"></div>
        </div>
        <div data-tg="p-export">
          <div data-tg="p-lbl">Export</div>
          <button data-tg="p-video"></button>
          <button data-tg="p-frames">PNG frames (.zip)</button>
          <div data-tg="p-status"></div>
        </div>
      </div>
      <div data-tg="stage">
        <canvas role="img" data-tg="pcanvas" width="1080" height="1080"></canvas>
      </div>
    </div>
  `;
  root.innerHTML = posterMarkup;

  const q = sel => root.querySelector(sel);
  const els = {
    app: root,
    cv: q('[data-tg="cv"]'),
    inp: q('[data-tg="input"]'),
    studioToggle: q('[data-tg="studio-toggle"]'),
    modes: q('[data-tg="modes"]'),
    navigation: q('[data-tg="navigation"]'),
    projects: q('[data-tg="projects"]'),
    bar: q('[data-tg="bar"]'),
    fontNotice: q('[data-tg="font-notice"]'),
    pal: q('[data-tg="pal"]'),
    poster: q('[data-tg="poster"]'),
    pcv: q('[data-tg="pcanvas"]'),
    pTitle: q('[data-tg="p-title"]'),
    pInfo: q('[data-tg="p-info"]'),
    pText: q('[data-tg="p-text"]'),
    pRegrow: q('[data-tg="p-regrow"]'),
    pPresets: q('[data-tg="p-presets"]'),
    pPals: q('[data-tg="p-pals"]'),
    pVideo: q('[data-tg="p-video"]'),
    pFrames: q('[data-tg="p-frames"]'),
    pStatus: q('[data-tg="p-status"]')
  };

  const modeBtns = [
    ['type', 'Type'],
    ['poster', 'Poster']
  ].map(([id, label]) => {
    const b = document.createElement('button');
    b.setAttribute('data-tg', 'mode-btn');
    b.textContent = label;
    b.addEventListener('click', () => callbacks.onModeSelect(id));
    els.modes.appendChild(b);
    return { id, el: b };
  });

  const swatches = theme.palettes.map((p, i) => {
    const b = document.createElement('button');
    b.setAttribute('data-tg', 'sw');
    b.setAttribute('aria-label', p[0]);
    b.title = p[0];
    b.style.background = p[1];
    const dot = document.createElement('span');
    dot.setAttribute('data-tg', 'dot');
    dot.style.background = p[2];
    b.appendChild(dot);
    b.addEventListener('click', e => {
      e.stopPropagation();
      callbacks.onPaletteSelect(i);
    });
    els.pal.appendChild(b);
    return { i, p, el: b };
  });

  q('[data-action="invite"]').onclick = callbacks.onInvite;
  q('[data-action="plant"]').onclick = callbacks.onPlant;
  q('[data-action="png"]').addEventListener('click', callbacks.onSavePNG);
  q('[data-action="svg"]').addEventListener('click', callbacks.onSaveSVG);

  els.pText.addEventListener('input', e => callbacks.onPosterText(e.target.value));
  els.pRegrow.addEventListener('click', callbacks.onRegrowSeed);

  const presetBtns = theme.presets.map(p => {
    const b = document.createElement('button');
    b.setAttribute('data-tg', 'p-preset');
    const lbl = document.createElement('span');
    lbl.setAttribute('data-tg', 'p-preset-label');
    lbl.textContent = p.label;
    const sub = document.createElement('span');
    sub.setAttribute('data-tg', 'p-preset-sub');
    sub.textContent = p.sub;
    b.appendChild(lbl);
    b.appendChild(sub);
    b.addEventListener('click', () => callbacks.onPresetSelect(p.id));
    els.pPresets.appendChild(b);
    return { id: p.id, el: b };
  });

  const posterPalBtns = theme.palettes.map((p, i) => {
    const b = document.createElement('button');
    b.setAttribute('data-tg', 'p-pal');
    b.setAttribute('aria-label', p[0]);

    const sw = document.createElement('span');
    sw.setAttribute('data-tg', 'p-pal-swatch');
    sw.style.background = p[1];

    const fl = document.createElement('span');
    fl.setAttribute('data-tg', 'p-pal-flower');
    fl.style.background = p[2];
    sw.appendChild(fl);

    if (!theme.ui.twoDotSwatch && p[6]) {
      const ac = document.createElement('span');
      ac.setAttribute('data-tg', 'p-pal-accent');
      ac.style.background = p[6];
      sw.appendChild(ac);
    }

    const st = document.createElement('span');
    st.setAttribute('data-tg', 'p-pal-stem');
    st.style.background = p[3];
    sw.appendChild(st);

    const aa = document.createElement('span');
    aa.setAttribute('data-tg', 'p-pal-aa');
    aa.style.color = p[5];
    aa.textContent = 'Aa';
    sw.appendChild(aa);

    const nm = document.createElement('span');
    nm.setAttribute('data-tg', 'p-pal-name');
    nm.textContent = p[0];

    b.appendChild(sw);
    b.appendChild(nm);
    b.addEventListener('click', e => {
      e.stopPropagation();
      callbacks.onPaletteSelect(i);
    });
    els.pPals.appendChild(b);
    return { i, el: b };
  });

  els.pVideo.addEventListener('click', callbacks.onExport);
  els.pFrames.addEventListener('click', callbacks.onExportFrames);

  let cachedTint = null;
  const on = (v, a, b) => (v ? a : b);

  return {
    els,
    label(state) {
      els.cv.setAttribute('aria-label',theme.title + ' · ' + (state.liveText || 'Empty garden'));
      els.pcv.setAttribute('aria-label',theme.title + ' poster · ' + (state.text || 'Empty poster'));
    },
    fontNote(unsupported, message = '') {
      const el = els.fontNotice;
      el.hidden = !unsupported;
      const text = unsupported ? message : '';
      if (el.textContent !== text) el.textContent = text;
    },
    syncTextInput(val) {
      els.pText.value = val;
    },
    update({ state, props, preset, pal, fontCss, isLightBg }) {
      this.label(state);
      const ink = contrast(pal.C.text,pal.bg) >= 4.5 ? pal.C.text : outlineColor(pal.bg,pal.C.text);
      // Preserve the muted labels where their composited colour is readable.
      let opacity = .62;
      while (opacity < 1 && contrast(mix(pal.bg,ink,opacity),pal.bg) < 4.55) opacity = Math.min(1,opacity+.04);
      els.bar.style.setProperty('--tg-hints-opacity',opacity);
      els.bar.style.setProperty('--tg-btn-opacity',Math.max(.74,opacity));
      const isType = state.mode === 'type';
      els.navigation.style.color = isType ? ink : '#FFFFFF';
      els.navigation.style.setProperty('--nav-bg', isType ? pal.bg : '#000000');
      els.projects.disabled = state.busy;

      if (theme.ui.setTintVars) {
        const tint = theme.palettes[state.palette];
        if (tint && cachedTint !== tint) {
          cachedTint = tint;
          const ds = document.documentElement.style;
          ds.setProperty('--tg-flower', tint[2]);
          ds.setProperty('--tg-stem', tint[3]);
          ds.setProperty('--tg-detail', tint[4]);
        }
      }

      const borderCol = isLightBg ? theme.ui.lightBorderCol : theme.ui.darkBorderCol;
      if (theme.ui.syncPageBg !== false) {
        document.documentElement.style.background = pal.bg;
        document.body.style.background = pal.bg;
      }
      els.app.style.background = pal.bg;
      if (borderCol) els.app.style.setProperty('--tg-border', borderCol);

      els.cv.style.display = isType ? 'block' : 'none';
      els.bar.style.display = isType && (props.showHint ?? true) ? 'flex' : 'none';
      els.bar.style.color = ink;
      els.bar.style.setProperty('--control-bg',pal.bg);
      els.inp.disabled = !isType;
      els.pal.style.background = pal.bg;
      els.poster.hidden = isType;

      if (theme.ui.dynamicModeStyles !== false) {
        if (isType) {
          els.modes.style.background = pal.bg;
          if (borderCol) els.modes.style.borderColor = borderCol;
        } else {
          els.modes.style.background = '#000';
          els.modes.style.borderColor = '#2A2A2A';
        }
      }

      if (theme.isStudio) {
        els.pText.style.fontFamily = fontCss;
        els.pTitle.style.fontFamily = fontCss;
      }

      for (const m of modeBtns) {
        const active = state.mode === m.id;
        m.el.setAttribute('aria-pressed',active);
        if (theme.ui.dynamicModeStyles !== false && isType) {
          m.el.style.background = on(active, ink, 'transparent');
          m.el.style.color = on(active, pal.bg, ink);
          m.el.style.opacity = on(active, '1', String(opacity));
        } else {
          m.el.style.background = on(active, '#FFFFFF', 'transparent');
          m.el.style.color = on(active, '#000000', '#BDBDBD');
          if (theme.ui.dynamicModeStyles !== false) m.el.style.opacity = '1';
        }
      }

      for (const sw of swatches) {
        const active = !state.customColors && state.palette === sw.i;
        sw.el.setAttribute('aria-pressed',active);
        const sameBg = sw.p[1].toLowerCase() === pal.bg.toLowerCase();
        const fallbackBorder = theme.ui.staticInactiveSwatchBorder || borderCol;
        sw.el.style.borderColor = on(active, ink, sameBg ? fallbackBorder : 'transparent');
        sw.el.style.setProperty('--sw-scale', on(active, '1.1', '1'));
      }

      els.pInfo.textContent = `1:1 · ${preset.T / 1000}s loop`;
      for (const pb of presetBtns) {
        const active = state.preset === pb.id;
        pb.el.setAttribute('aria-pressed',active);
        pb.el.style.background = on(active, '#161616', 'transparent');
        pb.el.style.borderColor = on(active, '#FFFFFF', '#2A2A2A');
      }
      for (const pp of posterPalBtns) {
        pp.el.setAttribute('aria-pressed',!state.customColors && state.palette === pp.i);
        pp.el.setAttribute('data-active', !state.customColors && state.palette === pp.i ? 'true' : 'false');
      }

      els.pVideo.disabled = state.busy;
      els.pFrames.disabled = state.busy;
      els.pVideo.textContent = 'Export & share';
      els.pStatus.textContent = state.status;
    }
  };
}
