# Garden — Phase 0 Audit & Baseline Report

**Audited commit:** `16949a7` (plus pre-Phase-0 setup `package.json`, `scripts/profile-phase0.mjs`, `.gitignore`)  
**Repository:** https://github.com/Prajwal020/Garden  
**Live deployment:** https://prajwal020.github.io/Garden/

---

## 1. Corrections to Section 2 (Initial Briefing)

Verification against the checked-out codebase and git history revealed the following factual corrections and refinements to Section 2:

| Topic | Section 2 Statement | Observed Fact |
|---|---|---|
| Git history | "one commit" | Repository has **3 commits** (`618becb`, `1d8f6b1`, `16949a7`) before Phase 0. |
| Total size | "about 620 KB total" | **620,734 bytes** (606.2 KiB) across the 8 root `.html` files (`11,074` lines total). |
| Seeded RNG usage | "a `seed` in state with a `rng(seed)` helper" | `this.rng(seed)` exists in all 7 interactive editions, **but live Type mode initializes `this.rand = Math.random`**. Only `buildPoster()` uses `this.rng(...)` temporarily before restoring `Math.random`. Ambient particle emitters (`emitSpores`, `shedPetals`, `emitMotes`), butterflies (`spawnFly`), live session identity (`liveInit`), and "Regrow garden" button clicks all call `Math.random()` directly. |
| Live presence / assets | "`liveConnect()` returns without a server; only `?tglocal` syncs tabs" | Verified, and additionally `/vendor-supabase.js` and `/glyphs.json` (present in the original Claude Design prototype) do not exist in the repo. Each interactive edition uses a distinct `BroadcastChannel` name (`tg-live`, `tg-meadow-live`, `tg-lotus-live`, `tg-night-live`, `tg-sakura-live`, `tg-desert-live`, `tg-studio-live`). |
| Initial canvas state | (Implied uniform behavior) | Only `studio.html` calls `this.seedDemo('studio')` on mount; the other 6 interactive editions boot to an empty canvas with a blinking cursor until the user types. Each edition sets its own default `state.text` (`in bloom`, `still water`, `night glow`, `sakura wind`, `arid bloom`, `mix & grow`) and default `seed` (`7`, `11`, `9`, `14`, `19`, `23`) for Poster mode. |
| Export filename | `type-garden.html` vs. others | `type-garden.html` exports `garden.png` / `garden.svg`, whereas the other 6 editions export `<edition-slug>.png` / `<edition-slug>.svg`. |
| Studio Cactus species | "8 species" | `studio.html` includes `cactus` in `SPECIES`, but `drawBloom()` only draws `cactusFlower` on curved `vine()` stems—omitting `desert-bloom.html`'s `padCactus`, `cactusArm`, and `agave` generators/renderers. |

---

## 2. Per-Edition Feature Inventory

