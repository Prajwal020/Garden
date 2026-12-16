# Changelog

## Phase 7 follow-up — V2 preview performance

- Reused fully open V2 flowers in Low and Balanced live previews. Cursor movement and wind still move each bloom. High, Ultra and the export dialog keep drawing the complete paths.
- Reused leaf and stem coordinates, batched wind calculations and corrected the profiler's allocation totals. [V2 measurements and limitations](docs/PERFORMANCE.md) cover all eight pages.

## Studio editor

- Replaced the two Studio menus with one Edit button on desktop and mobile. Sample text is in Text and Regrow garden is in Plants.

## V2 release

- Fixed V2 Sakura Wind so its side branches survive the change from spring flowers to summer or autumn leaves and bare winter wood.
- New gardens in all seven editions open in V2. Existing projects and links keep their generator. V1 remains available under Projects → Botanical style.

## Phase 7 — Performance, accessibility and project hygiene

- Added Auto, Low, Balanced, High and Ultra preview quality in Projects. Coalesced resizing, paused hidden previews and reused particle objects, path coordinates and static artwork. [Performance measurements](docs/PERFORMANCE.md) cover all eight pages. Sampled allocations fell but remain above zero.
- Added local WOFF2 subsets, their SIL Open Font License notices, a favicon and opt-in offline snapshots. Standalone builds now embed fonts and their notices. SVG export reads the bundled typeface.
- Added reduced-motion previews, canvas labels, live feedback, keyboard alternatives to planting and inviting butterflies, visible focus and contrast-aware controls.
- Restored [README media](docs/media/) and added a reproducible capture script. Kept the gallery order and number shortcuts as requested. The Type Garden remake is labelled in the gallery and credited in Projects.
- Added the scoped MIT grant for Prajwal’s original editions and Studio. The remake and third-party materials are excluded. See [NOTICE](NOTICE).

## Phase 6 — Botanical preview

- Added an opt-in V2 style under Projects in all seven editions. New sessions and older projects keep V1. A saved project or shared link preserves the selected version.
- Added seeded Poisson-disk placement around type, curved side shoots, shaded leaves, species-specific petals, coherent wind and eased growth and withering.
- Added a minimum 4.5:1 contrast ratio between the glyph fill and its protective outline in Canvas and SVG.
- Saved [paired contact sheets and motion comparisons](docs/previews/phase-6/). The default remains V1 pending visual review.

## Phase 5 — Creative modes

- Added Living Letters with editable occasion templates, timed reveals, tap-to-replay links and a reduced-motion fade. Greeting cards reuse the same messages and add three frames and four print sizes.
- Added wallpaper presets, custom dimensions, automatic text and plant layout, and optional clock and desktop guides.
- Added four seasons to Sakura Wind. Schema 4 keeps older Studio projects in Free type and older Sakura Wind projects in spring.
- Added [desktop and phone previews, exported artwork and seasonal samples](docs/previews/phase-5/) and [browser tests for each workflow](tests/e2e/creative.spec.js).

## Phase 4 — Export and sharing

- Added the [export dialog](docs/previews/phase-4/) with custom sizes, presets, quality, animation timing, progress and cancellation in every edition. The [export matrix](docs/EXPORT_MATRIX.md) lists the supported formats and constraints.
- Replaced wall-clock recording with fixed-step rendering, native VP8 and H.264 encoding where available, and local WebM and MP4 writers. Kept ZIP frame export. Added transparent PNG and JPEG. SVG now embeds the selected font.
- Added validated, compressed fragment links, read-only presentation, file fallback and per-edition [social previews](docs/previews/social/).
- Dropped the optional GIF encoder to keep the runtime dependency-free and avoid another in-memory colour quantizer. The frame archive can be converted externally.

## Phase 3 — Garden Studio

- Added a full editor with six collapsible sections, control resets, editable seeds, history and a focus view. The desktop quick controls are still available.
- Added multiline composition, plant geometry adjustments, atmospheric layers and timed playback with seeking. Existing projects migrate to schema 3 with the original v1 settings.
- Added [Studio previews](docs/previews/phase-3/) and browser checks for reversible edits, deterministic scrubbing and touch layouts.

