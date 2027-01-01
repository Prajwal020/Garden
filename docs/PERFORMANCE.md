# Phase 7 performance

## V2 live previews

Run `node scripts/profile-phase7.mjs` after installing the development dependencies. These local headless Chrome runs compare the V2 site at `4943a3e` with the updated preview renderer. Both runs used the same corrected profiler. It removes the drawing probes after the first artwork appears and counts native function names such as `toString` correctly in the heap sample.

The [test scenes](../tests/e2e/helpers/garden-harness.js) ran at 1280 × 720 and DPR 1. Each measurement spans 90 animation timestamps after 1.5 seconds of warm-up. The interactive pages used Auto at normal speed and Balanced at 4× CPU throttling. The gallery uses its own fixed settings.

| Page | Auto fps before | Auto fps after | 4× fps before | 4× fps after | First artwork after, ms | First artwork after at 4×, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gallery | 120 | 111.3 | 116.1 | 114.9 | 183 | 725 |
| Sunlit Meadow | 57.7 | 78.6 | 41.6 | 52.1 | 267 | 659 |
| Lotus Pond | 19.8 | 58.4 | 22.9 | 53.1 | 288 | 665 |
| Night Bloom | 28.5 | 69.8 | 36.7 | 51.4 | 274 | 809 |
| Sakura Wind | 16.4 | 55.9 | 15.8 | 25.7 | 282 | 923 |
| Desert Bloom | 44.5 | 82.2 | 61 | 81.5 | 255 | 730 |
| Studio | 29.7 | 61 | 23.2 | 60.3 | 274 | 679 |
| Type Garden remake | 66.3 | 61.7 | 40 | 61.7 | 286 | 630 |

All eight pages reached 55 fps in the unthrottled run. Auto ended at Balanced for Sunlit Meadow and Desert Bloom and Low elsewhere. Sakura Wind fell below the 30 fps throttled target in the full run. Three repeats with the same settings measured 63.6, 61.7 and 81.5 fps. The gallery loaded 41,642 decoded bytes excluding fonts. These results depend on host load and hardware.

The heap sampler recorded 79,156 → 5,445 KiB for Lotus Pond, 54,979 → 4,804 KiB for Studio and 5,995 → 5,835 KiB for the gallery over 60 frames. V2 reuses leaf, stem and stroke coordinates and transforms points in batches. Stem shading, element drawing and ripples still allocate. The measurements exclude the pixel storage of detached canvases.

For all seven interactive pages, V2 canvas comparisons at 0.5, 3 and 8 seconds found no pixels over the eight-level channel threshold at High. Low and Balanced use a double-resolution cache for open flowers. Resampling changed up to 1.45% of pixels in those previews, mostly at petal edges. The [cache test](../tests/e2e/botanical.spec.js) checks reuse, movement, palette changes and switching back to High. The legacy V1 screenshot threshold is unchanged.

## Sakura Wind balanced optimization

Profiled in headless Chrome on Windows (`12th Gen Intel(R) Core(TM) i5-12450H`, 12 logical cores, 17 GB RAM) at `1280 × 720`, DPR 1, Balanced quality under `4×` DevTools CPU throttling (`100` branches, `44` blossoms, `26` buds for `sakura wind` at seed `14`):

- **Root causes:** Each stem segment drew 5 overlapping tapered `strokeRange` paths plus relief strokes (`~700` `stroke()` calls/frame across 100 branches), recomputed `mix()` hex strings per segment (`foliage-v2.js`), evaluated `h(i)` trigonometric hashes (`Math.sin`) ~16,000 times/frame in `wind.js` across adjacent stem vertices sharing the same ~15 integer wind grid cells, and allocated new coordinate arrays inside falling-petal (`particles.js`) and pollen-dot (`flowers-v2.js`) drawing.
- **Changes (High and Ultra unchanged):**
  - Memoized integer wind grid hashes `h(i)` in a direct-mapped fixed `Float64Array` table and hoisted loop-invariant wind phase calculations out of `warpPath` (`wind.js`).
  - Cached per-stem blended palette hex strings in a `WeakMap` and scaled `shadeStem` taper strokes by `B.detail` (`2` steps in Balanced, `1` in Low, leaving High, Ultra, SVG, and exports at `5`).
  - Reused preallocated 6-point petal and 10-point dot buffers when `B.immediate` is true.
- **Before vs. after (`4×` CPU throttle, Balanced):**
  - Full [profile-phase7.mjs](../scripts/profile-phase7.mjs) suite: `36.3 fps` (`p95 50 ms`) pre-fix → **`116.1 fps` (`p95 8.6 ms`)** post-fix (prior table above recorded `25.7 fps` full-run / `63.6–81.5 fps` isolated on another run). All 8 editions cleared `102.7–120.0 fps` (`p95 8.5–16.7 ms`) at `4×` Balanced and `59.0–120.0 fps` unthrottled (`Auto` stayed in `high` on 7/8 pages and `balanced` on `lotus-pond`).
  - Three isolated repeats on `sakura-wind.html` (`4×`, Balanced):
    - Before (no active particles): `51.4, 31.5, 34.5 fps` (`p95 41.7, 124.9, 108.2 ms`).
    - After (no active particles): **`113.6, 110.1, 116.1 fps`** (`p95 8.5–16.6 ms`, `p50 8.3–8.4 ms`).
    - After (`59` falling petals): **`110.1, 117.4, 100.8 fps`** (`p95 8.5–24.9 ms`, `p50 8.3–8.4 ms`).
  - Host scheduling & display vsync cause ~10–20% run-to-run frame-rate variance on Windows laptop Chrome.