| Edition (`*.html`) | Size (Bytes / Lines) | Display Font (`this.F`) | Default Poster Text / Seed | Botanical Elements & Species | Ambient / Interactive Systems | Palettes / Motion Presets | Export |
|---|---:|---|---:|---|---|---|---|
| `index.html` | 32,129 B / 444 L | All 7 Google Fonts loaded | Landing cards | 7 live `<canvas data-specimen>` mini-renderers (`drawRose`, `drawPoppy`, `drawDaisy`, `drawLotus`, `drawLily`, `drawSakura`, `drawMoonflower`, `drawCactusPad`, `drawCactusFlower`) | Hover sway (`pointermove` lean), keyboard `1`–`7` navigation | N/A | N/A |
| `type-garden.html` | 80,526 B / 1,829 L | `Playfair Display` (700) | `'in bloom'` / `7` | Procedural curved `vine()`, `curl()`, `thorn()`, `leaf()`, multi-petal spiral `rose()` | Pointer-reactive lean (`faceTurn`), click butterfly (`spawnFly`/`butterfly`), double-tap gift rose, `?tglocal` peers | 10 palettes (default `Rose noir`) / 7 presets (`breathe` 3s .. `visit` 7s) | PNG (`garden.png`), SVG, Poster MP4/WebM & `.zip` frames |
| `sunlit-meadow.html` | 87,038 B / 1,985 L | `Fraunces` (700, opsz 9..144) | `'in bloom'` / `7` | `poppy`, `daisy`, hanging `bell` flower, mixed wildflower word/stem generator (`pickSpecies`), continuous `sway` wind | Pointer lean, butterfly, double-tap wildflower gift, calm `210ms` boil | 10 palettes (default `Sunlit meadow`) / 7 presets (`4s` Breathe) | PNG, SVG, Poster MP4/WebM & `.zip` |
| `lotus-pond.html` | 91,922 B / 2,123 L | `Cormorant Garamond` (700) | `'still water'` / `11` | `lotus`, double-ring `lily`, `iris`, `cattail`, notched floating `pad()`, `drawRipples()` beneath letters | Pointer lean, butterfly (perches on `lotus`/`lily`), double-tap pond gift + ripple, `220ms` boil | 10 palettes (default `Jade pond`) / 7 presets (`Float` 4s, `Ripple gust`, `Firefly`, etc.) | PNG, SVG, Poster MP4/WebM & `.zip` |
| `night-bloom.html` | 82,177 B / 1,363 L | `Syne` (700) | `'night glow'` / `9` | `aster` (with glowing disk halo), `moonflower` (5-pointed pleated star), `lantern` pod, dark canvas halos | `emitSpores()` / `drawSpores()` attracted gently toward pointer; emitting on type, space, click; poster ambient spore loop | 10 palettes (default `Bioluminescence`) / 7 presets (`Pulse` 3.5s, `Solar wind`, `Magnet`, etc.) | PNG, SVG, Poster MP4/WebM & `.zip` |
| `sakura-wind.html` | 78,712 B / 1,114 L | `Bodoni Moda` (700, opsz 6..96) | `'sakura wind'` / `14` | Wood-toned branches, notched 5-petal `sakura()`, closed `bud()`, continuous breeze `sway` | `shedPetals()` / `drawPetals()` triggered on space cut, backspace wither, canvas click, and fast pointer sweep (`spd > 32`); poster falling petals | 10 palettes (default `Sakura night`) / 7 presets (`Petal drift` 4s, `Bloom & fall`, `Lantern`, etc.) | PNG, SVG, Poster MP4/WebM & `.zip` |
| `desert-bloom.html` | 73,873 B / 934 L | `Space Grotesk` (700) | `'arid bloom'` / `19` | Stiff `cactusArm()`, spine pairs (`spine()`), stacked `growPads()` (`padCactus()`), `agave()` rosettes, `cactusFlower()` crowns; no wind sway | Stiffer spring recoil (`1.6s` decay), butterfly, double-tap `cactusFlower` gift, `190ms` boil | 10 palettes (default `Sonoran sun`) / 7 presets (`Heat shimmer` 3.5s, `Dust gust`, `Sun arc`, etc.) | PNG, SVG, Poster MP4/WebM & `.zip` |
| `studio.html` | 94,357 B / 1,276 L | All 6 Google Fonts (default `Fraunces`) | Live `'studio'` on mount; Poster `'mix & grow'` / `23` | Selectable multi-species mix (`rose`, `poppy`, `daisy`, `lotus`, `lily`, `sakura`, `aster`, `cactus` blossom) | Collapsible top-left Studio drawer: typeface chips, species multi-toggle, `density`/`boil`/`sway` sliders, particle mode (`none`/`spores`/`petals`), 5 custom `<input type="color">`, `Regrow garden` & `Sample text` | 10 palettes (default `Studio noir`) / 7 presets (`3.5s` Breathe .. `7s` Visitor) | PNG, SVG, Poster MP4/WebM & `.zip` |

All 7 interactive editions share identical typing controls (`type` grows stems/blooms, `Space` cuts stems & blooms word endings, `Backspace` withers last glyph, `Enter` clears canvas, `Cmd/Ctrl+S` saves PNG, `Cmd/Ctrl+Shift+S` saves SVG) plus mobile hidden `<input data-tg="input">` with IME `compositionstart`/`compositionend` + `inputDiff()` + `visualViewport` keyboard offset tracking (`--tg-top`, `--tg-h`).

---

## 3. Duplicated-Code Map

Static analysis across all 8 HTML files (`11,074` lines total) found **`5,756` duplicated line occurrences** (`52.0%` line-level duplication across files) and **`72` common methods** duplicated nearly verbatim across all 7 interactive editions.

