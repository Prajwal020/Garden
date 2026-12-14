# Adding a Studio flower

The two-file example is [Clover](../src/botanicals/clover.js) and its [registration](../src/botanicals/index.js). Clover is registered for testing. Its `studioDefault` flag is false to preserve the existing eight flower buttons.

1. Create `src/botanicals/my-flower.js`. Export a species object with a unique `id`, a short `label`, `studioDefault: true`, a `perchable` boolean and a `draw(B, ctx, colors, compact)` method.
2. In `src/botanicals/index.js`, import the object and append it to `BUILTIN_SPECIES`. Studio builds its menu from the registered objects in order. A visible flower starts unselected unless it is also included in the theme's initial selection.

For example, try the existing Clover by changing its flag to true, opening Studio and selecting Clover before deselecting the other flowers. Type a word and check the result in Type and Poster. Restore the flag before comparing against the original UI screenshots.

## Drawing contract

Use `ctx.x`, `ctx.y` and `ctx.R` in pixels. Rotation is in radians and `ctx.age` is in milliseconds. `ctx.tl` is the optional pointer tilt. `ctx.e` includes seeded phases and bloom variation. Use `makeBloomTransform` from `stems.js` to rotate and tilt local coordinates. Derive growth from age and use the supplied colors.

Call `B.fill(points, color)` and `B.stroke(points, color, width)` with arrays of coordinate pairs. Avoid reading the clock, calling random functions or mutating the element. Drawing through the backend keeps SVG and Canvas aligned.

Run `npx playwright test architecture.spec.js -g clover` to exercise the registered example through Studio regeneration and both backends. This contract covers flowers using the existing growth rules. A new growth habit, such as a different branching system, may require generation work.
