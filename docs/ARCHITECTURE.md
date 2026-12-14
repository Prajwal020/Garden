# Garden architecture

The root HTML files are the public URLs. Each loads an entry in `src/entries/` and CSS from `styles/`. The gallery uses `app/landing.js` to draw its small animated specimens. Each of the seven interactive entries imports one theme and creates one `GardenEngine`.

## From typing to pixels

1. `ui/mobile-input.js` translates keyboard, composition and hidden-input edits into operations on the active letters. `ui/shell.js` and `ui/studio-panel.js` bind controls.
2. `app/engine.js` owns the live session, clock, random streams, font cache, canvas sizes and event listeners. The theme supplies fonts, palettes, growth rules, motion constants and planting choices.
3. `core/scene.js` generates letter geometry and word endings in normalized coordinates. `typography/layout.js` measures glyph advances and fits lines. Live typing consumes the seeded type stream in event order. Ambient motion and regrowth use separate streams. Legacy geometry retains its original draw order within a letter.
4. `renderScene` draws rear stems and blooms, the text, then foreground growth. Species in `botanicals/` receive a backend, position, radius, angle, age, element parameters and palette. Canvas and SVG share the paths in `render/path.js`.
5. The live engine advances layout easing, pointer lean, particles, visitors and temporary blooms. These interactive effects have history. Only the generator and explicit-time Poster path can be replayed independently of live input.

## Poster and exports

`generatePosterScene(config, seed, { measureWidth, theme, opts })` builds a fitted 1080-square scene with timing data. `renderPosterFrame` applies the chosen motion to frame-local copies of letter state. Switching time leaves generated geometry intact.

PNG repaints the live canvas without the caret. SVG uses the vector backend and references the web font. Poster video uses MediaRecorder with real-time pacing. The frame archive uses the same Poster renderer and a local ZIP writer. These paths live in `src/export/`.

## Running and testing

- Serve the repository root over HTTP, for example with `npx serve .`. Deploy the root HTML, `styles/` and `src/` together. Paths are relative to support a project subdirectory.
- Run `node scripts/build.mjs` for direct opening from disk. The script embeds local styles and maps relative static imports to inline module data URLs. Use a browser with import map support. External fonts still require connectivity. Rebuild after editing source.
- Run `npm ci` and `npm run test:e2e` with Chrome or Playwright Chromium available. The golden suite uses local font fixtures and a virtual clock. The architecture suite also builds and opens the standalone pages.
- Use `?tgseed=7` to repeat a typing session with the same input timing. `?tglocal` enables same-origin tab interaction for that edition. No presence server is involved.

See [Adding a species](ADDING_A_SPECIES.md) for the extension contract.
