import { Planting } from '../environment/planting.js';
import { connectLocalTabs } from '../ui/local-tabs.js';
import { updateLetterLeans } from '../environment/wind.js';
import { createClock } from '../core/clock.js';
import { createRng } from '../core/rng.js';
import { eo } from '../core/math.js';
import { createLoop } from '../core/loop.js';
import { generateLetter, generateWordEnding, generatePosterScene, renderScene, renderPosterFrame } from '../core/scene.js';
import { registerAllSpecies } from '../botanicals/index.js';
import { createCanvasBackend } from '../render/canvas-backend.js';
import { measureGlyphWidth, layoutCore } from '../typography/layout.js';
import { ButterflySystem, isLightHex } from '../environment/organisms.js';
import { ParticleSystem, drawPosterAmbience } from '../environment/particles.js';
import { drawRipples } from '../environment/ripples.js';
import { exportPNG } from '../export/png.js';
import { exportSVG } from '../export/svg.js';
import { detectVideoMime, exportPosterVideo, exportPosterFrames } from '../export/video.js';
import { attachInputController } from '../ui/mobile-input.js';
import { mountShell } from '../ui/shell.js';
import { mountStudioPanel } from '../ui/studio-panel.js';

/**
 * Shared modular Garden runtime orchestrating pure generation, pure time-based rendering,
 * interactive canvas typography, particles, organisms, and 1080x1080 Poster exports.
 */
export class GardenEngine {
  constructor(theme, rootEl = document.querySelector('[data-tg="app"]')) {
    registerAllSpecies();
    this.theme = theme;
    this.rootEl = rootEl;
    this.clock = createClock();
    this.props = { boil: true, recoil: 20, density: 1, showHint: true, ...(theme.defaultProps || {}) };

    const sm = /[?&]tgseed=(-?\d+)/.exec(window.location.search);
    const seed = sm ? parseInt(sm[1], 10) : theme.defaultSeed;

    this.state = {
      mode: 'type',
      preset: 'breathe',
      palette: 0,
      customColors: null,
      fontId: theme.defaultFontId || null,
      species: theme.defaultSpecies ? theme.defaultSpecies.slice() : null,
      particles: theme.defaultParticles || 'none',
      studioOpen: true,
      text: theme.defaultText,
      seed,
      status: '',
      busy: false
    };

    this.vmime = detectVideoMime();
    this.particles = new ParticleSystem(theme.particles || 'none');
    this.butterflies = new ButterflySystem(theme);

    this.shell = mountShell({
      root: this.rootEl,
      theme,
      vmime: this.vmime,
      callbacks: {
        onModeSelect: id => {
          if (id === 'poster' && this.state.mode !== 'poster') {
            this.upd({ mode: 'poster', text: this.liveText() || this.state.text });
            this.shell.syncTextInput(this.state.text);
          } else if (id === 'type' && this.state.mode !== 'type') {
            this.setState({ mode: 'type' }, () => {
              this.resize();
              if (this.inputCtrl) this.inputCtrl.focus();
            });
          }
        },
        onPaletteSelect: i => this.setState({ palette: i, customColors: null }, () => this.inputCtrl && this.inputCtrl.refocus()),
        onSavePNG: () => {
          this.savePNG();
          if (this.inputCtrl) this.inputCtrl.refocus();
        },
        onSaveSVG: () => {
          this.saveSVG();
          if (this.inputCtrl) this.inputCtrl.refocus();
        },
        onPosterText: text => this.upd({ text }),
        onRegrowSeed: () => this.upd({ seed: Math.floor(this.seedRand() * 1e6) }),
        onPresetSelect: id => this.upd({ preset: id }),
        onExportVideo: () => this.exportVideo(),
        onExportFrames: () => this.exportFrames()
      }
    });

    this.cv = this.shell.els.cv;
    this.pcv = this.shell.els.pcv;
    this.inp = this.shell.els.inp;
    this.shell.syncTextInput(this.state.text);

    if (theme.isStudio) {
      this.studioPanel = mountStudioPanel({
        toggleEl: this.shell.els.studioToggle,
        panelEl: this.shell.els.studio,
        theme,
        state: this.state,
        props: this.props,
        callbacks: {
          onToggleOpen: () => this.setState({ studioOpen: !this.state.studioOpen }),
          onFontChange: f => {
            this.setState({ fontId: f.id }, () => {
              this.cache = {};
              this.layout();
              this.buildPoster();
              if (document.fonts) {
                document.fonts.load(`700 100px ${f.css}`).then(() => {
                  this.cache = {};
                  this.layout();
                  this.buildPoster();
                }).catch(() => {});
              }
            });
          },
          onSpeciesChange: cur => this.setState({ species: cur }, () => this.regrowLive()),
          onParticleChange: id => {
            this.particles.clear();
            this.setState({ particles: id });
          },
          onColorChange: (key, val) => {
            const base = this.pal();
            const custom = this.state.customColors
              ? { ...this.state.customColors }
              : { bg: base.bg, red: base.C.red, accent: base.C.accent, blue: base.C.blue, text: base.C.text, line: base.C.line };
            custom[key] = val;
            this.setState({ customColors: custom });
          },
          onRegrow: () => this.regrowLive(),
          onDemo: () => this.seedDemo(this.theme.altDemoText || 'wild type')
        }
      });
    }

    this.mount();
  }

