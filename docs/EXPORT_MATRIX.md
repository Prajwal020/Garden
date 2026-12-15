# Export and sharing

Open **Projects → Export & share** in any garden. In Studio, **Edit → Output → Export** opens the same dialog. On a phone, use **Studio → Output → Export**. Poster has its own **Export & share** shortcut.

| Format | When available | What the file contains |
| --- | --- | --- |
| PNG | Canvas PNG encoding | Opaque image with the background layers |
| Transparent PNG | Canvas PNG encoding | Artwork and lettering with all background layers removed |
| JPEG | Canvas JPEG encoding | Opaque image with adjustable quality |
| SVG | The selected Google Font can be fetched and embedded | Vector paths, text and a data-URI font. Some editors substitute fonts. Studio gradient, light and grain are rasterized into a background image. |
| WebM | Native WebCodecs VP8 encoder accepts the dimensions, rate and bitrate | Silent fixed-step video |
| MP4 | Native WebCodecs H.264 Baseline encoder accepts the dimensions, rate and bitrate | Silent fixed-step AVC video |
| PNG frames (.zip) | Canvas PNG encoding | Numbered PNG files, one per frame, in a ZIP archive |
| Project JSON | Available even if browser storage is unavailable | Versioned text, seed, generator version and settings. Open it in the same edition. |

## Size and timing

- Original dimensions use the logical canvas size. Resolution presets set the long edge. Aspect presets use even pixel dimensions. Custom dimensions accept integers from 16 to 4,096 per side, up to 12 megapixels. Both video dimensions must be even.
- Type reflows at the target size. Poster preserves its square composition in the centre of the requested frame. The original Poster generator uses the first 40 UTF-16 units of its text.
- Living Letter, card and wallpaper stills show the completed artwork. The original size follows the selected card or wallpaper dimensions. Card sizes provide 300 pixels per inch at the listed print size. Set that physical size in the print dialog. The files carry pixel dimensions without a custom print-density tag. Guides only appear in the editor.
- A Free type still uses the Studio playhead if set, the current Poster time in Poster, or settled plants in live Type. In Free type the quick PNG button captures the live canvas without the caret. Interactive pointer motion, planted session blooms and live insects are omitted from composed files. Studio's timed visitors and Poster motion are rendered from the clock.
- Animation exports sample from zero at 12, 24, 30 or 60 frames per second for 0.5–30 seconds in half-second steps. A Studio loop repeats at the configured duration. With Loop off the last frame holds. Poster repeats its preset. Quality controls JPEG compression or the target video bitrate.
- The encoder runs offline at explicit frame timestamps. Processing time varies. Missing or reordered video frames cause an error. Cancel stops the job without downloading a partial file. The limits are 2.2 billion total frame pixels and 192 MiB of encoded frame data. Available browser memory can impose a lower limit.

## Sharing

Links use a base64url fragment beginning with `#c=` or `#view&c=`. Browsers with compression streams use deflate. A browser without decompression support can open plain links or import the JSON file. The fragment stays out of HTTP requests. Anyone with the link can read its contents. Presentation hides the controls and blocks editing, and does not provide access control.

Fragments over 8,192 characters fall back to a JSON download. Files and decompressed input are capped at 64 KiB. The Web Share action falls back to copying the link or showing selectable text. Pages opened from disk use file exchange. Static previews show a sample for the edition because the host does not receive the shared config.

## Reproducing the checks

Run `npm run test:e2e -- output.spec` with Chrome and `ffprobe` on PATH. The suite decodes raster images, renders the standalone SVG, and compares it to a 480 × 320 canvas with a 16-level channel threshold and less than 1% differing pixels. It checks the ZIP frame count and probes each available video codec for duration, size and decoded frames. It also covers JSON, link round trips, fallback, cancellation and view-only input. Run `node scripts/capture-social.mjs` to regenerate the eight 1200 × 630 preview PNGs.
