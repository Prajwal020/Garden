# Code Provenance & Licence Research

> **Research document only.** [LICENSE](../LICENSE) and [NOTICE](../NOTICE) have not been modified. Apply one of the variants below only after confirming the historical questions at the end.

---

## 1. Git History of the First Commits

Chronology inspected from `git log` (`main` branch):

| Commit | Date / Time (`+0530`) | Summary | Files & Line Counts |
| --- | --- | --- | --- |
| `618becb` | 2026-12-05 10:47:19 | Initial commit: Type Garden editions | `type-garden.html` (`1,829` lines), `sunlit-meadow.html` (`1,986` lines), `lotus-pond.html` (`2,124` lines), `.gitignore`, `README.md` |
| `1d8f6b1` | 2026-12-05 11:10:30 | Add landing page for GitHub Pages | `index.html` (`712` additions), `README.md` |
| `16949a7` | 2026-12-05 11:38:43 | Add Night Bloom, Sakura Wind, Desert Bloom, and Garden Studio | `night-bloom.html` (`1,363`), `sakura-wind.html` (`1,114`), `desert-bloom.html` (`934`), `studio.html` (`1,276`), updated `index.html` & `README.md` |
| `c41dbee` | 2026-12-14 12:06:32 | Phase 0: audit, seeded RNG, injectable clock, and golden baseline | Instrumented the standalone HTML files and recorded [AUDIT.md](AUDIT.md) |
| `33d8d8c` | 2026-12-14 19:14:44 | Phase 1: share the Garden engine and preserve legacy edition rendering | Extracted the shared ES module engine under `src/` (`68` files changed, `6,841` insertions, `11,037` deletions) |

---

## 2. Shared-Line Statistics at Initial Commit (`618becb`)

`type-garden.html`, `sunlit-meadow.html`, and `lotus-pond.html` were committed together in `618becb`. Line-level comparisons against `618becb:type-garden.html` show:

| File at `618becb` | Total lines | Non-empty trimmed lines | Lines matching `type-garden.html` | Share of non-empty lines | `git diff --numstat` vs. `type-garden.html` |
| --- | ---: | ---: | ---: | ---: | --- |
| `type-garden.html` | 1,829 | 1,759 | 1,759 | 100.0% | baseline |
| `sunlit-meadow.html` | 1,986 | 1,908 | 1,640 | 86.0% | `+311` / `-154` (`1,675` unchanged) |
| `lotus-pond.html` | 2,124 | 2,030 | 1,646 | 81.1% | `+478` / `-183` (`1,646` unchanged) |

Notice how `618becb:type-garden.html` defines **78 class/method blocks** (`constructor`, `setState`, `upd`, `buildDOM`, `updateUI`, `mount`, `spawnFly`, `flyOff`, `drawFlies`, `butterfly`, `faceTurn`, `h`, `spr`, `eo`, `eb`, `rng`, `bez`, `at`, `jit`, `path`, `backend`, `vine`, `curl`, `weave`, `layerAt`, `resize`, `mw`, `layoutCore`, `layout`, `liveInit`–`liveRose`, `syncVV`, `refocus`, `liveText`, `wither`, `inputDiff`, `key`, `mark`, `add`, `wordParams`, `grow`, `gen`, `genEnd`, `strokeRange`, `thorn`, `leaf`, `rose`, `frame`, `pal`, `mainState`, `paint`, `render`, `wpt`, `drawStem`, `drawEl`, `preset`, `buildPoster`, `posterFly`, `drawBg`, `bars`, `posterDraw`, `dl`, `savePNG`, `saveSVG`, `fname`, `zip`). Both `sunlit-meadow.html` and `lotus-pond.html` reuse that identical engine harness verbatim (replacing palette tables, `rose()`/`leaf()` accents, and growth species hooks), and the later editions in `16949a7` repeated **`72` common methods** (`5,756` duplicated line hits across the 8 HTML files documented in [AUDIT.md](AUDIT.md)).