  now() {
    return this.clock.now();
  }

  initSeeds(seed = this.state.seed) {
    this.rand = createRng(seed, 'type');
    this.ambRand = createRng(seed, 'ambient');
    this.seedRand = createRng(seed, 'regrow');
  }

  currentFont() {
    if (!this.theme.fonts) return this.theme.font;
    return this.theme.fonts.find(f => f.id === this.state.fontId) || this.theme.fonts[0];
  }

  get F() {
    return this.currentFont().css;
  }

  pal() {
    if (this.theme.isStudio && this.state.customColors) {
      const c = this.state.customColors;
      return { bg: c.bg, C: { red: c.red, blue: c.blue, line: c.line, text: c.text, vein: c.bg, accent: c.accent } };
    }
    const p = this.theme.palettes[this.state.palette] || this.theme.palettes[0];
    const C = { red: p[2], blue: p[3], line: p[4], text: p[5], vein: p[1] };
    if (p[6] != null) C.accent = p[6];
    if (this.theme.extraColor) C[this.theme.extraColor] = p[7];
    return { bg: p[1], C };
  }

  preset() {
    return this.theme.presets.find(p => p.id === this.state.preset) || this.theme.presets[0];
  }

  setState(patch, cb) {
    Object.assign(this.state, patch);
    this.updateUI();
    if (cb) cb();
  }

  upd(patch) {
    if (patch && 'seed' in patch) this.initSeeds(patch.seed);
    this.setState(patch, () => this.buildPoster());
  }

  updateUI() {
    const pal = this.pal();
    if (this.tabs) this.tabs.layer.hidden = this.state.mode !== 'type';
    this.shell.update({
      state: this.state,
      props: this.props,
      preset: this.preset(),
      pal,
      fontCss: this.F,
      isLightBg: isLightHex(pal.bg)
    });
    if (this.studioPanel) this.studioPanel.update({ state: this.state, pal });
  }

  mw(ch) {
    return measureGlyphWidth(this.g, this.cache, this.F, ch);
  }

  layout(snap = false) {
    if (!this.W) return;
    const A = this.letters.filter(l => !l.dead);
    const res = layoutCore(A, this.W, this.H, this.wrapped, ch => this.mw(ch));
    this.wrapped = res.wrapped;
    A.forEach(l => {
      if (l.x == null) {
        l.x = l.tx;
        l.y = l.ty;
      }
    });
    const S = res.S;
    const last = A[A.length - 1];
    this.St = S;
    this.ctx_ = last ? last.tx + last.tw / 2 + 0.07 * S : this.W / 2;
    this.cty = last ? last.ty - 0.33 * S : this.H / 2;
    if (snap || !this.Sd) {
      this.Sd = S;
      this.cx = this.ctx_;
      this.cy = this.cty;
      A.forEach(l => {
        l.x = l.tx;
        l.y = l.ty;
      });
    }
  }