- **Preserved baselines & open allocations:** Checking V2 High goldens (`sakura-wind`, `lotus-pond`, `studio`, and all 4 seasons) reported `0.0000%` pixel difference across all 22 frames. Remaining per-frame GC churn comes from `drawElement` coordinate wrappers, per-frame `warpPath` array arguments on SVG/buffered callers, glyph `strokeText`/`fillText` passes, and Lotus Pond's `createMotifs` initial bitmap caching if Auto steps down during profiling (`6,039 KiB` Studio, `5,675 KiB` Gallery over 60 frames; zero-allocation remains open).

## Original V1 measurements

The original measurements used V1 at commit `073aabd`. The Phase 6 comparison (`9707126`) used `--before` to supply the original local test font responses. The flag only changes font routing. The site now loads those subsets directly.

The viewport was 1280 × 720 at DPR 1, using the fixed V1 text and seeds from [the visual test harness](../tests/e2e/helpers/garden-harness.js). Timing begins after 1.5 seconds of warm-up with 90 animation timestamps per sample. The 4× run uses DevTools CPU throttling, with Balanced explicitly selected on the seven interactive pages. The gallery has a fixed 2× DPR ceiling. The Phase 6 column uses its only quality setting.

| Page | Phase 6 fps | Phase 7 Auto fps | Phase 6 at 4× | Phase 7 at 4× | First artwork, ms | First artwork at 4×, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gallery | 94.5 | 107.9 | 92.9 | 74.2 | 167 | 1119 |
| Sunlit Meadow | 62.5 | 60.7 | 53.7 | 71.7 | 309 | 1040 |
| Lotus Pond | 37.6 | 86.1 | 39.6 | 61.7 | 305 | 908 |
| Night Bloom | 82.8 | 80.3 | 85.4 | 90.5 | 289 | 1007 |
| Sakura Wind | 52.1 | 96.2 | 53.4 | 77.4 | 635 | 971 |
| Desert Bloom | 120 | 120 | 112.4 | 118.7 | 562 | 884 |
| Studio | 68.5 | 74.7 | 56.2 | 66.3 | 698 | 1081 |
| Type Garden remake | 66.8 | 67.2 | 58.1 | 65.1 | 299 | 988 |

The gallery loaded 41,312 decoded bytes excluding font binaries, including its CSS. First artwork measures time from navigation to the first canvas fill, text or image draw on a connected canvas. It excludes time until the display presents the frame. All local V1 samples cleared the 55 fps, 30 fps throttled, 150 KB and 1.5 s targets. Measurements vary with system load, GPU, viewport, seed and browser. Physical phones, an independently selected mid-range laptop, slow networks and long messages need separate measurements.

## Preview settings

| Setting | DPR ceiling | Particle budget | Long contour sampling | Decorative effects |
| --- | ---: | ---: | --- | --- |
| Low | 1 | 35% | Every third point | Omit halos and stem relief |
| Balanced | 1.5 | 70% | Every second point | Fewer glow layers and no cactus shadow |
| High | 2 | 100% | All points | Full |
| Ultra | 3 | 150% | All points | Full |

Auto starts at High. Every 30 frames it checks the mean interval, stepping down above 18 ms and up after four consecutive windows below 14 ms. It ignores long interruptions. In the V1 run Auto ended on Low for Lotus Pond and High elsewhere. Quality changes affect the preview. The export dialog always renders the full scene. Quick PNG captures the live preview at its displayed canvas resolution.

The engine defers drawing until the typeface loads, coalesces resize notifications and suspends the animation loop for hidden or offscreen canvases. It caches static backgrounds and, at Low and Balanced, mature flowers and V1 foliage on detached canvases in live Type mode. Wind, cursor lean, growth and moving visitors continue to use live coordinates. The cache has a four-million-pixel limit per scene. Project files, typed text and seeds are unchanged by the governor.

## Allocation sampling

The Chrome DevTools heap sampler recorded estimated JavaScript allocations over the next 60 animation callbacks, including collected objects, at a 16 KiB sample interval. The profile excludes GPU memory. These measurements describe allocation traffic. Retained heap size was outside the sample.

| Page | Phase 6 KiB | Phase 7 KiB | Remaining high-volume work |
| --- | ---: | ---: | --- |
| Gallery | 9,568 | 5,594 | Daisy and vine geometry |
| Lotus Pond | 62,860 | 12,475 | Wind and stem geometry |
| Studio | 50,614 | 19,722 | Wind and stem geometry |

Reusable stem and leaf coordinates, segment buffers and a particle pool reduced allocations. The zero-allocation goal remains open. CPU and first-draw results did not justify a separate worker renderer in this pass.

## Visual and accessibility checks

- The [golden tests](../tests/e2e/golden.spec.js) compare 48 frozen V1 frames across eight pages and two viewport sizes. The original images and 0.5% threshold remain in place. For Studio, the comparison excludes the retired button and drawer footprints. Editor tests cover the single Edit button on desktop and mobile.
- The [accessibility tests](../tests/e2e/accessibility.spec.js) cover static reduced-motion scenes, keyboard actions, labels, status announcements, offscreen suspension and offline SVG export. The Night Bloom check samples both versions at 24 fps for three seconds with 90 spores. It looks for broad luminance jumps affecting 10% or more of the sampled canvas. Live spores grow and fade once. Poster spores have two pulses per loop. Butterfly flight uses an absolute cosine at eight radians per second, about 2.55 opening cycles per second.
- Manual checks remain for perceived motion, quality changes, screen-reader announcements, physical device behaviour and flashing in arbitrary user-generated designs. The sampled luminance test is a regression check with limited coverage.
