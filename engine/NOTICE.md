# engine/

These files are copied from [cobanov/pixelart-gaussiansplat](https://github.com/cobanov/pixelart-gaussiansplat) by Mert Cobanov, MIT licence (see `LICENSE` here), at commit `67662968b0837b2180b22989be70980fc3b97321`.

- `authoring/`: SDF shapes, the island helpers, baked lighting and the scene kit.
- `render/`: the pixel pass (palette snapping, outlines) and splat shading.
- `viewer/world.js`: the `.dio` world loader.
- `noise.js`: noise and seeded random numbers.

One change: `viewer/world.js` has its parsing split out into `parseWorld(buffer)`, so a world baked in the browser can be shown without a file on a server. Everything else is unchanged.