| File | Total Lines | CSS Lines | HTML Lines | JS Lines | Methods | Duplicated Line Hits | Unique Responsibility (Target Module) |
|---|---:|---:|---:|---:|---:|---:|---|
| `index.html` | 444 | 86 | 133 | 225 | 22 fns | 18 | Landing grid + specimen thumbnails (`src/themes/*` + landing script) |
| `type-garden.html` | 1,829 | 467 | 73 | 1,289 | 80 | 1,015 | `rose()` + `Rose noir` config |
| `sunlit-meadow.html` | 1,985 | 475 | 73 | 1,438 | 83 | 1,070 | `poppy()`, `daisy()`, `bell()`, meadow mix config |
| `lotus-pond.html` | 2,123 | 475 | 73 | 1,576 | 85 | 1,063 | `lotus()`, `lily()`, `iris()`, `cattail()`, `pad()`, `drawRipples()` |
| `night-bloom.html` | 1,363 | 165 | 73 | 1,126 | 84 | 795 | `aster()`, `moonflower()`, `lantern()`, `emitSpores()` / `drawSpores()` |
| `sakura-wind.html` | 1,114 | 142 | 73 | 900 | 81 | 654 | `sakura()`, `bud()`, `shedPetals()` / `drawPetals()` |
| `desert-bloom.html` | 934 | 104 | 73 | 758 | 80 | 531 | `cactusArm()`, `padCactus()`, `agave()`, `cactusFlower()`, `spine()` |
| `studio.html` | 1,276 | 143 | 119 | 1,015 | 85 | 610 | Unified multi-species `drawBloom()`, `emitMotes()` / `drawMotes()`, Studio drawer UI |

**Shared subsystems duplicated across all 7 interactive engines (Phase 1 extraction map):**

- `src/core/rng.js`, `src/core/math.js`: `h()`, `spr()`, `eo()`, `eb()`, `rng()`, `bez()`, `at()`, `jit()`, `vine()`, `curl()`, `weave()`, `layerAt()`.
- `src/render/canvas-backend.js`, `src/render/svg-backend.js`, `src/render/path.js`: `path()`, `backend()`, `strokeRange()`, `savePNG()`, `saveSVG()`.
- `src/typography/layout.js`: `mw()`, `layoutCore()`, `layout()`.
- `src/environment/organisms.js`, `src/environment/particles.js`: `spawnFly()`, `flyOff()`, `drawFlies()`, `butterfly()`, `faceTurn()`, `emitSpores`/`shedPetals`/`emitMotes`.
- `src/export/video.js`, `src/export/zip.js`, `src/export/crc32.js`: `exportVideo()`, `exportFrames()`, `zip()`, `crc32()`, `fname()`, `dl()`.
- `src/ui/shell.js`, `src/ui/mobile-input.js`: `buildDOM()`, `updateUI()`, `syncVV()`, `inputDiff()`, `key()`, `mark()`, `refocus()`, responsive CSS tokens.
- `src/themes/*.js` & `src/botanicals/*.js`: edition config (fonts, palettes, presets, defaults) and species geometry/renderers.

---

## 4. Baseline Performance Profile

Measured locally with `node scripts/profile-phase0.mjs` (system Chrome, headless `1280×720`, 89 `requestAnimationFrame` intervals per run after settle):
- Interactive editions seeded via `window` typing / default demo (`type-garden`: `in bloom`, `sunlit-meadow`: `in bloom`, `lotus-pond`: `still water`, `night-bloom`: `night glow`, `sakura-wind`: `sakura wind`, `desert-bloom`: `arid bloom`, `studio`: `studio`).
- `0` console/page errors observed across all 24 runs.