  resize() {
    const r = this.cv.getBoundingClientRect();
    const d = window.devicePixelRatio || 1;
    if (!r.width) return;
    this.W = r.width;
    this.H = r.height;
    this.dpr = d;
    this.cv.width = Math.round(r.width * d);
    this.cv.height = Math.round(r.height * d);
    this.layout(true);
  }

  liveText() {
    return (this.letters || []).filter(l => !l.dead).map(l => l.ch).join('').trim();
  }

  add(ch, now) {
    const A = this.letters.filter(l => !l.dead);
    const last = A[A.length - 1];
    const emit = this.theme.emission;
    if (ch === ' ') {
      if (last && last.ch !== ' ') {
        last.cut = now;
        last.endEls = generateWordEnding({
          letter: last,
          rel: now - last.birth,
          measureWidth: c => this.mw(c),
          theme: this.theme,
          rand: this.rand,
          opts: { density: this.props.density ?? 1, species: this.state.species }
        });
        if (emit && emit.onSpace) {
          this.particles.emit({
            x: last.x || this.cx,
            y: (last.y || this.cy) - (this.Sd || 100) * (emit.offsetY ?? 0.5),
            count: emit.onSpace,
            S: this.Sd || 120,
            now,
            rand: this.ambRand,
            studioParticleMode: this.state.particles
          });
        }
      }
      this.letters.push({ ch: ' ', id: this.uid++, birth: now, els: [] });
      this.layout();
      return;
    }
    const same = last && last.ch !== ' ';
    const ws = same ? last.ws : Math.floor(this.rand() * 1e9);
    const wi = same ? last.wi + 1 : 0;
    const l = generateLetter({
      ch,
      id: this.uid++,
      ws,
      wi,
      prev: same ? last : null,
      measureWidth: c => this.mw(c),
      theme: this.theme,
      rand: this.rand,
      opts: { density: this.props.density ?? 1, species: this.state.species }
    });
    l.birth = now;
    l.tb = now;
    this.letters.push(l);
    this.layout();
    if (emit && emit.onChar) {
      this.particles.emit({
        x: l.tx || this.cx,
        y: (l.ty || this.cy) - (this.St || 100) * (emit.charOffsetY ?? 0.5),
        count: emit.onChar,
        S: this.Sd || 120,
        now,
        rand: this.ambRand,
        studioParticleMode: this.state.particles
      });
    }
  }

  wither(now) {
    const A = this.letters.filter(l => !l.dead);
    const last = A[A.length - 1];
    if (!last) return;
    last.dead = now;
    const emit = this.theme.emission;
    if (emit && emit.onWither && last.ch !== ' ') {
      this.particles.emit({
        x: last.x || this.cx,
        y: (last.y || this.cy) - (this.Sd || 100) * 0.5,
        count: emit.onWither,
        S: this.Sd || 120,
        now,
        rand: this.ambRand,
        studioParticleMode: this.state.particles
      });
    }
    const pv = A[A.length - 2];
    if (pv && pv.ch !== ' ') {
      pv.cut = null;
      pv.endEls = null;
      pv.tb = now;
    }
    this.layout();
  }

  regrowLive() {
    const active = this.letters.filter(l => !l.dead);
    for (let i = 0; i < active.length; i++) {
      const l = active[i];
      if (l.ch === ' ') continue;
      const fresh = generateLetter({
        ch: l.ch,
        id: l.id,
        ws: l.ws,
        wi: l.wi,
        prev: l.prev,
        measureWidth: c => this.mw(c),
        theme: this.theme,
        rand: this.rand,
        opts: { density: this.props.density ?? 1, species: this.state.species }
      });
      l.els = fresh.els;
      l.tend = fresh.tend;
      l.endEls = l.cut != null
        ? generateWordEnding({
            letter: l,
            rel: l.cut - l.birth,
            measureWidth: c => this.mw(c),
            theme: this.theme,
            rand: this.rand,
            opts: { density: this.props.density ?? 1, species: this.state.species }
          })
        : null;
    }
    this.buildPoster();
  }

