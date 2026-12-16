# Garden architecture

The root HTML files are the public URLs. Each loads an entry in `src/entries/` and CSS from `styles/`. The gallery uses `app/landing.js` to draw its small animated specimens. Each of the seven interactive entries imports one theme and creates one `GardenEngine`.

## From typing to pixels

1. `ui/mobile-input.js` translates keyboard, composition and hidden-input edits into operations on the active letters. `ui/shell.js` binds the shared controls and `ui/editor.js` manages the Studio editor on desktop and mobile.
2. `app/engine.js` owns the live session, clock, random streams, font cache, canvas sizes and event listeners. The theme supplies fonts, palettes, growth rules, motion constants and planting choices.
3. `core/generate.js` dispatches by generator version. The v1 generator in `core/generator-v1.js` derives plants and word endings from the text and seed. The Type stream advances in text order. Ambient motion and regrowth use separate streams. The v1 Type path can reuse unchanged plant geometry on single-character edits. `typography/layout.js` measures glyph advances and fits lines.
4. In v1, `renderScene` draws rear stems and blooms, the text, then foreground growth. Species in `botanicals/` receive a backend, position, radius, angle, age, element parameters and palette. Canvas and SVG share the paths in `render/path.js`.
5. The live engine advances layout easing, pointer lean, particles, visitors and temporary blooms. These interactive effects have history. Only the generator and explicit-time Poster path can be replayed independently of live input.

## Config and reproducibility

`state/config.js` validates and freezes each config. The engine reads its current config from `state/history.js`, which keeps up to 100 previous snapshots in memory. Consecutive inputs during a slider drag share a gesture token. The Studio editor panel, export status and browser objects stay outside the config.

Schema versions 2 through 4 use `liveText` for Type and `text` for Poster. The schema 1 compatibility format has the same fields except that it uses `text` for both modes and can omit `genVersion`. No project files shipped before Phase 2. Both IndexedDB reads and file imports use the migration and validation path. The importer rejects unknown versions, other editions and unexpected fields. Project files are limited to 64 KiB, and each text field to 2,048 UTF-16 units. Poster retains its existing 40-unit render limit.

The generation key includes edition, generator version, seed, mode, active text, font, species, density and the active Poster preset. Palette, sway, boil and particle controls affect drawing without rebuilding geometry. Viewport changes in Type and new font metrics invalidate the fitted scene. The scene hash rounds numeric values to four decimal places and excludes the seed itself. Compare hashes with the same font metrics and dimensions. Use visual comparison across engines.

The v1 geometry fixtures in `tests/unit/state.test.js` use fixed glyph widths. Future artistic changes require a new generator version and a new dispatch branch. Preserve the v1 path, including the theme constants, layout, species and drawing functions it depends on.

## Botanical preview

New projects default to `genVersion: 2`. Schema 4 preserves the explicit version in saved projects and shared links. Earlier schemas can only describe v1. In v2, `core/generator-v2.js` starts from fresh v1 layout and branch geometry. It accepts candidate positions against a page-wide grid of variable-radius exclusion disks in em units. Flower heads have first choice, followed by leaves at nodes along the parent stem. Cactus joints stay connected. A wider canvas or a different line break can change which neighbours compete for space. V2 therefore skips cached v1 letter prefixes.

The v2 drawing functions in `botanicals/` use the same vector drawing commands as v1. Seeded variation controls curvature, angle and shading. The shared wind field in `environment/wind.js` moves nearby points together. Poster motion samples a closed path through the field.

`render/ink.js` draws a protective contour after the plants and visitors, then paints the lettering over it. It uses the palette ground when the ink-to-ground contrast is at least 4.5:1. Otherwise it chooses whichever of black and white gives higher relative luminance contrast. The threshold applies to the opaque colours. Raster antialiasing at the glyph boundary produces intermediate shades.

## Studio composition and playback

Schema 3 adds Studio settings defined in `state/design.js`. Earlier projects receive neutral settings. `core/composition.js` applies explicit layout and plant settings to fresh v1 output. The neutral path uses the original generator unchanged. Colour, playback and lighting stay out of the geometry key. `render/artwork.js` draws a timeline frame from its timestamp, including the seeded ambient field. Live pointer interaction uses the existing input and particle systems.

## Creative modes

Schema 4 adds `creative` in Studio and `season` in editions whose theme defines seasons. Migration keeps existing layouts in Free type and preserves Sakura Wind's spring scene. Occasion presets supply ordinary editable fields. The full text remains in the project. `typography/reflow.js` derives breaks at the requested dimensions during composition, and `core/reveal.js` assigns start times to the resulting glyph positions.

Cards and wallpapers use a fixed logical page. `render/stage.js` fits it into the preview and draws optional guides outside the shared renderer. Frames and seasonal weather use the same drawing backend for screen and export. `environment/seasons.js` derives foliage from fresh v1 branches and uses isolated random streams for colour and weather.

## Project storage

`ui/projects.js` serializes actions and debounces edits for 900 ms. `state/projects.js` stores the name, edition, config, timestamp, draft flag and a small PNG preview together in IndexedDB. Named saves promote the working draft to a snapshot. Editing a snapshot creates another draft. Opening the page starts with the edition defaults so a saved draft only replaces the canvas when explicitly opened. Storage failures leave the in-memory config and file controls available. No project data is written to localStorage.

## Poster and exports

`generatePosterScene(config, seed, { measureWidth, theme, opts })` builds a fitted 1080-square scene with timing data. `renderPosterFrame` applies the chosen motion to frame-local copies of letter state. Switching time leaves generated geometry intact.

The quick PNG action repaints the live canvas without the caret. The export dialog freezes the validated config, regenerates geometry for the output size and paints absolute-time frames to a separate canvas or SVG backend. SVG embeds the web font. The frame archive, WebM and MP4 share the same frame clock. WebCodecs supplies compressed video samples to the local container writers in `src/export/`. See the [export matrix](EXPORT_MATRIX.md) for support, limits and verification.

`share/codec.js` validates a fragment before restoring a project. Encoded data is never part of a query or path. Presentation mode also disables the root and keyboard editing. Static Open Graph images are generated from fixed samples with `node scripts/capture-social.mjs`.

## Running and testing

- Serve the repository root over HTTP, for example with `npx serve .`. Deploy the root HTML, `styles/` and `src/` together. Paths are relative to support a project subdirectory.
- Run `node scripts/offline.mjs --write` when adding, renaming or removing a module, stylesheet, font or page. The opt-in Projects action saves the files in `offline.json` as a single cache batch. The scoped service worker tries the network first and reads that snapshot on connection failure. It never caches navigation history or data from links.
- Run `node scripts/build.mjs` for direct opening from disk. The script embeds local styles and maps relative static imports to inline module data URLs. Use a browser with import map support. Each file includes its fonts, license notices and icon. Rebuild after editing source.
- Run `npm ci` and `npm run test:e2e` with Chrome or Playwright Chromium available. Install `ffprobe` on PATH for native video verification. The golden suite uses local font fixtures and a virtual clock. The architecture suite also builds and opens the standalone pages.
- Run `npx playwright install firefox webkit` once, then `npm run test:compat` for Firefox and WebKit. Both run the functional tests and compare seeded replays within each engine. The original pixel baselines apply to Chrome only.
- Run `npm run test:unit` to check RNG streams, geometry hashes, migrations, import fuzzing and history.
- Use `?tgseed=7` to repeat the same generated artwork. The timing of the live reveal still follows typing. `?tglocal` enables same-origin tab interaction for that edition. No presence server is involved.

See [Adding a species](ADDING_A_SPECIES.md) for the extension contract.