Normalized statement matching (`split(/[\r\n;]+/)`, tokens `> 10` chars) against `618becb:type-garden.html` is high even after Phase 1 formatting changes split compact one-line methods into multi-line modules (`87/245` lines in [shell.js](../src/ui/shell.js), `56/167` in [organisms.js](../src/environment/organisms.js), `51/558` in [engine.js](../src/app/engine.js), `51/347` in [landing.js](../src/app/landing.js), `37/443` in [generator-v1.js](../src/core/generator-v1.js), `36/114` in [math.js](../src/core/math.js), `36/281` in [scene.js](../src/core/scene.js), `30/63` in [layout.js](../src/typography/layout.js), `22/66` in [rose.js](../src/botanicals/rose.js)).

---

## 3. Provenance Map of `src/` Modules

### A. Modules directly extracted or adapted from the `618becb` remake engine

These modules preserve identifiers, constants, algorithms, or control flow present in `618becb:type-garden.html` (`33d8d8c` refactor, with later Phases 2–7 extensions layered on top):

- **Core V1 geometry & math:** [generator-v1.js](../src/core/generator-v1.js) (`wordParams`, `grow`, `gen`, `genEnd`, `buildPoster` structure), [math.js](../src/core/math.js) (`spr`, `eo`, `eb`, `bez`, `at`, `jit`, `vine`, `curl`, `weave`, `layerAt`), [rng.js](../src/core/rng.js) (`h`, `mulberry32` matching `rng(seed)`).
- **Scene playback & orchestration:** [engine.js](../src/app/engine.js) (V1 `frame`, `syncLetters`, `paint`, `posterDraw`, pointer/touch wiring), [scene.js](../src/core/scene.js) (`render`, `drawStem`, `drawEl`, `posterDraw` V1 loop), [wind.js](../src/environment/wind.js) (`updateLetterLeans` / V1 `wpt` bounce + cursor lean branch).
- **Edition remake theme & rose art:** [type-garden.js](../src/themes/type-garden.js), [rose.js](../src/botanicals/rose.js) (`rose()` spiral/petals), [stems.js](../src/botanicals/stems.js) (`thorn`, `leaf`, `strokeRange` extracted from `type-garden.html`; `drawPad`/`drawSpine` from `lotus-pond`/`desert-bloom`).
- **Organisms & shared rendering:** [organisms.js](../src/environment/organisms.js) (`spawnFly`, `flyOff`, `drawFlies`, `butterfly`, `faceTurn`), [path.js](../src/render/path.js) (`path()` quadratic midpoint smoothers), [canvas-backend.js](../src/render/canvas-backend.js) (`backend(g)`), [svg-backend.js](../src/render/svg-backend.js) (XML backend port of `backend(g)`).
- **Typography & browser input:** [layout.js](../src/typography/layout.js) (`mw`, `layoutCore` — untouched ratios `0.8`, `0.28`, `2.1`, `0.33`), [mobile-input.js](../src/ui/mobile-input.js) (`SENT = 0x200b`, `inputDiff`, `syncVV`, composition/touch handling), [shell.js](../src/ui/shell.js) & [garden.css](../styles/garden.css) (`[data-tg]` structure, CSS breakpoints, Poster shell), [local-tabs.js](../src/ui/local-tabs.js) (`?tglocal` `BroadcastChannel` cursor & gift roses from `liveLocal`/`livePeer`/`liveRose`), [zip.js](../src/export/zip.js) (`crc32`/`zip`/`dl` store-mode ZIP serializer).

### B. Original editions, Studio, and Phase 1–7 engineering modules