  seedDemo(str) {
    this.letters = [];
    this.particles.clear();
    let now = this.now() - str.length * 90;
    for (const ch of str) {
      now += 90;
      this.add(ch, now);
    }
  }

  buildPoster() {
    if (!this.g) return;
    this.P = generatePosterScene(this.state, this.state.seed, {
      measureWidth: c => this.mw(c),
      theme: this.theme,
      opts: { density: this.props.density ?? 1, species: this.state.species }
    });
    this.pt0 = this.now();
  }

  mainState() {
    return {
      letters: this.letters,
      S: this.Sd,
      C: this.pal().C,
      theme: this.theme,
      boil: this.props.boil ?? (this.theme.isStudio ? 1 : true),
      recoil: this.props.recoil ?? 20,
      speed: 1,
      wither: this.theme.wither ?? 260,
      face: true,
      sway: this.theme.isStudio ? this.props.sway : !!this.theme.sway
    };
  }

  paint(now, caret) {
    const g = this.g;
    const d = this.dpr;
    const pal = this.pal();
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = pal.bg;
    g.fillRect(0, 0, this.W, this.H);

    const B = createCanvasBackend(g, () => this.F);
    const st = this.mainState();
    const pointerPos = this.mx != null ? [this.mx, this.my] : null;
    const dt = this._frameDt ?? 16;

    const nearest = (x, y) => this.tabs ? this.tabs.nearest(x, y, pointerPos) : pointerPos;
    updateLetterLeans(st.letters, nearest, st.S, this.theme);
    renderScene(st, now, B, {
      perch: this.perch,
      getFaceTurn: (e, x, y) => this.butterflies.faceTurn(e, x, y, nearest(x, y)),
      drawUnderlay: this.theme.ripples ? (bk, t, sc) => drawRipples(bk, t, sc) : null
    });

    this.particles.updateAndDraw(B, now, dt, st.C, {
      width: this.W,
      height: this.H,
      pointerPos,
      studioParticleMode: this.state.particles
    });

    this.butterflies.updateAndDraw(B, now, st.C, {
      width: this.W,
      height: this.H,
      perch: this.perch
    });

    if (caret) {
      this.planting.draw(B, g, now, this.W, this.H, this.Sd, st.C);
      const S = this.Sd;
      const on = now - this.lastKey < 500 || Math.floor(now / 530) % 2 === 0;
      const hf = eo((now - this.t0) / 600);
      if (on && hf > 0) {
        const hCaret = 0.8 * S * hf;
        const wCaret = Math.max(2, S * 0.03);
        B.rect(this.cx - wCaret / 2, this.cy - hCaret / 2, wCaret, hCaret, st.C.text);
      }
    }
  }

  posterDraw(g, t) {
    if (!this.P) return;
    const pal = this.pal();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = pal.bg;
    g.fillRect(0, 0, 1080, 1080);
    const B = createCanvasBackend(g, () => this.F);
    const pMode = this.theme.particles;
    renderPosterFrame(this.P, t, B, {
      pal,
      props: this.props,
      theme: this.theme,
      posterFly: (bk, tt, poster, C, perch) => this.butterflies.posterFly(bk, tt, poster, C, perch),
      drawUnderlay: this.theme.ripples ? (bk, tt, sc) => drawRipples(bk, tt, sc) : null,
      drawAmbience: (pMode === 'spores' || pMode === 'petals') ? (bk, tt, poster, C) => drawPosterAmbience(pMode, bk, tt, poster, C) : null
    });
  }

