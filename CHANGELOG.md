# Changelog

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