## Phase 2 — Reproducible gardens, history and projects

- Separated live animation timing from generated geometry. Clearing, retyping and reloading the same config reproduce the same plants. Regrow now changes the stored seed.
- Froze generator v1 with reference hashes for Type and Poster in every edition. Added config validation, migration, quantized scene hashes and invalid-file tests.
- Added undo, redo and reset across the seven interactive pages. A slider drag is one history step.
- Added Projects with IndexedDB snapshots, previews, separate autosaved drafts, rename, duplicate, confirmed deletion and JSON import/export. Storage failures leave JSON export available.
- Added Firefox and WebKit checks and [desktop and mobile previews](docs/previews/phase-2/).

## Gallery navigation

- Added a Back link beside Type and Poster in every garden and Studio. It returns to the gallery even when the page was opened directly.

## Phase 1 — Shared garden engine

- Moved the seven embedded garden engines into native modules with a shared UI, typography, growth, motion, drawing and export pipeline. The gallery retains its specimen artwork.
- Kept the root URLs. Added a dependency-free standalone build for opening pages from disk.
- Removed the unused remote presence configuration, no-op connection attempts and associated idle reconnect timers. The optional local BroadcastChannel, cursor interaction and double-tap blooms remain available. Local tabs use a separate random identity so two tabs with the same seed can interact.
- Replaced Studio's duplicate flower menu list with registered species metadata. Clover demonstrates an opt-in extension without changing the default menu.
- Added browser checks for standalone loading, planting, local tab isolation, Poster rendering and the Clover example. The original Phase 0 screenshots and tolerance remain unchanged.
- Prevented a false success message and empty download when MediaRecorder produces no video data. Recording tracks are released after export.

## [Phase 0] — Audit, Determinism Foundations & Golden Baseline

### Added
- `docs/AUDIT.md`: Complete baseline audit across all 8 HTML files (`620,734` bytes / `11,074` lines), including corrections to the initial repo summary, per-edition feature inventory, duplicated-code map (`5,756` duplicated line occurrences / `72` common methods), headless Chrome frame-time profiles (DPR 1, DPR 2, and DPR 1 with 4× CPU throttle), bug inventory, and accessibility findings.
- Seeded PRNG streams (`stream()`, `initSeeds()`, `?tgseed=<int>`): Replaced all `Math.random()` calls in live typing, poster generation, butterflies (`spawnFly`), night spores (`emitSpores`), sakura petals (`shedPetals` & pointer sweep), studio motes (`emitMotes`), regrow controls, and peer identity initialization with deterministic `mulberry32`-family streams (`type`, `ambient`, `live`, `regrow`).
- Injectable animation clock (`now()`, `window.__tgClock`, `window.__tgIndex`): Replaced wall-clock `performance.now()` and `requestAnimationFrame` timestamps in layout, rendering, growth, particles, and landing specimens with an injectable clock supporting paused single-step progression for automated visual testing (while leaving `exportVideo()` real-time `MediaRecorder` pacing untouched).
- Playwright verification suite & golden baseline:
  - `playwright.config.js`, `tests/global-setup.mjs`, `tests/e2e/helpers/garden-harness.js`, `tests/e2e/golden.spec.js`, and `scripts/capture-phase0-goldens.mjs`.
  - Offline Latin font fixtures in `tests/fixtures/fonts/` covering all 7 Google Fonts families (`Bodoni Moda`, `Cormorant Garamond`, `DM Mono`, `Fraunces`, `Playfair Display`, `Space Grotesk`, `Syne`).
  - 48 frozen-time golden PNGs in `tests/goldens/phase0/` covering all 8 editions across `1280×720` and `390×844` at `0.5s`, `3s`, and `8s`.
- `docs/contact-sheet-1280x720.png`, `docs/contact-sheet-390x844.png`, and `docs/contact-sheet-phase0.md` comparing live deployment frames (`https://prajwal020.github.io/Garden/`) side by side against the seeded Phase 0 goldens.
