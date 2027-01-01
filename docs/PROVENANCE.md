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

For each file, count every non-empty trimmed line that also occurs in a set of trimmed lines from `618becb:type-garden.html`. Repetitions count each time. The later audit records 72 common methods and 5,756 duplicate line occurrences across the eight original pages. Common boilerplate contributes to the totals.

The overlap indicates extensive shared implementation. All three files entered the repository together. This history cannot establish which one came first, whether they used a common earlier source, or whether any code came from Akshat Agarwal’s original project. The [original site](https://type-garden.vercel.app/) is a credit reference. No upstream source comparison or permission is established here.

Normalized statement matching (`split(/[\r\n;]+/)`, tokens `> 10` chars) against `618becb:type-garden.html` is high even after Phase 1 formatting changes split compact one-line methods into multi-line modules (`87/245` lines in [shell.js](../src/ui/shell.js), `56/167` in [organisms.js](../src/environment/organisms.js), `51/558` in [engine.js](../src/app/engine.js), `51/347` in [landing.js](../src/app/landing.js), `37/443` in [generator-v1.js](../src/core/generator-v1.js), `36/114` in [math.js](../src/core/math.js), `36/281` in [scene.js](../src/core/scene.js), `30/63` in [layout.js](../src/typography/layout.js), `22/66` in [rose.js](../src/botanicals/rose.js)).

---

## 3. Provenance Map of `src/` Modules

### A. Modules with evidence of shared implementation in the initial HTML files

The following links identify code to review. A match in an early file does not establish copyright ownership of a whole module. These modules preserve identifiers, constants, algorithms, or control flow present in `618becb:type-garden.html` (`33d8d8c` refactor, with later Phases 2–7 extensions layered on top):

- **Core V1 geometry & math:** [generator-v1.js](../src/core/generator-v1.js) (`wordParams`, `grow`, `gen`, `genEnd`, `buildPoster` structure), [math.js](../src/core/math.js) (`spr`, `eo`, `eb`, `bez`, `at`, `jit`, `vine`, `curl`, `weave`, `layerAt`), [rng.js](../src/core/rng.js) (`h`, `mulberry32` matching `rng(seed)`).
- **Scene playback & orchestration:** [engine.js](../src/app/engine.js) (V1 `frame`, `syncLetters`, `paint`, `posterDraw`, pointer/touch wiring), [scene.js](../src/core/scene.js) (`render`, `drawStem`, `drawEl`, `posterDraw` V1 loop), [wind.js](../src/environment/wind.js) (`updateLetterLeans` / V1 `wpt` bounce + cursor lean branch).
- **Edition remake theme & rose art:** [type-garden.js](../src/themes/type-garden.js), [rose.js](../src/botanicals/rose.js) (`rose()` spiral/petals), [stems.js](../src/botanicals/stems.js) (`thorn`, `leaf`, `strokeRange` extracted from `type-garden.html`; `drawPad`/`drawSpine` from `lotus-pond`/`desert-bloom`).
- **Organisms & shared rendering:** [organisms.js](../src/environment/organisms.js) (`spawnFly`, `flyOff`, `drawFlies`, `butterfly`, `faceTurn`), [path.js](../src/render/path.js) (`path()` quadratic midpoint smoothers), [canvas-backend.js](../src/render/canvas-backend.js) (`backend(g)`), [svg-backend.js](../src/render/svg-backend.js) (XML backend port of `backend(g)`).
- **Typography & browser input:** [layout.js](../src/typography/layout.js) (`mw`, `layoutCore` — untouched ratios `0.8`, `0.28`, `2.1`, `0.33`), [mobile-input.js](../src/ui/mobile-input.js) (`SENT = 0x200b`, `inputDiff`, `syncVV`, composition/touch handling), [shell.js](../src/ui/shell.js) & [garden.css](../styles/garden.css) (`[data-tg]` structure, CSS breakpoints, Poster shell), [local-tabs.js](../src/ui/local-tabs.js) (`?tglocal` `BroadcastChannel` cursor & gift roses from `liveLocal`/`livePeer`/`liveRose`), [zip.js](../src/export/zip.js) (`crc32`/`zip`/`dl` store-mode ZIP serializer).

### B. Edition-specific code, Studio and later engineering work

- **Original edition themes & procedural species (Prajwal, `618becb` & `16949a7`):** [wildflowers.js](../src/botanicals/wildflowers.js) & [sunlit-meadow.js](../src/themes/sunlit-meadow.js), [aquatics.js](../src/botanicals/aquatics.js) & [ripples.js](../src/environment/ripples.js) & [lotus-pond.js](../src/themes/lotus-pond.js), [nocturnal.js](../src/botanicals/nocturnal.js) & [night-bloom.js](../src/themes/night-bloom.js), [sakura.js](../src/botanicals/sakura.js) & [sakura-wind.js](../src/themes/sakura-wind.js), [desert.js](../src/botanicals/desert.js) & [desert-bloom.js](../src/themes/desert-bloom.js), [clover.js](../src/botanicals/clover.js), [studio.js](../src/themes/studio.js), [particles.js](../src/environment/particles.js) (spores, falling sakura petals, motes & object pooling), [landing.js](../src/app/landing.js), [index.html](../index.html), [landing.css](../styles/landing.css), [favicon.svg](../favicon.svg).
- **Refactored runtime, Studio, V2 botanical engine, export & offline layers (Phases 1–7):** [clock.js](../src/core/clock.js), [loop.js](../src/core/loop.js), [quality.js](../src/core/quality.js), [registry.js](../src/core/registry.js), [generate.js](../src/core/generate.js), [generator-v2.js](../src/core/generator-v2.js), [composition.js](../src/core/composition.js), [reveal.js](../src/core/reveal.js), [flowers-v2.js](../src/botanicals/flowers-v2.js), [foliage-v2.js](../src/botanicals/foliage-v2.js), [planting.js](../src/environment/planting.js), [seasons.js](../src/environment/seasons.js), V2 `windOffset`/`breeze` in [wind.js](../src/environment/wind.js), [artwork.js](../src/render/artwork.js), [card.js](../src/render/card.js), [ink.js](../src/render/ink.js), [motifs.js](../src/render/motifs.js), [stage.js](../src/render/stage.js), [containers.js](../src/export/containers.js), [output.js](../src/export/output.js), [png.js](../src/export/png.js), [svg.js](../src/export/svg.js), [video.js](../src/export/video.js), [codec.js](../src/share/codec.js), `src/state/*` (`config.js`, `creative.js`, `design.js`, `history.js`, `projects.js`), [reflow.js](../src/typography/reflow.js), [charset.js](../src/typography/charset.js), [creative.js](../src/ui/creative.js), [editor.js](../src/ui/editor.js), [output.js (UI)](../src/ui/output.js), [projects.js](../src/ui/projects.js), [sw.js](../sw.js), `scripts/*`, `tests/*`.

---

## 4. GitHub licence detection

[GitHub’s documentation](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository#detecting-a-license) describes how Licensee compares the licence file with known templates. The extra Scope preamble may result in an “Other” label. The label alone cannot establish authorship or permission.

**Optional packaging change for either variant.** With Prajwal’s approval, retain the text in [LICENSE](../LICENSE) from the line `MIT License` through the end, including the copyright line. Move the scope statement to [NOTICE](../NOTICE) and the [README](../README.md) at the same time. This may improve detection. Review the scope independently of GitHub’s label.

## 5. Proposed variants awaiting approval

These are proposals only. For either variant, preserve the entire existing NOTICE suffix beginning with `Third-party materials retain their own terms.` including all eight font entries. Preserve the README’s credit and font links.

### A. Prajwal independently authored the engine

Keep the current scope. This choice needs no file changes unless the optional packaging change is requested. For that change, replace only the NOTICE prefix before the third-party paragraph with the following text.

```text
Garden

The MIT License applies to Prajwal's original contributions to Sunlit
Meadow, Lotus Pond, Night Bloom, Sakura Wind, Desert Bloom and Studio,
including original shared code for those editions.

Type Garden (type-garden.html) is a remake of Akshat Agarwal's Type Garden
https://type-garden.vercel.app/
The remake, its edition-specific artwork and previews, and all third-party
materials are excluded. No permission to reuse the upstream work is asserted.
```

Replace the first paragraph under README “Credits and license” with the following text.

```markdown
Prajwal created Sunlit Meadow, Lotus Pond, Night Bloom, Sakura Wind, Desert Bloom and Studio. The [MIT license](LICENSE) covers Prajwal’s original contributions to these editions, including original shared code. The Type Garden remake and third-party materials are excluded. See [NOTICE](NOTICE).
```

### B. The engine derives from the remake

Use this narrower scope only if Prajwal confirms derivation. Ask Akshat Agarwal for written permission covering reuse, distribution and any proposed relicensing of the relevant code. Record any permission and its conditions separately. No request has been sent.

Replace the NOTICE prefix with the following text. If retaining a Scope preamble in LICENSE, replace its text with the same two scope paragraphs, omitting the Garden heading. Otherwise use the optional packaging change above.

```text
Garden

The MIT License applies only to Prajwal's original themes and botanical
species for Sunlit Meadow, Lotus Pond, Night Bloom, Sakura Wind and Desert
Bloom, and to Prajwal's original Studio code. This grant excludes shared
engine code, including engine code used by Studio.

Type Garden (type-garden.html) is a remake of Akshat Agarwal's Type Garden
https://type-garden.vercel.app/
The shared engine derives from the remake. The engine, the remake, their
derived portions in other files, remake-specific artwork and previews, and
all third-party materials are excluded from this MIT grant. No permission
to reuse or relicense upstream material is asserted.
```

Replace the first paragraph under README “Credits and license” with the following text.

```markdown
The [MIT license](LICENSE) covers only Prajwal’s original themes and botanical species for Sunlit Meadow, Lotus Pond, Night Bloom, Sakura Wind and Desert Bloom, and Prajwal’s original Studio code. The shared engine derives from the Type Garden remake and is excluded, including where Studio uses it. See [NOTICE](NOTICE).
```

## 6. Questions for Prajwal

1. Was the engine in `618becb:type-garden.html` independently written, based on an earlier shared implementation, or adapted from another source? Are there earlier files or commits that establish this?
2. If code was adapted, which portions were reused and what licence or written permission applies? Does it cover distribution or relicensing?
3. Which scope should apply, A or B? Should the Scope preamble stay in LICENSE or move to NOTICE and the README?
