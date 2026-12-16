# Garden

Grow a botanical illustration from your words, then turn it into a print, a looping poster or a living letter.

[Open the live gallery](https://prajwal020.github.io/Garden/) · [Open Studio](https://prajwal020.github.io/Garden/studio.html)

![The word Garden grows blue vines and red flowers, then sheds them in a six-second Studio loop](docs/media/hero.gif)

## Editions

| [Garden Studio](https://prajwal020.github.io/Garden/studio.html) | [Sunlit Meadow](https://prajwal020.github.io/Garden/sunlit-meadow.html) |
| --- | --- |
| ![Mixed flowers growing around the words mix and grow](docs/media/studio.png) | ![Poppies and daisies woven around in bloom](docs/media/sunlit-meadow.png) |
| Combine six typefaces, species, motion and colours. | Grow warm wildflowers around Fraunces lettering. |
| **[Lotus Pond](https://prajwal020.github.io/Garden/lotus-pond.html)** | **[Night Bloom](https://prajwal020.github.io/Garden/night-bloom.html)** |
| ![Still water with pink water lilies and ripples](docs/media/lotus-pond.png) | ![Night glow surrounded by luminous flowers on a dark background](docs/media/night-bloom.png) |
| Float lotus flowers and lily pads on rippling water. | Watch moonflowers and spores light up Syne letters. |
| **[Sakura Wind](https://prajwal020.github.io/Garden/sakura-wind.html)** | **[Desert Bloom](https://prajwal020.github.io/Garden/desert-bloom.html)** |
| ![Sakura wind wrapped in pink cherry blossoms](docs/media/sakura-wind.png) | ![Arid bloom with prickly pears on a sand-coloured ground](docs/media/desert-bloom.png) |
| Choose spring blossom, summer foliage, autumn leaves or winter snow. | Grow cactus pads and flowers around Space Grotesk lettering. |

### [Type Garden remake](https://prajwal020.github.io/Garden/type-garden.html)

A remake of [Akshat Agarwal’s Type Garden](https://type-garden.vercel.app/) with thorny stems and spiral roses.

![Type Garden remake with red roses and blue stems around in bloom](docs/media/type-garden.png)

## Controls

- Press **1–7** in the gallery to open the corresponding garden. **Back** returns to the gallery.
- **Type** to grow stems and flowers from each letter
- **`Space`** cuts the word's stems and blooms a finishing bouquet
- **`Backspace`** withers the last letter
- **`Enter`** clears the canvas
- **Click** the canvas to invite a butterfly or **double-click** to plant a bloom. Keyboard users can Tab to **Invite a butterfly** or **Plant a flower** and press Enter or Space.
- Use **Tab** and **Shift+Tab** to move between controls. Use arrow keys on sliders and lists. **Ctrl/Cmd+S** downloads PNG and **Ctrl/Cmd+Shift+S** downloads SVG in Type mode.
- Switch to **Poster** in the top-right to edit words, pick a `1080 × 1080` motion preset, and export video or PNG frame loops

## Preview quality and motion

In **Projects → Preview quality**, Auto starts at High and adjusts to frame timing. Pick Low, Balanced, High or Ultra to set the preview manually for this visit. The setting stays out of project files and share links. The quick PNG captures the current canvas. Use **Export & share** for a fresh render at your chosen resolution.

With reduced motion enabled in the operating system, the gallery, typing canvas and poster display still compositions. Living letters fade into the full message. You can scrub Studio manually and export an animation. [See performance measurements and quality settings](docs/PERFORMANCE.md).

## Botanical style

New gardens open in **V2**. To use the original plants, choose **Projects → Botanical style → V1 · Original**. You can switch styles with the same text, seed and palette, or undo the change. Saved projects and shared links keep their version, including V1.

[Compare the two versions in all seven editions](docs/previews/phase-6/)

## Studio editor

Choose **Edit** in the top-left corner on desktop or mobile. Expand Text, Plants, Environment, Motion, Colour or Output. Type line breaks in the text box. The canvas still uses Enter to clear. Each ↺ restores a setting. Weight thickens the original bold letterforms. Auto-fit limits size to the available space. Use multiple lines to see line height.

Drag the timeline to pause on a frame. Play continues from that position. Restart begins a new pass. Under Output you can edit or copy a seed, hide the controls with Focus mode, or export. Escape closes the editor or leaves Focus mode.

[Desktop](docs/previews/phase-3/editor-1280.png) · [Phone](docs/previews/phase-3/editor-390.png) · [Landscape](docs/previews/phase-3/editor-844.png)

## Creative modes

Open [Studio](https://prajwal020.github.io/Garden/studio.html) and choose **Edit → Create**.

- **Living Letter** lets you edit an occasion template, message, reveal order and speed. Choose **Preview** to try it. Tap to replay, then use Back or Escape to return to editing. **Export & share** selects a read-only link by default. Recipients who prefer reduced motion see a gentle fade into the complete message.
- **Greeting card** keeps the letter and adds a frame and print size. Choose PNG and leave the resolution at Original for 300 pixels per inch at the listed size.
- **Wallpaper & artwork** fits your words and plants to a device, aspect ratio or custom size. Keep Auto-fit on for wrapping. Use the clock or desktop guide to position the artwork. Guides stay out of presentations and exported images.

In [Sakura Wind](https://prajwal020.github.io/Garden/sakura-wind.html), choose **Projects → Season** to switch between blossoms, green foliage, falling leaves and bare branches with snow.

[Browse the creative previews](docs/previews/phase-5/)

## Export and share

Open **Projects → Export & share**, or use **Output → Export** in the Studio editor. Choose a [file format and size](docs/EXPORT_MATRIX.md) or copy a link. **Read-only presentation** opens just the artwork. Links contain your words and settings, so share them only with intended recipients. Long links download a project file instead.

[Desktop export preview](docs/previews/phase-4/export-1280.png) · [Phone export preview](docs/previews/phase-4/export-390.png)

## Projects and history

Open **Projects** beside Type and Poster (the folder icon on narrow screens). Enter a name and choose **Save project** to keep a snapshot. Further edits autosave to a separate draft after a short pause. To resume, open **Recent projects** in the same edition and choose **Open**. You can also rename, duplicate or delete a project there.

Use **Undo** and **Redo** in Projects, or press Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z. Each slider drag counts as one edit. **Reset to defaults** can be undone.

Projects and thumbnails stay in this browser's IndexedDB for the current site. Clearing site data removes them. Use **Export JSON** for a backup or to move a project, then **Import JSON** in the same edition. Project files preserve the seed, text and settings. Temporary blossoms, insects, pointer motion and undo history are session-only.

## Offline use and privacy

All project data stays in your browser until you download or share it. Garden has no analytics or tracking. Fonts are bundled locally. A share link contains the message and settings in its URL fragment. Anyone with that link can read them.

- On HTTPS or localhost, choose **Projects → Save gardens offline** and wait for the confirmation. Revisit any edition in the same browser. Run the action again online to refresh the snapshot. Clearing site data removes the offline copy and local projects.
- To run the source, serve the repository with `npx serve .`. The eight root HTML pages use native ES modules.
- For a standalone file, run `node scripts/build.mjs`, then open an HTML file in `dist/` from disk. Keep the files together to use gallery navigation. Use JSON to share from disk.

## Architecture and browser support

Edition entry points select a theme. The shared engine passes validated settings and a seed to the generator. The renderer draws the resulting scene at an explicit time using Canvas 2D or SVG. IndexedDB holds local projects and drafts. The site has no runtime dependencies or application server.

[Architecture](docs/ARCHITECTURE.md) · [How to add a species](docs/ADDING_A_SPECIES.md) · [Export matrix](docs/EXPORT_MATRIX.md)

| Browser engine | Editing, local projects and still exports | Animation |
| --- | --- | --- |
| Chrome / Chromium | Tested with Playwright, including the visual baseline | PNG frames and supported WebCodecs encoders |
| Firefox | Functional tests in Playwright Firefox | PNG frames and detected native encoders |
| WebKit | Functional tests in Playwright WebKit. Physical iOS Safari remains a manual check. | PNG frames and detected native encoders |

The export dialog checks WebM and MP4 support for the selected dimensions and frame rate.

### Typography and script support

The bundled display and interface WOFF2 font subsets (`styles/fonts.css`) cover **Latin characters only** (`U+0000–00FF` plus select Latin punctuation). You can type or paste any script without being blocked: when the active typeface cannot draw a character, Garden displays a gentle non-blocking notice and falls back to the browser's system fonts.

Because Garden positions glyphs and draws stems letter-by-letter, non-Latin scripts without complex conjunct shaping (such as Cyrillic) remain straightforward, while complex scripts that rely on orthographic shaping and conjunct ligatures (such as Kannada and Devanagari) are still accepted without crashing, though conjuncts and vowel signs may split around dotted fallback marks rather than forming full typographic ligatures. Full non-Latin shaping is not supported.

## Development

Run `npm ci`, install Playwright browsers with `npx playwright install`, and put FFmpeg and ffprobe on your path. Run `npm run test:unit`, `npm run test:e2e` and `npm run test:compat`. Regenerate the fixed-seed screenshots and hero with `node scripts/capture-readme-media.mjs`. After changing the asset list, run `node scripts/offline.mjs --write`.

## Credits and license

Prajwal created Sunlit Meadow, Lotus Pond, Night Bloom, Sakura Wind, Desert Bloom and Studio. The [MIT license](LICENSE) covers Prajwal’s original contributions to those editions.

The [Type Garden remake](https://prajwal020.github.io/Garden/type-garden.html) credits [Akshat Agarwal’s original](https://type-garden.vercel.app/). The remake and third-party material are excluded from the MIT grant. The local [Google Fonts](https://github.com/google/fonts) subsets carry their own SIL Open Font License notices. See [NOTICE](NOTICE) for the list.