| Edition | DPR 1 (1× CPU) Med / p95 / Max (FPS) | DPR 2 (1× CPU) Med / p95 / Max (FPS) | DPR 1 (4× CPU Throttle) Med / p95 / Max (FPS) |
|---|---|---|---|
| `index.html` | `8.34 / 8.6 / 8.8 ms` (`120.0 fps`) | `8.33 / 8.6 / 8.7 ms` (`120.1 fps`) | `8.43 / 8.7 / 16.7 ms` (`118.7 fps`) |
| `type-garden.html` | `8.42 / 8.5 / 16.7 ms` (`118.7 fps`) | `9.08 / 16.6 / 16.8 ms` (`110.1 fps`) | `11.23 / 16.8 / 16.8 ms` (`89.0 fps`) |
| `sunlit-meadow.html` | `8.33 / 8.5 / 8.7 ms` (`120.1 fps`) | `8.43 / 8.6 / 16.7 ms` (`118.7 fps`) | `8.80 / 16.6 / 16.8 ms` (`113.6 fps`) |
| `lotus-pond.html` | `9.64 / 16.7 / 16.8 ms` (`103.7 fps`) | **`15.35 / 25.1 / 41.7 ms` (`65.1 fps`)** | `9.83 / 16.7 / 16.8 ms` (`101.7 fps`) |
| `night-bloom.html` | `8.33 / 8.5 / 8.6 ms` (`120.0 fps`) | `11.61 / 16.8 / 17.0 ms` (`86.2 fps`) | `9.08 / 16.7 / 16.7 ms` (`110.1 fps`) |
| `sakura-wind.html` | `10.30 / 16.7 / 16.9 ms` (`97.1 fps`) | `13.11 / 16.8 / 17.0 ms` (`76.3 fps`) | `10.67 / 16.8 / 16.9 ms` (`93.7 fps`) |
| `desert-bloom.html` | `8.33 / 8.5 / 8.7 ms` (`120.0 fps`) | `8.33 / 8.5 / 8.8 ms` (`120.0 fps`) | `8.33 / 8.5 / 8.7 ms` (`120.0 fps`) |
| `studio.html` | `11.80 / 16.7 / 16.9 ms` (`84.8 fps`) | `12.92 / 17.0 / 17.1 ms` (`77.4 fps`) | `13.01 / 16.8 / 25.1 ms` (`76.9 fps`) |

**Key takeaway:** On this 120 Hz desktop display, `lotus-pond.html` at DPR 2 (`2560×1440` backing store) shows the heaviest tail latency (`25.1 ms` p95 / `41.7 ms` max) because it redraws the full scene + multi-layered lotus/lily petals + water ripples every frame with no static-layer caching. Under Phase 7 budgets, DPR capping and static layer caching will directly target `lotus-pond`, `sakura-wind`, `night-bloom`, and `studio`.

---

## 5. Bug List

1. **Non-deterministic generation & ambient simulation (all 7 interactive editions):**
   - `this.rand = Math.random` is active during live typing (`gen()`, `genEnd()`, `wordParams()` fallback seed perturbation), making typed pieces unrepeatable even with fixed `state.seed`.
   - `spawnFly()`, `emitSpores()` (`night-bloom.html`), `shedPetals()` + fast-pointer shedding (`sakura-wind.html`), `emitMotes()` (`studio.html`), `liveInit()`, and `pRegrowEl` click handlers call `Math.random()` directly.
2. **`saveSVG()` fidelity mismatches & broken offline fonts (all 7 interactive editions):**
   - `saveSVG()` invokes `this.render(...)` only; it omits `drawFlies()`, double-tap `gifts`, `drawSpores()`, `drawPetals()`, `drawMotes()`, and any `globalAlpha` transparency.
   - `saveSVG()` embeds `<style>@import url('https://fonts.googleapis.com/...')</style>`, which fails offline and in many vector editors (Figma/Illustrator/Inkscape substitute fallback serif/sans).
3. **Export pipeline fragility (`exportVideo()` & `exportFrames()`):**
   - `exportVideo()` paces encoding with real-time `setTimeout` (`captureStream(0)` + `requestFrame()`), so slow machines skip or stretch frames.
   - Neither `exportVideo()` nor `exportFrames()` wraps generation in `try / finally`, leaving `state.busy = true` (permanently disabling export buttons) if `MediaRecorder` throws.
   - No `AbortController` / cancel flow is implemented.
4. **Light-palette button legibility bug in `type-garden.html`:**
   - `type-garden.html` (`[data-tg="btn"]`, lines 148–156) hardcodes `border: 1px solid #3A3A3A; color: #BDBDBD` inside `opacity: 0.6` `[data-tg="bar"]` (plus `#3A3A3A` on `[data-tg="pal"]`). On light palettes (`Paper #F3EEE4`, `Butter #FFE9A8`, `Blush #FAD4D8`), the `PNG` and `SVG` buttons become nearly invisible (unlike the 6 sibling editions that use `color: inherit` and `--tg-border`).
