# diorama

Photograph a child's drawing and orbit it as a pixel-art island; the shapes and colours stay the child's own, and no image model redraws them.

![Three drawings, each above its turning island](docs/diorama.gif)

*Screenshots use demo data: the drawings are made up, drawn in code by `tools/make-examples.mjs`.*

Diorama reads a photo of a drawing, lifts every coloured shape out of the paper by its kind, and shows the result in a pixel-art splat renderer you can turn around.

**Status:** first working slice (v0.1). Photo → regions → scene file → baked island → viewer works, on the command line and in the browser. Tested on five made-up drawings only: four read well, one (a line-drawn scribble) does not.

Children's drawings end up on the fridge. The apps that bring them to life either animate one flat figure, or hand the drawing to an image model that paints something new over it: nicer, perhaps, but no longer the child's. Diorama does less on purpose. It keeps the exact outline of every shape and the crayon colours, and only adds depth.

- **The drawing is not redrawn.** Each shape's footprint is the patch of colour the child made; the palette is the drawing's own colours.
- **Nothing is uploaded.** On the page, the photo is read and baked in your browser.
- **No image model, no account, no key.** Plain code: colour groups, connected regions, a distance transform, signed-distance shapes.
- **An editable scene file.** Every shape is listed with its kind and height in `scenes/<name>.js`; change a roof into a tree and bake again.
- **Any photo angle.** It finds the sheet on the table and straightens it before reading.

## Try it

1. In a terminal, inside a downloaded or cloned copy of this repository: `npm install` (Node 20 or newer)
2. `npm run drawing examples/drawings/house.png house` reads the photo and writes `scenes/house.js` and `scenes/house.regions.png`
3. `npm run scene house` bakes it into `public/models/house.dio` (a few seconds)
4. `npm run dev` and open the address it prints; pick **house**, drag to turn
5. Or skip the terminal: on the page, press **Use your own photo**

Your own photo must be a PNG on the command line (any format works on the page). Photograph the whole sheet on a darker surface.

## Examples

Examples use made-up data. The five drawings in `examples/drawings/` were drawn in code to look like a five-year-old's crayon work, then "photographed" at an angle on a wooden table in uneven light.

| drawing | read as | on the island |
|---|---|---|
| house | sun, roof, wall, window, tree, trunk, grass, pond, outlines | readable: house, tree, pond, grass strip |
| lake | lake, red boat, two trees, grass | readable |
| street | three walls with three roofs, road, grass | readable; the yellow sun becomes a small pyramid |
| castle | grey walls, purple tower roofs, moat | readable |
| scribble | outlines, a pink and a yellow patch | not readable: stick figures stay flat ridges |

`scenes/<name>.regions.png` shows what was read for each: the flattened sheet next to its regions, coloured by kind.

## How it works

1. **Flatten.** Whatever touches the photo's border and looks like the border is the table; the biggest thing left is the sheet. Its four corners give a perspective warp to a 200-cell-wide grid. A plane fitted to the paper-coloured pixels evens out the light.
2. **Colours.** Paper is one group; the ink is clustered (k-means in OKLab, learned from the inside of shapes, not their blended edges) and merged down to at most 7 more groups.
3. **Regions and kinds.** Connected patches of one group are regions. Colour gives the kind (blue water, green grass, brown wall, red or orange roof, yellow sun, dark line); neighbours refine it: a small green blob is a tree, brown under it a trunk, blue inside a wall a window, a shape sitting on a wall its roof, a long thin band a road.
4. **Depth.** `src/scene.js` turns each region into a signed-distance shape on a paper-shaped island: water carved in, grass with blades, walls extruded, roofs hipped from the region's distance transform, trees as leafy domes. Outlines join the tallest shape they outline and paint its top edge dark.
5. **Pixels.** The engine bakes sun, shadows and the drawing's palette into every splat, and the viewer draws it as palette-snapped pixel art with outlines.

## Known limits

- Kinds come from colour and a few neighbour rules, nothing more. A blue car becomes a pond and a brown dog becomes a wall.
- Drawings made mostly of lines (stick figures, scribbles) come out as low ridges on a flat sheet. One of five test drawings failed this way.
- Only tried on made-up drawings. Real photos of real children's drawings (pencil, felt tip, glare, folded paper) are untested.
- The sheet must stand out from what it lies on; white paper on a white table, or a sheet cut off by the frame, will be read badly.
- Roofs are built where they were drawn, so a house is a wall block next to a roof block, not a roof on top. It reads as a house from most angles; from some it looks like a doorstop.
- The command line reads 8-bit PNG only; the page reads any image the browser can.
- The page needs WebGL2 and downloads about 3 MB of renderer code. Phones are untested.

## Thanks

- [cobanov/pixelart-gaussiansplat](https://github.com/cobanov/pixelart-gaussiansplat) by Mert Cobanov: the scene language, baked lighting, pixel pass and viewer in `engine/` are his (MIT; see `engine/NOTICE.md`). Diorama is a front end for that engine. Not affiliated with or endorsed by its author.
- [Spark](https://github.com/sparkjsdev/spark) and [three.js](https://threejs.org), which the engine renders with.
- Felzenszwalb and Huttenlocher's distance transform.

## How it was made

Built with Claude Code (an AI) in one session, from a product brief written by a person. The person chose the idea, the constraint (no image model; the drawing only gains depth), the engine to build on and the test: five made-up drawings, at least three must read. The AI read the engine's code, wrote the reader, the scene builder, the page and the made-up drawings, rendered the results and judged which ones read. The engine is Mert Cobanov's work.

## License

MIT. `engine/` is MIT, © 2026 Mert Cobanov.
