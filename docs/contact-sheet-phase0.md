# Phase 0 Side-by-Side Contact Sheet (Live vs. Seeded Goldens)

This contact sheet compares the unseeded live deployment (`https://prajwal020.github.io/Garden/`) captured before Phase 0 edits against the deterministic Phase 0 build using seeded PRNG streams and the injectable clock (`window.__tgClock`).

## Contact Sheet Images

- **Desktop (`1280×720`, all 8 editions × `0.5s`, `3.0s`, `8.0s`):** [contact-sheet-1280x720.png](file:///c:/Users/pujar/OneDrive/Pictures/Desktop/Project/Garden/docs/contact-sheet-1280x720.png)
- **Mobile (`390×844`, all 8 editions × `0.5s`, `3.0s`, `8.0s`):** [contact-sheet-390x844.png](file:///c:/Users/pujar/OneDrive/Pictures/Desktop/Project/Garden/docs/contact-sheet-390x844.png)

## Golden Matrix & Parameters

| Edition | File | Text | Seed (`?tgseed`) | Viewports | Timestamps | Tolerance (`golden.spec.js`) |
|---|---|---|---|---|---|---|
| Landing | `index.html` | *(specimen grid)* | `1` | `1280×720`, `390×844` | `0.5s`, `3.0s`, `8.0s` | `<= 0.5%` differing pixels (`channelThreshold = 8`) |
| Type Garden | `type-garden.html` | `in bloom` | `7` | `1280×720`, `390×844` | `0.5s`, `3.0s`, `8.0s` | `<= 0.5%` |
| Sunlit Meadow | `sunlit-meadow.html` | `in bloom` | `7` | `1280×720`, `390×844` | `0.5s`, `3.0s`, `8.0s` | `<= 0.5%` |
| Lotus Pond | `lotus-pond.html` | `still water` | `11` | `1280×720`, `390×844` | `0.5s`, `3.0s`, `8.0s` | `<= 0.5%` |
| Night Bloom | `night-bloom.html` | `night glow` | `9` | `1280×720`, `390×844` | `0.5s`, `3.0s`, `8.0s` | `<= 0.5%` |
| Sakura Wind | `sakura-wind.html` | `sakura wind` | `14` | `1280×720`, `390×844` | `0.5s`, `3.0s`, `8.0s` | `<= 0.5%` |
| Desert Bloom | `desert-bloom.html` | `arid bloom` | `19` | `1280×720`, `390×844` | `0.5s`, `3.0s`, `8.0s` | `<= 0.5%` |
| Garden Studio | `studio.html` | `mix & grow` | `23` | `1280×720`, `390×844` | `0.5s`, `3.0s`, `8.0s` | `<= 0.5%` |

Note on `studio.html`: initial demo text (`'studio'`) is cleared with `Enter` before typing `'mix & grow'`, matching the live capture script; on `390×844` the Studio drawer is collapsed via `[data-tg="studio-toggle"]` so the canvas remains unobstructed.

## Human Review Items (Awaiting Approval Before Phase 1)

- Confirm each seeded Phase 0 edition preserves the artistic character, botanical density, stem weaving, petal/species mix, and legibility of the live site across desktop (`1280×720`) and mobile (`390×844`).
- Confirm timing progression (`0.5s` initial sprout -> `3.0s` full bloom -> `8.0s` settled ambient state with spores/petals/boil) matches the intended motion feel of each edition.