5. **`studio.html` incomplete `Cactus` species & missing `line` color picker:**
   - Selecting only `Cactus` in `studio.html` draws `cactusFlower` heads on sinuous `vine()` stems rather than ribbed `cactusArm()`, `padCactus()`, or `agave()` forms.
   - `customColors` (`st-colors`) has 5 inputs (`Bg`, `Bloom`, `Accent`, `Stem`, `Text`) and omits `line`, falling back to hardcoded `#FFFFFF` in `pal()`, which hides spiral/stamen linework on white/cream custom backgrounds.
6. **Dead code & inert stubs across editions:**
   - `type-garden.html` (`1649–1678`): unused `'reference'` preset branch + `bars()` method (`'reference'` is omitted from `PRESETS`).
   - All 7 interactive editions: `LIVE = { url: '', key: '' }`, `/vendor-supabase.js` dynamic loader, and `liveConnect()` Supabase path never execute without a backend (only `?tglocal` triggers local `BroadcastChannel` sync).
7. **Font metrics race on initial render:**
   - `layout()` / `studio.html`'s `this.seedDemo('studio')` executes synchronously before `document.fonts.load(...)` completes, computing initial character widths (`mw(ch)`) from fallback system fonts and snapping only once the async font promise resolves.
8. **Missing teardown / lifecycle cleanup:**
   - Standalone HTML ports omit `unmount()` cleanup for `requestAnimationFrame`, window/document listeners, `visualViewport` listeners, and active `BroadcastChannel` instances.

---

## 6. Accessibility Findings

1. **`prefers-reduced-motion` ignored (all 8 files):**
   - No `@media (prefers-reduced-motion: reduce)` CSS rules and no `window.matchMedia('(prefers-reduced-motion: reduce)')` checks in JS. Continuous line boil (`120 ms`–`220 ms` jitter), breeze sway, spores, drifting petals, butterfly flapping, and card specimen loops run unconditionally.
2. **Temporal frequency check (> 3 Hz):**
   - `butterfly()` wing-opening factor `Math.abs(Math.cos(t * 17 + f.seed))` cycles at **`17 / π ≈ 5.4 Hz`** (`17 rad/s`), and geometric line `boil` steps every `120 ms` (**`8.33 Hz`**) in `type-garden.html`, `night-bloom.html`, and `studio.html` (`5.56 Hz` in `sakura-wind.html`, `5.26 Hz` in `desert-bloom.html`, `4.76 Hz` in `sunlit-meadow.html`, `4.55 Hz` in `lotus-pond.html`). While spatial amplitude is modest (non-full-screen flash), both exceed 3 Hz and should be throttled/disabled under reduced motion and softened where needed in Phase 7.
3. **Missing canvas & live-region semantics:**
   - Interactive `<canvas data-tg="cv">`, `<canvas data-tg="pcanvas">`, and landing `<canvas data-specimen>` elements lack `role="img"` and dynamic `aria-label` describing the rendered text.
   - Export/save progress (`[data-tg="p-status"]`) and Type-mode PNG/SVG saves lack `aria-live="polite"` announcements.
4. **Missing ARIA toggle state & button semantics:**
   - Mode tabs, palette swatches, poster presets, Studio chips (`font`, `species`, `particles`), and `Studio ▾` toggle do not expose `aria-pressed` or `aria-expanded`.
5. **Contrast failures (< 4.5:1 WCAG AA):**
   - `index.html` footer `.bottom` sets `#777` on `#080909` (luminance ratio ≈ **4.4:1**, below `4.5:1`).
   - `[data-tg="bar"]` / `[data-tg="hints"]` apply `opacity: 0.6` (`0.62` in newer editions), dropping secondary hint text contrast below `4.5:1` on colored palettes (e.g., `#FFFFFF` at `0.6` opacity over `Tomato #FF1400`, or dark text over ochre/blush).
   - `type-garden.html` hardcoded `#BDBDBD` buttons on `Paper` (`#F3EEE4`) and `Butter` (`#FFE9A8`) fail even `1.5:1`.
6. **Sub-44 px touch targets on mobile & Studio:**
   - `[data-tg="sw"]` palette buttons are `22×22 px` on desktop and clamp to **`13–22 px`** on viewports `<= 600 px` (`< 44×44 px` minimum recommended touch target). Studio custom color boxes (`26×26 px` swatch) and compact chips are similarly undersized for coarse pointers.
7. **Information conveyed by color/ring alone:**
   - Selected palette swatches and presets rely primarily on border color changes without non-color state attributes (`aria-pressed="true"` / checkmark indicator).
