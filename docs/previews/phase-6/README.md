# Botanical review

**V1 is on the left. V2 is on the right.** Each pair uses the same text, seed, palette, font, dimensions and frame time. These comparisons were captured before V2 became the default for new gardens.

[Watch all seven grow and wither side by side](growth.mp4) · [Open the overview](overview.png)

| Full contact sheet | Seed | Desktop text | Poster and phone text | Video start |
| --- | ---: | --- | --- | ---: |
| [Type Garden](type-garden.png) | 7 | rose | in bloom | 0 s |
| [Sunlit Meadow](sunlit-meadow.png) | 7 | meadow | in bloom | 6 s |
| [Lotus Pond](lotus-pond.png) | 11 | lotus | still water | 12 s |
| [Night Bloom](night-bloom.png) | 9 | luna | night glow | 18 s |
| [Sakura Wind](sakura-wind.png) | 14 | sakura | sakura wind | 24 s |
| [Desert Bloom](desert-bloom.png) | 19 | arid | arid bloom | 30 s |
| [Studio](studio.png) | 23 | studio | mix & grow | 36 s |

The overview enlarges the same region of each desktop pair. Each edition sheet shows the full 1280 × 520 and 390 × 844 Type frames at 8 seconds, plus a 1080 × 1080 Poster frame at 1.5 seconds. The 42-second video plays the six-second Grow preset in each edition. All frames come from the procedural renderer with the repository's test fonts.

For review, compare how easily you can read the letters, how much of the original woven effect you want to keep and whether the growth and wind feel right. Use **Projects → Botanical style** to try a different word or seed.

Run `node scripts/capture-phase6.mjs` from the repository root to regenerate the contact sheets. Add `--motion` to include the MP4 in Chrome with H.264 encoding support.

![Seven pairs of original and preview artwork](overview.png)