- **Original edition themes & procedural species (Prajwal, `618becb` & `16949a7`):** [wildflowers.js](../src/botanicals/wildflowers.js) & [sunlit-meadow.js](../src/themes/sunlit-meadow.js), [aquatics.js](../src/botanicals/aquatics.js) & [ripples.js](../src/environment/ripples.js) & [lotus-pond.js](../src/themes/lotus-pond.js), [nocturnal.js](../src/botanicals/nocturnal.js) & [night-bloom.js](../src/themes/night-bloom.js), [sakura.js](../src/botanicals/sakura.js) & [sakura-wind.js](../src/themes/sakura-wind.js), [desert.js](../src/botanicals/desert.js) & [desert-bloom.js](../src/themes/desert-bloom.js), [clover.js](../src/botanicals/clover.js), [studio.js](../src/themes/studio.js), [particles.js](../src/environment/particles.js) (spores, falling sakura petals, motes & object pooling), [landing.js](../src/app/landing.js), [index.html](../index.html), [landing.css](../styles/landing.css), [favicon.svg](../favicon.svg).
- **Refactored runtime, Studio, V2 botanical engine, export & offline layers (Phases 1–7):** [clock.js](../src/core/clock.js), [loop.js](../src/core/loop.js), [quality.js](../src/core/quality.js), [registry.js](../src/core/registry.js), [generate.js](../src/core/generate.js), [generator-v2.js](../src/core/generator-v2.js), [composition.js](../src/core/composition.js), [reveal.js](../src/core/reveal.js), [flowers-v2.js](../src/botanicals/flowers-v2.js), [foliage-v2.js](../src/botanicals/foliage-v2.js), [planting.js](../src/environment/planting.js), [seasons.js](../src/environment/seasons.js), V2 `windOffset`/`breeze` in [wind.js](../src/environment/wind.js), [artwork.js](../src/render/artwork.js), [card.js](../src/render/card.js), [ink.js](../src/render/ink.js), [motifs.js](../src/render/motifs.js), [stage.js](../src/render/stage.js), [containers.js](../src/export/containers.js), [output.js](../src/export/output.js), [png.js](../src/export/png.js), [svg.js](../src/export/svg.js), [video.js](../src/export/video.js), [codec.js](../src/share/codec.js), `src/state/*` (`config.js`, `creative.js`, `design.js`, `history.js`, `projects.js`), [reflow.js](../src/typography/reflow.js), [charset.js](../src/typography/charset.js), [creative.js](../src/ui/creative.js), [editor.js](../src/ui/editor.js), [output.js (UI)](../src/ui/output.js), [projects.js](../src/ui/projects.js), [sw.js](../sw.js), `scripts/*`, `tests/*`.

---

## 4. Questions You Must Answer Before Editing `LICENSE` / `NOTICE`

1. **Origin of `618becb:type-garden.html`:** Was the JS engine inside `type-garden.html` written from scratch for the rebuild, or translated/adapted line-by-line from Akshat Agarwal's original Claude Design source (which shares the same method names `spr`, `eo`, `eb`, `h`, `rng`, `vine`, `curl`, `weave`, `layoutCore`, `wordParams`, `grow`, `gen`, `genEnd`, `liveInit`, `syncVV`, `inputDiff`, `rose`, `butterfly`, `posterDraw`, etc.)?
2. **Upstream licence & permission:** Did Akshat Agarwal's original Type Garden publish an explicit open-source licence or grant written permission for a permissively licensed shared core, or was no upstream OSS licence stated?
3. **Desired scope for original contributions:** If the shared `src/` core derives from the remake's Type Garden engine, do you want the MIT grant in `LICENSE` to apply strictly to your original themes, botanical species, V2/Studio/export/state modules, or keep the current repository layout without relicensing upstream logic?

---

## 5. GitHub Licence Detection Note (`"Other"`)

GitHub's licence detector (`Licensee`) compares `LICENSE` verbatim against standard OSI templates. Placing the 6-line `"Scope"` preamble at the top of [LICENSE](../LICENSE) makes automated tools classify the repository licence as **`Other`** rather than **`MIT`**.

To get clean **`MIT`** detection on GitHub under either variant below, put standard verbatim MIT text alone in `LICENSE` and keep the scope exclusion / provenance notes in `NOTICE` and [README.md](../README.md).

---

## 6. Ready-to-Apply Variants (Wait for Decision)

### Variant A — If you confirm the shared engine is original

Keep the current licence scope, and optionally replace `LICENSE` with verbatim standard MIT text while keeping the scope summary in `NOTICE` and `README.md`.

**Proposed `LICENSE` (Variant A — standard MIT detected cleanly by GitHub):**

```text
MIT License

Copyright (c) 2026 Prajwal

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

*(Or keep current `LICENSE` unchanged if "Other" on GitHub is acceptable.)*

**Proposed `NOTICE` clarification (Variant A):**

```text
Garden

Prajwal created Sunlit Meadow, Lotus Pond, Night Bloom, Sakura Wind,
Desert Bloom, Studio, and the shared V2/studio platform modules under
the MIT License in LICENSE.

