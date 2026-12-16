# Phase 7 performance

The measurements below used V1 at commit `073aabd`. Run `node scripts/profile-phase7.mjs` from the repository root after installing the development dependencies to measure the current default, now V2. It starts the local test server, launches headless Chrome and prints one JSON line per page and throttle setting. The comparison run used the same script against Phase 6 (`9707126`) with `--before` to supply the original local test font responses. The flag only changes font routing. The site now loads those subsets directly.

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

The gallery loaded 41,312 decoded bytes excluding font binaries, including its CSS. First artwork measures time from navigation to the first canvas fill, text or image draw on a connected canvas. It excludes time until the display presents the frame. All local samples cleared the 55 fps, 30 fps throttled, 150 KB and 1.5 s targets. Measurements vary with system load, GPU, viewport, seed and browser. These are individual local observations. Physical phones, an independently selected mid-range laptop, slow networks, long messages and V2 need separate measurements.

## Preview settings

| Setting | DPR ceiling | Particle budget | Long contour sampling | Decorative effects |
| --- | ---: | ---: | --- | --- |
| Low | 1 | 35% | Every third point | Omit halos and stem relief |
| Balanced | 1.5 | 70% | Every second point | Fewer glow layers and no cactus shadow |
| High | 2 | 100% | All points | Full |
| Ultra | 3 | 150% | All points | Full |

Auto starts at High. Every 30 frames it checks the mean interval, stepping down above 18 ms and up after four consecutive windows below 14 ms. It ignores long interruptions. In the measured run Auto ended on Low for Lotus Pond and High elsewhere. Quality changes affect the preview. The export dialog always renders the full scene. Quick PNG uses the displayed canvas resolution.

The engine defers drawing until the typeface loads, coalesces resize notifications and suspends the animation loop for hidden or offscreen canvases. It caches static backgrounds and, at Low and Balanced, mature V1 flowers and foliage on detached canvases. Wind, growth and moving visitors continue to use live coordinates. The cache has a four-million-pixel limit per scene. Project files, typed text and seeds are unchanged by the governor.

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
