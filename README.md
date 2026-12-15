# Type Garden

Canvas 2D generative typography experiments where botanical gardens grow out of letters as you type. Visit the [live gallery](https://prajwal020.github.io/Garden/) or serve this directory with `npx serve .`. The root pages use native ES modules and need no build step when served over HTTP.

To open a page directly from disk, run `node scripts/build.mjs` and open any HTML file in `dist/`. Only the build script requires Node. The pages still request Google Fonts and use fallback fonts when offline.

See [Architecture](docs/ARCHITECTURE.md) and [Adding a species](docs/ADDING_A_SPECIES.md).

## Editions

- **`index.html`** — Landing page linking to all 7 garden editions with live botanical specimens.
- **`type-garden.html`** — Faithful Canvas + plain JavaScript rebuild of Akshat Agarwal's Type Garden (Playfair Display Bold + DM Mono), featuring woven thorny stems, leaves, spring-animated roses, butterflies, 10 palettes, `PNG`/`SVG` export, and `1080 × 1080` Poster loop export.
- **`sunlit-meadow.html`** — Sunlit Meadow edition using Fraunces Bold, multi-species wildflowers (poppies, daisies, bell buds), warm archival botanical palettes, and a calmer meadow breeze.
- **`lotus-pond.html`** — Lotus Pond edition using Cormorant Garamond Bold, aquatic blooms (lotus, water lily, flag iris, cattails), notched lily pads, thornless stems, and concentric pond ripples.
- **`night-bloom.html`** — Bioluminescent Night Bloom edition using Syne Bold, glowing asters, moonflowers, lantern pods, and floating glowing spore particles.
- **`sakura-wind.html`** — Sakura Wind edition using Bodoni Moda Bold, woody cherry branches, 5-petal notched sakura blossoms, buds, and drifting falling petals.
- **`desert-bloom.html`** — Desert Bloom edition using Space Grotesk Bold, prickly pear pads, ribbed saguaro arms, agave rosettes, and desert cactus blossoms.
- **`studio.html`** — Garden Studio interactive remix lab with live switching across all 6 typefaces, 8 flower species, vine density/boil/sway sliders, particle modes, and custom color pickers.

## Controls

- **Type** to grow stems and flowers from each letter
- **`Space`** cuts the word's stems and blooms a finishing bouquet
- **`Backspace`** withers the last letter
- **`Enter`** clears the canvas
- **Click** anywhere on the canvas to invite a butterfly; **double-click** to plant a bloom
- Switch to **Poster** in the top-right to edit words, pick a `1080 × 1080` motion preset, and export video or PNG frame loops

## Botanical preview

Under **Projects → Botanical style**, choose **V2 · Preview** to try the new plants with your current text, seed and palette. Choose **V1 · Original** or undo to switch back. New gardens and existing V1 projects keep their original style. Saves and links remember your choice.

[Compare the two versions in all seven editions](docs/previews/phase-6/)

## Studio editor

Use **Edit** beside Studio on desktop or tap **Studio** on a phone. Expand Text, Plants, Environment, Motion, Colour or Output. Type line breaks in the text box. The canvas still uses Enter to clear. Each ↺ restores a setting. Weight thickens the original bold letterforms. Auto-fit limits size to the available space. Use multiple lines to see line height.

Drag the timeline to pause on a frame. Play continues from that position. Restart begins a new pass. Under Output you can edit or copy a seed, hide the controls with Focus mode, or export. Escape closes the editor or leaves Focus mode.

[Desktop](docs/previews/phase-3/editor-1280.png) · [Phone](docs/previews/phase-3/editor-390.png) · [Landscape](docs/previews/phase-3/editor-844.png)

## Creative modes

Open [Studio](studio.html) and choose **Edit → Create** on desktop or **Studio → Create** on a phone.

- **Living Letter** lets you edit an occasion template, message, reveal order and speed. Choose **Preview** to try it. Tap to replay, then use Back or Escape to return to editing. **Export & share** selects a read-only link by default. Recipients who prefer reduced motion see a gentle fade into the complete message.
- **Greeting card** keeps the letter and adds a frame and print size. Choose PNG and leave the resolution at Original for 300 pixels per inch at the listed size.
- **Wallpaper & artwork** fits your words and plants to a device, aspect ratio or custom size. Keep Auto-fit on for wrapping. Use the clock or desktop guide to position the artwork. Guides stay out of presentations and exported images.

In [Sakura Wind](sakura-wind.html), choose **Projects → Season** to switch between blossoms, green foliage, falling leaves and bare branches with snow.

[Browse the creative previews](docs/previews/phase-5/)

## Export and share

Open **Projects → Export & share**, or use **Output → Export** in the Studio editor. Choose a [file format and size](docs/EXPORT_MATRIX.md) or copy a link. **Read-only presentation** opens just the artwork. Links contain your words and settings, so share them only with intended recipients. Long links download a project file instead.

[Desktop export preview](docs/previews/phase-4/export-1280.png) · [Phone export preview](docs/previews/phase-4/export-390.png)

## Projects and history

Open **Projects** beside Type and Poster (the folder icon on narrow screens). Enter a name and choose **Save project** to keep a snapshot. Further edits autosave to a separate draft after a short pause. To resume, open **Recent projects** in the same edition and choose **Open**. You can also rename, duplicate or delete a project there.

Use **Undo** and **Redo** in Projects, or press Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z. Each slider drag counts as one edit. **Reset to defaults** can be undone.

Projects and thumbnails stay in this browser's IndexedDB for the current site. Clearing site data removes them. Use **Export JSON** for a backup or to move a project, then **Import JSON** in the same edition. Project files preserve the seed, text and settings. Temporary blossoms, insects, pointer motion and undo history are session-only.