Type Garden (type-garden.html, src/themes/type-garden.js, and
src/botanicals/rose.js) is a remake/tribute inspired by Akshat Agarwal's
Type Garden (https://type-garden.vercel.app/). That edition-specific
remake artwork and preview media remain excluded from the MIT grant; no
permission to reuse the upstream work is asserted.

Third-party materials retain their own terms. Keep the existing font
OFL entries below unchanged so check-notices.mjs remains valid:
01  Bodoni Moda           fonts/bodonimoda-OFL.txt
...
08  Syne                  fonts/syne-OFL.txt
```

---

### Variant B — If the shared V1 engine derives from the Type Garden remake

Narrow your MIT grant explicitly to Prajwal's original editions' themes, species, Studio/creative/export/state modules, and V2 renderer; mark the extracted V1 engine/layout/input/butterfly/ZIP code as **derived from Akshat Agarwal's Type Garden remake (excluded from MIT)**; and contact Akshat Agarwal for explicit permission if you wish to distribute the derived shared core under MIT.

Use standard MIT text (above) in `LICENSE` so tooling recognizes MIT for the eligible files, and update `NOTICE` / `README.md` as below:

**Proposed `NOTICE` (Variant B):**

```text
Garden — Attribution, Scope & Derived Code Notice

The MIT License in LICENSE applies ONLY to Prajwal's original
contributions:
- Edition themes and original species: Sunlit Meadow, Lotus Pond,
  Night Bloom, Sakura Wind, Desert Bloom, Clover, and Studio
  (src/themes/{sunlit-meadow,lotus-pond,night-bloom,sakura-wind,desert-bloom,studio}.js,
  src/botanicals/{wildflowers,aquatics,nocturnal,sakura,desert,clover}.js,
  src/environment/ripples.js)
- Landing gallery (index.html, styles/landing.css, src/app/landing.js,
  favicon.svg)
- Original Phase 1–7 engineering modules authored by Prajwal: V2
  botanical engine (src/core/generator-v2.js, src/botanicals/{flowers-v2,foliage-v2}.js,
  src/render/{artwork,card,ink,motifs,stage}.js, windOffset in src/environment/wind.js),
  Studio/creative/state/export/offline layers (src/core/{clock,loop,quality,registry,generate,composition,reveal}.js,
  src/state/*, src/share/codec.js, src/typography/{reflow,charset}.js,
  src/export/{containers,output,png,svg,video}.js, src/ui/{creative,editor,output,projects}.js,
  src/environment/{particles,planting,seasons}.js, sw.js, scripts/*, tests/*).

Derived / Excluded Core & Type Garden Remake:
The Type Garden remake (type-garden.html, src/themes/type-garden.js,
src/botanicals/rose.js) and the refactored V1 runtime code traced to
the remake's HTML engine (sections of src/app/engine.js,
src/core/{generator-v1,math,rng,scene}.js, src/botanicals/stems.js,
src/environment/organisms.js, src/typography/layout.js,
src/render/{canvas-backend,svg-backend,path}.js, src/export/zip.js,
src/ui/{local-tabs,mobile-input,shell}.js, styles/garden.css) are
derived from Akshat Agarwal's Type Garden (https://type-garden.vercel.app/).
They are excluded from Prajwal's MIT grant; no permission to reuse or
relicense upstream Type Garden code is asserted unless obtained from the
original author.

Third-party materials retain their own terms. Keep the existing font
OFL entries below unchanged so check-notices.mjs remains valid:
01  Bodoni Moda           fonts/bodonimoda-OFL.txt
...
08  Syne                  fonts/syne-OFL.txt
```

**Proposed `README.md` Licence note addition (Variant B):**

```markdown
## Credits and license

Prajwal holds copyright only over original editions (`Sunlit Meadow`, `Lotus Pond`, `Night Bloom`, `Sakura Wind`, `Desert Bloom`), the gallery, and original Studio/V2/export/state modules (`LICENSE` — MIT).

`Type Garden remake` (`type-garden.html`) and shared V1 engine modules refactored from it derive from [Akshat Agarwal’s Type Garden](https://type-garden.vercel.app/) and are excluded from the MIT grant (see `NOTICE`). Downstream users must obtain permission from Akshat Agarwal to reuse or distribute derived upstream code unless an upstream licence is confirmed.
```