  frame() {
    const now = this.now();
    const dt = Math.min(64, now - (this.lt != null ? this.lt : now));
    this.lt = now;
    this._frameDt = dt;

    if (this.state.mode === 'poster') {
      if (this.pcv && !this.state.busy) this.posterDraw(this.pcv.getContext('2d'), now - (this.pt0 || 0));
      return;
    }

    const k = 1 - Math.exp(-dt / 80);
    this.Sd += (this.St - this.Sd) * k;
    this.cx += (this.ctx_ - this.cx) * k;
    this.cy += (this.cty - this.cy) * k;
    for (const l of this.letters) {
      if (!l.dead && l.tx != null) {
        l.x += (l.tx - l.x) * k;
        l.y += (l.ty - l.y) * k;
      }
    }
    this.letters = this.letters.filter(l => !(l.dead && now - l.dead > 300));
    this.paint(now, true);
  }

  savePNG() {
    exportPNG(this.cv, () => this.paint(this.now(), false), this.theme.pngName);
  }

  saveSVG() {
    const font = this.currentFont();
    const svgFamily = this.theme.isStudio ? font.css : font.svgFamily;
    exportSVG({
      width: this.W,
      height: this.H,
      bg: this.pal().bg,
      svgFontFamily: svgFamily,
      gfontQuery: font.gfont,
      scene: this.mainState(),
      now: this.now(),
      drawUnderlay: this.theme.ripples ? (bk, t, sc) => drawRipples(bk, t, sc) : null,
      filename: this.theme.svgName
    });
  }

  fname() {
    return (
      this.theme.posterPrefix +
      (this.state.text || 'loop')
        .trim()
        .replace(/[^a-z0-9]+/gi, '-')
        .toLowerCase()
        .slice(0, 24) +
      '-' +
      this.state.preset
    );
  }

  exportVideo() {
    if (!this.P || this.state.busy) {
      if (!this.vmime && !this.state.busy) this.setState({ status: 'Video export isn’t supported in this browser — use PNG frames.' });
      return;
    }
    exportPosterVideo({
      vmime: this.vmime,
      poster: this.P,
      filenameBase: this.fname(),
      drawFrame: (g, t) => this.posterDraw(g, t),
      setState: patch => this.setState(patch)
    });
  }

  exportFrames() {
    if (!this.P || this.state.busy) return;
    exportPosterFrames({
      poster: this.P,
      filenameBase: this.fname(),
      drawFrame: (g, t) => this.posterDraw(g, t),
      setState: patch => this.setState(patch)
    });
  }

