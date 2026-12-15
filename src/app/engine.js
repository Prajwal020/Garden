import { Quality } from '../core/quality.js';
import { createMotifs } from '../render/motifs.js';
import { Planting } from '../environment/planting.js';
import { connectLocalTabs } from '../ui/local-tabs.js';
import { updateLetterLeans } from '../environment/wind.js';
import { createClock } from '../core/clock.js';
import { createRng } from '../core/rng.js';
import { eo } from '../core/math.js';
import { createLoop } from '../core/loop.js';
import { renderScene } from '../core/scene.js';
import { generate, generationKey, generationHash, sceneHash } from '../core/generate.js';
import { defaultConfig, validateConfig, validText, MAX_TEXT } from '../state/config.js';
import { History } from '../state/history.js';
import { registerAllSpecies } from '../botanicals/index.js';
import { createCanvasBackend } from '../render/canvas-backend.js';
import { measureGlyphWidth } from '../typography/layout.js';
import { ButterflySystem, isLightHex } from '../environment/organisms.js';
import { drawWeather } from '../environment/seasons.js';
import { ParticleSystem } from '../environment/particles.js';
import { drawRipples } from '../environment/ripples.js';
import { exportPNG } from '../export/png.js';
import { mountOutput } from '../ui/output.js';
import { attachInputController } from '../ui/mobile-input.js';
import { mountProjects } from '../ui/projects.js';
import { mountShell } from '../ui/shell.js';
import { protectType } from '../render/ink.js';
import { beginPage, drawGuide } from '../render/stage.js';
import { creation, isLetter, pageSize } from '../state/creative.js';
import { mountEditor } from '../ui/editor.js';
import { background, drawArtwork, drawVisitors } from '../render/artwork.js';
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
    this.quality = new Quality();
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    const seed = new URLSearchParams(location.search).get('tgseed');
    this.history = new History(defaultConfig(theme, seed && /^-?\d+$/.test(seed) ? Number(seed) : undefined));
    this.ui = { studioOpen: !matchMedia('(max-width: 760px), (pointer: coarse)').matches, busy: false, status: '' };

    this.particles = new ParticleSystem(theme.particles || 'none');
    this.butterflies = new ButterflySystem(theme);

    this.shell = mountShell({
      root: this.rootEl,
      theme,
      callbacks: {
        onModeSelect: id => {
          if (id === 'poster' && this.state.mode !== 'poster') {
            this.upd({ mode: 'poster', text: this.liveText().replaceAll('\n', ' ') || this.state.text });
          } else if (id === 'type' && this.state.mode !== 'type') {
            this.upd({ mode: 'type' });
            this.inputCtrl.focus();
          }
        },
        onPaletteSelect: i => {
          this.upd({ palette: i, customColors: null });
          this.inputCtrl.refocus();
        },
        onInvite: () => this.invite(this.W/2, this.H*.35),
        onPlant: () => this.plant({x:.25+this.ambRand()*.5,y:.25+this.ambRand()*.5,s:Math.floor(this.ambRand()*1e6)}),
        onSavePNG: () => {
          this.savePNG();
          if (this.inputCtrl) this.inputCtrl.refocus();
        },
        onSaveSVG: () => {
          this.saveSVG();
          if (this.inputCtrl) this.inputCtrl.refocus();
        },
        onPosterText: text => {
          if (validText(text)) this.upd({ text });
          else {
            this.shell.syncTextInput(this.state.text);
            this.projects.notify('Use printable text for the poster.');
          }
        },
        onRegrowSeed: () => this.upd({ seed: Math.floor(this.seedRand() * 1e6) }),
        onPresetSelect: id => this.upd({ preset: id }),
        onExport: () => this.output.open(),
        onExportFrames: () => this.output.open('zip')
      }
    });

    this.cv = this.shell.els.cv;
    this.pcv = this.shell.els.pcv;
    this.inp = this.shell.els.inp;
    this.shell.els.pText.maxLength = MAX_TEXT;

    if (theme.isStudio) {
      this.studioPanel = mountStudioPanel({
        toggleEl: this.shell.els.studioToggle,
        panelEl: this.shell.els.studio,
        theme,
        callbacks: {
          onToggleOpen: () => this.editor.compact.matches || creation(this.state) !== 'garden' ? this.editor.open() : this.setUI({ studioOpen: !this.ui.studioOpen }),
          onFontChange: f => this.upd({ fontId: f.id }),
          onSpeciesChange: species => this.upd({ species }),
          onParticleChange: particles => this.upd({ particles }),
          onSlider: (key, value, gesture) => this.upd({ [key]: value }, gesture),
          onColorChange: (key, val, gesture) => {
            const base = this.pal();
            const custom = this.state.customColors
              ? { ...this.state.customColors }
              : { bg: base.bg, red: base.C.red, accent: base.C.accent, blue: base.C.blue, text: base.C.text, line: base.C.line };
            custom[key] = val;
            this.upd({ customColors: custom }, gesture);
          },
          onRegrow: () => this.upd({ seed: Math.floor(this.seedRand() * 1e6) }),
          onDemo: () => this.upd({ liveText: this.theme.altDemoText || 'wild type' })
        }
      });
    }

    this.mount();
  }

  now() {
    return this.clock.now();
  }

  get state() {
    return this.history.current;
  }

  initSeeds(seed = this.state.seed) {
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

  setUI(patch) {
    Object.assign(this.ui, patch);
    this.updateUI();
    this.loop?.invalidate();
  }

  upd(patch, gesture, event) {
    if (this.ui.busy || this.presenting) return;
    const previous = this.state;
    const next = validateConfig({ ...previous, ...patch }, this.theme);
    if (this.history.commit(next, gesture)) this.applyConfig(previous, event);
  }

  undo(redo = false) {
    const previous = this.state;
    if (!this.ui.busy && !this.presenting && this.history.move(redo)) this.applyConfig(previous);
  }

  applyConfig(previous, event) {
    const c = this.state;
    this.shell.label(c);
    this.motifs = null;
    this.loop?.track(c.mode === 'type' ? this.cv : this.pcv);
    this.loop?.invalidate();
    if (c.mode !== previous.mode || creation(c) !== creation(previous)) this.timeline = null;
    if (c.season !== previous.season) {
      this.particles.setMode(c.season === 'spring' ? this.theme.particles : 'none');
    }
    if (c.seed !== previous.seed) this.initSeeds();
    if (c.particles !== previous.particles || !c.liveText) this.particles.clear();
    if (c.fontId !== previous.fontId) {
      this.cache = {};
      this.loadFont();
    }
    if (event?.add || event?.wither) {
      this.projects.update();
      this.editor?.sync();
      this.timeline = null;
    }
    else this.updateUI();
    if (c.mode === 'type' && previous.mode !== 'type') this.resize();
    this.rebuild(event);
    if (isLetter(c) && (!this.timeline || event?.restored || !isLetter(previous) ||
        c.creative.pace !== previous.creative.pace || c.creative.order !== previous.creative.order ||
        c.creative.occasion !== previous.creative.occasion)) this.replay();
    if (creation(c) === 'art' && (!this.timeline || creation(previous) !== 'art')) this.seek(c.design.duration * 1000);
    if (!event?.restored) this.projects?.changed();
  }

  restore(config) {
    this.timeline = null;
    this.butterflies.reset();
    this.stillVisitor = null;
    this.planting = new Planting(this.theme);
    this.particles.clear();
    this.upd(config, null, { restored: true, snap: true });
    this.initSeeds();
  }

  async loadFont() {
    this.fontReady = false;
    const font = this.F;
    await document.fonts.load(`700 100px ${font}`).catch(() => {});
    if (font !== this.F || this.closed) return;
    this.cache = {};
    this.rebuild({ force:true });
    this.fontReady = true;
    this.loop?.invalidate();
  }

  setQuality(mode) {
    this.quality.set(mode);
    this.applyQuality();
  }

  applyQuality() {
    this.particles.setScale(this.quality.settings.particles);
    this.motifs = null;
    this.resize();
    this.loop.invalidate();
    if (this.clock.isPaused()) this.frame();
  }

  updateUI() {
    const state = { ...this.state, ...this.ui };
    if (this.shell.els.pText.value !== state.text) this.shell.syncTextInput(state.text);
    const pal = this.pal();
    if (this.tabs) this.tabs.layer.hidden = this.state.mode !== 'type';
    this.rootEl.classList.toggle('creative', creation(this.state) !== 'garden');
    this.rootEl.classList.toggle('fixed-page', !!pageSize(this.state));
    this.shell.update({
      state,
      props: this.theme.defaultProps || {},
      preset: this.preset(),
      pal,
      fontCss: this.F,
      isLightBg: isLightHex(pal.bg)
    });
    if (this.studioPanel) this.studioPanel.update({ state, pal });
    this.projects?.update();
    this.editor?.sync();
  }

  mw(ch) {
    return measureGlyphWidth(this.g, this.cache, this.F, ch);
  }

  resize() {
    const r = { width: this.cv.clientWidth, height: this.cv.clientHeight };
    if (!r.width || !r.height) return;
    if (this.timeline) this.timeline.rendered = null;
    this.W = r.width;
    this.H = r.height;
    this.dpr = Math.min(this.quality.settings.dpr,window.devicePixelRatio || 1);
    this.cv.width = Math.round(this.W * this.dpr);
    this.cv.height = Math.round(this.H * this.dpr);
    // The opening Studio sample grows from the same empty-canvas scale as live text.
    if (!this.scene && this.theme.demoText) {
      this.Sd = this.H * 0.28;
      this.cx = this.W / 2;
      this.cy = this.H / 2;
    }
    this.rebuild({ snap: !!this.scene });
  }

  liveText() {
    return this.state.liveText.trim();
  }

  add(ch, now) {
    const liveText = this.state.liveText + ch;
    if (liveText.length > MAX_TEXT || !validText(ch)) {
      this.projects?.notify('Use printable text up to ' + MAX_TEXT + ' characters.');
      return;
    }
    this.upd({ liveText }, null, { add: ch, now });
  }

  wither(now) {
    const chars = Array.from(this.state.liveText);
    if (!chars.pop()) return;
    this.upd({ liveText: chars.join('') }, null, { wither: true, now });
  }

  get sceneHash() {
    return sceneHash(this.scene);
  }

  rebuild(event = {}) {
    if (!this.W) return;
    const c = this.state;
    const key = generationKey(c);
    const poster = c.mode === 'poster';
    const [width,height] = pageSize(c) || [this.W,this.H];
    if (!event.force && key === this.key &&
        (poster || (this.scene.width === width && this.scene.height === height))) return;
    const scene = generate(c, {
      theme: this.theme, measureWidth: ch => this.mw(ch), width, height,
      prefix: (event.add || event.wither) && !c.design ? this.scene.letters : null
    });
    this.key = key;
    this.generationHash = generationHash(c);
    this.scene = scene;
    this.motifs = null;
    if (poster) {
      this.P = scene;
      this.pt0 = this.now();
      return;
    }
    this.syncLetters(scene, event);
  }

  // Time and easing belong to the live session. Keep them off the generated scene.
  syncLetters(scene, event) {
    const now = event.now ?? this.now();
    const active = event.restored ? [] : this.letters.filter(l => !l.dead);
    const dead = event.add || event.wither ? this.letters.filter(l => l.dead) : [];
    const fresh = scene.letters.map((letter, index) => {
      const old = active[index];
      const same = old && old.ch === letter.ch && old.id === letter.id;
      const birth = same ? old.birth : now - (scene.letters.length - index - 1) * 90;
      return {
        ...letter, birth,
        tb: same && !(old.endEls && !letter.endEls) ? old.tb : now,
        cut: letter.endEls ? (same && old.cut != null ? old.cut : now) : null,
        x: same && !event.snap ? old.x : letter.tx,
        y: same && !event.snap ? old.y : letter.ty,
        lean: same ? old.lean : undefined
      };
    });
    const last = fresh.at(-1);
    this.St = scene.S;
    this.ctx_ = last ? last.tx + last.tw / 2 + 0.07 * scene.S : this.W / 2;
    this.cty = last ? last.ty - 0.33 * scene.S : this.H / 2;
    if (event.snap || !this.Sd) {
      this.Sd = scene.S;
      this.cx = this.ctx_;
      this.cy = this.cty;
    }
    const emit = this.theme.emission;
    if (event.wither && active.length) {
      const removed = active.at(-1);
      dead.push({ ...removed, dead: now || Number.EPSILON });
      if (removed.ch !== ' ') this.emit(removed, emit?.onWither, now);
    } else if (event.add === ' ') {
      const prev = fresh.at(-2);
      if (prev && prev.ch !== ' ') this.emit(prev, emit?.onSpace, now, emit?.offsetY);
    } else if (event.add) {
      this.emit(last, emit?.onChar, now, emit?.charOffsetY, true);
    } else if (!active.length && this.theme.demoText && this.state.liveText === this.theme.demoText) {
      for (const letter of fresh) this.emit(letter, emit?.onChar, letter.birth, emit?.charOffsetY, true);
    }
    this.letters = [...fresh, ...dead];
  }

  emit(letter, count, now, offset = 0.5, target = false) {
    if (!count || this.motion.matches) return;
    this.particles.emit({
      x: target ? letter.tx : letter.x,
      y: (target ? letter.ty : letter.y) - (target ? this.St : this.Sd) * offset,
      count, S: this.Sd || 120, now, rand: this.ambRand, studioParticleMode: this.state.particles
    });
  }

  mainState() {
    return {
      genVersion: this.state.genVersion,
      seed: this.state.seed,
      letters: this.letters,
      S: this.Sd,
      C: this.pal().C,
      theme: this.theme,
      live: true,
      boil: this.state.boil,
      recoil: this.theme.defaultProps?.recoil ?? 20,
      speed: (this.state.design?.speed ?? 100) / 100,
      design: this.state.design,
      wither: this.theme.wither ?? 260,
      face: true,
      sway: this.state.sway
    };
  }

  previewConfig() {
    if (!this.motion.matches) return this.state;
    return { ...this.state, boil:false, sway:0, particles:'none',
      design:this.state.design && { ...this.state.design, butterflies:false } };
  }

  paint(now, caret) {
    const g = this.g;
    const d = this.dpr;
    const pal = this.pal();
    g.setTransform(d, 0, 0, d, 0, 0);
    background(g, this.W, this.H, pal, this.state);

    const quality = this.quality.settings;
    const B = protectType(createCanvasBackend(g, this.F, this.state.design?.weight, quality), this.state, pal.C);
    if (this.motion.matches) {
      drawArtwork(B,this.scene,this.previewConfig(),this.theme,pal,60000);
      if (this.stillVisitor) {
        this.butterflies.drawButterfly(B,this.stillVisitor.x,this.stillVisitor.y,Math.max(9,this.St*.09),0,.9,pal.C);
      }
      if (caret) this.planting.draw(B,g,now,this.W,this.H,this.St,pal.C,this.state.genVersion,true);
      return;
    }
    if (quality.detail > 1 && this.state.genVersion === 1 && Math.abs(this.Sd-this.St) < .001) {
      B.motifs = this.motifs ??= createMotifs(g,quality);
    }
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

    if (this.state.design?.butterflies || this.editor?.visible) drawVisitors(B, now, this.scene, this.state, this.theme, st.C);
    this.particles.updateAndDraw(B, now, dt, st.C, {
      width: this.W,
      height: this.H,
      pointerPos,
      studioParticleMode: this.state.particles
    });

    drawWeather(B, now, this.scene, this.state, this.theme);
    this.butterflies.updateAndDraw(B, now, st.C, {
      width: this.W,
      height: this.H,
      perch: this.perch
    });

    if (caret) {
      this.planting.draw(B, g, now, this.W, this.H, this.Sd, st.C, st.genVersion);
      const S = this.Sd;
      const on = now - this.lastKey < 500 || Math.floor(now / 530) % 2 === 0;
      const hf = eo((now - this.t0) / 600);
      if (on && hf > 0) {
        const hCaret = 0.8 * S * hf;
        const wCaret = Math.max(2, S * 0.03);
        B.rect(this.cx - wCaret / 2, this.cy - hCaret / 2, wCaret, hCaret, st.C.text);
      }
    }
    B.finishType?.();
  }

  posterDraw(g, t) {
    if (!this.P) return;
    const pal = this.pal();
    g.setTransform(1, 0, 0, 1, 0, 0);
    background(g, 1080, 1080, pal, this.state);
    drawArtwork(createCanvasBackend(g, this.F, this.state.design?.weight,this.quality.settings), this.P,
      this.previewConfig(), this.theme, pal, this.motion.matches ? 3200 : t);
  }

  replay() {
    if (!isLetter(this.state)) return;
    const reduced = this.motion.matches;
    this.seek(reduced ? this.state.design.duration * 1000 : 0, !reduced);
    if (reduced) this.cv.animate([{ opacity: .6 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
  }

  seek(ms, playing = false) {
    if (playing && this.motion.matches) {
      ms = this.state.design.duration * 1000;
      playing = false;
    }
    this.timeline = { ms, playing, last: this.now() };
    this.frame();
  }

  frame() {
    if (!this.fontReady) return;
    const now = this.now();
    if (!this.clock.isPaused() && !this.motion.matches && !this.ui.busy && !this.timeline &&
        this.quality.sample(now-this.lt || 0)) this.applyQuality();
    const dt = Math.min(64, now - (this.lt != null ? this.lt : now));
    this.lt = now;
    this._frameDt = dt;

    if (this.state.mode === 'poster') {
      if (this.pcv && !this.ui.busy) this.posterDraw(this.pcv.getContext('2d'), now - (this.pt0 || 0));
      return;
    }

    if (!this.timeline && creation(this.state) === 'art') this.timeline = { ms:this.state.design.duration * 1000, playing:false, last:now };
    if (!this.timeline && isLetter(this.state)) {
      this.replay();
      return;
    }
    if (this.timeline) {
      const line = this.timeline, d = this.state.design;
      const duration = d.duration * 1000;
      if (!line.playing && line.rendered === this.state && line.scene === this.scene) return;
      if (line.playing) line.ms += Math.max(0, now - line.last) * d.playback / 100;
      line.last = now;
      if (line.ms >= duration) {
        if (d.loop && line.playing) line.ms %= duration;
        else { line.ms = duration; line.playing = false; }
      }
      this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.g.save();
      if (pageSize(this.state)) beginPage(this);
      background(this.g, this.scene.width, this.scene.height, this.pal(), this.state);
      drawArtwork(createCanvasBackend(this.g, this.F, d.weight, this.quality.settings), this.scene, this.previewConfig(), this.theme, this.pal(), line.ms);
      if (creation(this.state) === 'art' && !this.presenting && !this.rootEl.classList.contains('focused')) {
        drawGuide(this.g, this.scene, this.state.creative.guide);
      }
      this.g.restore();
      line.rendered = this.state;
      line.scene = this.scene;
      this.editor?.updateTime();
      return;
    }
    const k = this.motion.matches ? 1 : 1 - Math.exp(-dt / 80);
    this.Sd += (this.St - this.Sd) * k;
    this.cx += (this.ctx_ - this.cx) * k;
    this.cy += (this.cty - this.cy) * k;
    for (const l of this.letters) {
      if (!l.dead && l.tx != null) {
        l.x += (l.tx - l.x) * k;
        l.y += (l.ty - l.y) * k;
      }
    }
    if (this.letters.length > this.scene.letters.length) {
      this.letters = this.letters.filter(l => !l.dead || now - l.dead <= 300);
    }
    this.paint(now, true);
  }

  thumbnail() {
    // Render a settled preview so saving during typing never captures a blank frame.
    const canvas = document.createElement('canvas');
    const { width, height, letters, S } = this.scene;
    const scale = 192 / Math.max(width, height);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const g = canvas.getContext('2d');
    const pal = this.pal();
    g.scale(scale, scale);
    background(g, width, height, pal, this.state);
    if (creation(this.state) !== 'garden' || this.state.genVersion === 2) {
      drawArtwork(createCanvasBackend(g, this.F, this.state.design?.weight), this.scene,
        this.state, this.theme, pal, (this.state.design?.duration ?? 8) * 1000);
      return canvas.toDataURL('image/png');
    }
    const still = letters.map(l => ({
      ...l, x: l.tx, y: l.ty, birth: 0, tb: 0, cut: l.endEls ? 0 : null
    }));
    renderScene({
      letters: still, S, C: pal.C, theme: this.theme, recoil: 20
    }, 10000, createCanvasBackend(g, this.F, this.state.design?.weight), {
      drawUnderlay: this.theme.ripples ? drawRipples : null
    });
    return canvas.toDataURL('image/png');
  }

  savePNG() {
    if (creation(this.state) !== 'garden') return this.output.quick('png');
    exportPNG(this.cv, () => this.timeline ? this.frame() : this.paint(this.now(), false), this.theme.pngName, this.projects.notify);
  }

  saveSVG() {
    this.output.quick('svg');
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

  plant(point) {
    this.addBloom(point);
    this.tabs?.plant(point);
  }

  invite(x,y) {
    this.timeline = null;
    if (this.motion.matches) {
      this.stillVisitor = {x,y};
      this.loop.invalidate();
      return;
    }
    const now = this.now();
    this.butterflies.spawn(x,y,{
      width:this.W, height:this.H, S:this.Sd, now, perch:this.perch, rand:this.ambRand
    });
    const count = this.theme.emission?.onTap;
    if (count) this.particles.emit({
      x,y,count, S:this.Sd || 120, now, rand:this.ambRand, studioParticleMode:this.state.particles
    });
  }

  mount() {
    this.letters = [];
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
    this.addBloom = point => {
      this.planting.add(point, this.now(), this.state.species);
      this.loop?.invalidate();
    };
    this.tabs = connectLocalTabs(this.rootEl, this.theme.channel, this.addBloom);
    this.butterflies.reset();
    this.particles.clear();

    this.resize();
    this.inputCtrl = attachInputController({
      inputEl: this.inp,
      isTypeMode: () => !this.presenting && this.state.mode === 'type' && !document.querySelector('dialog:modal'),
      isBlockedTarget: this.theme.isStudio ? t => Boolean(t && t.closest && t.closest('[data-tg="studio"], .editor, .edit-launch')) : null,
      now: () => this.now(),
      onAddChar: (ch, t) => this.add(ch, t),
      onWither: t => this.wither(t),
      onClear: () => this.upd({ liveText: '' }),
      onSavePNG: () => this.savePNG(),
      onSaveSVG: () => this.saveSVG(),
      onResize: () => this.loop?.resize(),
      onPointerActivity: t => {
        this.lastKey = t;
      }
    });

    const emit = this.theme.emission;
    this._onMove = e => {
      if (this.motion.matches) return;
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
      if (ev.target.closest('a[href], [data-tg="projects"]')) return;
      if (this.theme.isStudio && ev.target && ev.target.closest && ev.target.closest('[data-tg="studio"], [data-tg="top-left"]')) return;
      const touch = ev && ev.pointerType && ev.pointerType !== 'mouse';
      const onCanvas = ev && ev.target === this.cv;
      if (touch) {
        if (ev.cancelable && (onCanvas || (ev.target.closest && ev.target.closest('button')))) ev.preventDefault();
      } else {
        this.inp.focus({ preventScroll: true });
      }
      if (onCanvas) {
        if (creation(this.state) === 'art') return;
        if (isLetter(this.state)) { this.replay(); return; }
        this.invite(ev.clientX,ev.clientY);
        const point = this.planting.tap(ev.clientX, ev.clientY, this.now(), this.W, this.H, this.ambRand);
        if (point) this.plant(point);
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

    this.projects = mountProjects(this);
    if (this.theme.isStudio) this.editor = mountEditor(this);
    this.updateUI();

    this.loop = createLoop({
      clock: this.clock, target: this.cv, still: () => this.motion.matches,
      onFrame: () => this.frame(),
      onResize: () => this.resize()
    });
    this.motionChanged = () => {
      this.particles.clear();
      this.butterflies.reset();
      this.stillVisitor = null;
      if (isLetter(this.state)) this.replay();
      else if (this.timeline) this.seek(this.state.design.duration * 1000);
      this.loop.invalidate();
    };
    this.motion.addEventListener('change',this.motionChanged);
    this.loadFont().then(() => { if (!this.closed) this.loop.start(); });
    this.output = mountOutput(this);

    if (!this.inputCtrl.isTouch && this.inp) {
      setTimeout(() => {
        if (document.activeElement === document.body && this.state.mode === 'type') this.inputCtrl.focus();
      }, 50);
    }
  }

  unmount() {
    this.closed = true;
    this.motion.removeEventListener('change',this.motionChanged);
    this.output.destroy();
    this.editor?.destroy();
    this.projects.destroy();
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