  mount() {
    this.letters = [];
    this.uid = 1;
    this.cache = {};
    this.Sd = 0;
    this.St = 0;
    this.wrapped = false;
    this.t0 = this.now();
    this.lastKey = 0;
    this.initSeeds();
    this.g = this.cv.getContext('2d');
    this.mx = null;
    this.perch = [];
    this.planting = new Planting(this.theme);
    this.addBloom = point => this.planting.add(point, this.now(), this.state.species);
    this.tabs = connectLocalTabs(this.rootEl, this.theme.channel, this.addBloom);
    this.butterflies.reset();
    this.particles.clear();

    this.resize();
    this.inputCtrl = attachInputController({
      inputEl: this.inp,
      isTypeMode: () => this.state.mode === 'type',
      isBlockedTarget: this.theme.isStudio ? t => Boolean(t && t.closest && t.closest('[data-tg="studio"]')) : null,
      now: () => this.now(),
      onAddChar: (ch, t) => this.add(ch, t),
      onWither: t => this.wither(t),
      onClear: () => {
        this.letters = [];
        this.particles.clear();
        this.layout();
      },
      onSavePNG: () => this.savePNG(),
      onSaveSVG: () => this.saveSVG(),
      onResize: () => this.resize(),
      onPointerActivity: t => {
        this.lastKey = t;
      }
    });

    const emit = this.theme.emission;
    this._onMove = e => {
      if (emit?.onSwipe && this.mx != null && this.state.mode === 'type') {
        const spd = Math.hypot(e.clientX - this.mx, e.clientY - this.my);
        if (spd > 32 && this.ambRand() < 0.45 && this.perch.length) {
          const p = this.perch[Math.floor(this.ambRand() * this.perch.length)];
          if (Math.hypot(p.x - e.clientX, p.y - e.clientY) < 220) {
            this.particles.emit({ x: p.x, y: p.y, count: emit.onSwipe, S: this.Sd || 120, now: this.now(), rand: this.ambRand });
          }
        }
      }
      this.mx = e.clientX;
      this.my = e.clientY;
      if (this.state.mode === 'type') this.tabs?.pointer(this.mx / this.W, this.my / this.H);
    };
    this._onLeave = () => { this.mx = null; this.tabs?.pointer(null); };
    this._onUp = e => {
      if (e.pointerType && e.pointerType !== 'mouse') this.mx = null;
    };
    this._onAppPD = ev => {
      if (this.state.mode !== 'type' || !this.inp) return;
      if (ev.target.closest('a[href]')) return;
      if (this.theme.isStudio && ev.target && ev.target.closest && ev.target.closest('[data-tg="studio"], [data-tg="top-left"]')) return;
      const touch = ev && ev.pointerType && ev.pointerType !== 'mouse';
      const onCanvas = ev && ev.target === this.cv;
      if (touch) {
        if (ev.cancelable && (onCanvas || (ev.target.closest && ev.target.closest('button')))) ev.preventDefault();
      } else {
        this.inp.focus({ preventScroll: true });
      }
      if (onCanvas) {
        this.butterflies.spawn(ev.clientX, ev.clientY, {
          width: this.W,
          height: this.H,
          S: this.Sd,
          now: this.now(),
          perch: this.perch,
          rand: this.ambRand
        });
        if (emit && emit.onTap) {
          this.particles.emit({
            x: ev.clientX,
            y: ev.clientY,
            count: emit.onTap,
            S: this.Sd || 120,
            now: this.now(),
            rand: this.ambRand,
            studioParticleMode: this.state.particles
          });
        }
        const point = this.planting.tap(ev.clientX, ev.clientY, this.now(), this.W, this.H, this.ambRand);
        if (point) {
          this.addBloom(point);
          this.tabs?.plant(point);
        }
      }
    };
    this._onAppClick = ev => {
      if (this.state.mode === 'type' && this.inp && this.inputCtrl.getPointerType() !== 'mouse' && ev.target === this.cv) {
        this.inp.focus({ preventScroll: true });
      }
    };

    window.addEventListener('pointermove', this._onMove);
    document.addEventListener('pointerleave', this._onLeave);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
    this.rootEl.addEventListener('pointerdown', this._onAppPD);
    this.rootEl.addEventListener('click', this._onAppClick);

    if (/[?&]tgtest/.test(window.location.search) || window.__tgClock) window.__tg = this;

    if (document.fonts) {
      if (this.theme.fonts) {
        this.theme.fonts.forEach(f => {
          document.fonts.load(`700 100px ${f.css}`).catch(() => {});
        });
        document.fonts.ready.then(() => {
          this.cache = {};
          this.layout();
          this.buildPoster();
        }).catch(() => {});
      } else {
        document.fonts.load(`700 100px ${this.F}`).then(() => {
          this.cache = {};
          this.layout();
          this.buildPoster();
        }).catch(() => {});
      }
    }

    if (this.theme.demoText) this.seedDemo(this.theme.demoText);
    this.buildPoster();
    this.updateUI();

    this.loop = createLoop({
      clock: this.clock,
      onFrame: () => this.frame(),
      onResize: () => this.resize()
    });
    this.loop.start();

    if (!this.inputCtrl.isTouch && this.inp) {
      setTimeout(() => this.inp && this.inp.focus({ preventScroll: true }), 50);
    }
  }

  unmount() {
    this.tabs?.close();
    if (this.loop) this.loop.stop();
    if (this.inputCtrl) this.inputCtrl.destroy();
    window.removeEventListener('pointermove', this._onMove);
    document.removeEventListener('pointerleave', this._onLeave);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('pointercancel', this._onUp);
    if (this.rootEl) {
      this.rootEl.removeEventListener('pointerdown', this._onAppPD);
      this.rootEl.removeEventListener('click', this._onAppClick);
    }
  }
}
