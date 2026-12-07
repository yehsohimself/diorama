# diorama

Photograph a child's drawing and orbit it as a pixel-art island; the shapes and colours stay the child's own, and no image model redraws them.

![Three drawings, each above its turning island](docs/diorama.gif)

*Screenshots use demo data: the drawings are made up. The first was drawn by a script; the felt-tip and notebook drawings were written by hand as SVG.*

Diorama reads a photo of a drawing, lifts every shape out of the paper by its kind, and shows the result in a pixel-art splat renderer you can turn around.

**Status:** first working slice (v0.1). Photo → regions → scene file → baked island → viewer works, on the command line and in the browser. Tested on nine made-up drawings, no real ones yet: five read well, three read in part, one does not.

Children's drawings end up on the fridge. The apps that bring them to life either animate one flat figure, or hand the drawing to an image model that paints something new over it: nicer, perhaps, but no longer the child's. Diorama does less on purpose. It keeps the exact outline of every shape and the crayon colours, and only adds depth.

- **The drawing is not redrawn.** Each shape's footprint is the patch the child coloured or outlined; the palette is the drawing's own colours.
- **Houses stand up.** A child draws a house from the front. Diorama pushes that front view back into depth: the roof goes on top of the walls, and the windows and door are painted on the face, pixel for pixel.
- **Nothing is uploaded.** On the page, the photo is read and baked in your browser.
- **No image model, no account, no key.** Plain code: colour groups, connected regions, a few shape rules, signed-distance shapes.
- **An editable scene file.** Every shape is listed with its kind and height in `scenes/<name>.js`; change a roof into a tree and bake again.

## Try it

1. In a terminal, inside a downloaded or cloned copy of this repository: `npm install` (Node 20 or newer)
2. `npm run drawing examples/drawings/house.png house` reads the photo (under a second) and writes `scenes/house.js` and `scenes/house.regions.png`
3. `npm run scene house` bakes it into `public/models/house.dio` (2 to 10 seconds)
4. `npm run dev` and open the address it prints; pick **House**, drag to turn
5. Or skip the terminal: on the page, press **Use your own photo**

Your own photo must be a PNG on the command line (any format works on the page). Photograph the whole sheet on a darker surface. `npm test` runs a smoke test.

## Examples

Examples use made-up data; no child drew any of these. There are two sets, made in two different ways so the test does not only check the reader against its own rules:

- **Drawn by a script** (`tools/make-examples.mjs`): five crayon drawings with solid fills and black outlines, "photographed" at an angle on a wooden table.
- **Written by hand** (`examples/hand/*.svg`, photographed by `tools/photograph.mjs` in a headless browser): four drawings that break those habits on purpose: felt-tip outlines with nothing filled, pencil hatching, colours the reader does not expect, lined notebook paper with a fold, glare, a shadow over one corner, and an animal instead of a place.

| drawing | set | on the island (judged by eye from four sides) |
|---|---|---|
| house | script | reads: house with its roof on, tree on its trunk, pond, grass |
| lake | script | reads |
| street | script | reads: three houses, three roofs, a road |
| castle | script | reads: walls, tower roofs, moat |
| scribble | script | does not read: stick figures stay low ridges |
| felt | hand | reads: a white house with blue outlines and a red roof; the flower becomes a little tree |
| notebook | hand | house reads (pink walls, green roof, blue windows); the orange tree comes out as a mound with its trunk lying beside it |
| pencil | hand | half: pond and tree read, the house is a box without its roof |
| dog | hand | flat: the dog is a brown cushion in the right shape, readable from above only; the sky band is a strip of blue |

`scenes/<name>.regions.png` shows what was read for each: the flattened sheet next to its regions, coloured by kind. `npm run examples:read` reads and bakes them all again.

## How it works

1. **Flatten.** Whatever touches the photo's border and looks like the border is the table; the biggest thing left is the sheet. Its four corners give a perspective warp to a 200-cell-wide grid. A smooth surface fitted to the paper evens out light and shadow.
2. **Colours.** Paper is what has no colour and is as light as the paper next to it, so faint pencil counts as ink. The ink is clustered (k-means in OKLab) into at most 7 more groups. Pale hatching is un-mixed from the paper to find the pencil's colour.
3. **Regions and kinds.** Connected patches of one group are regions; a thin stroke of any colour is an outline, and paper closed in by an outline is a shape of its own. Shape comes before colour: a triangle on a block is a roof and the block a wall, a blob on a thin stick is a tree. Otherwise colour decides: blue water, green grass, brown wall, red or orange roof, yellow sun; a blue band along the top is sky.
4. **Depth.** `src/scene.js` turns each region into a signed-distance shape on a paper-shaped island. A house is its drawn front view pushed back: the wall keeps its footprint, the drawn roof outline stands on top of it, and what was drawn on the wall is painted on its front and back. Trees stand over their trunk. Water is carved in, grass gets blades, figures are puffed up like cushions.
5. **Pixels.** The engine bakes sun, shadows and the drawing's palette into every splat, and the viewer draws it as palette-snapped pixel art with outlines.

## Known limits

- **No real child's drawing has been tried.** All nine are made up by the same AI that wrote the reader; the hand-written four were made to be hard, but a five-year-old is harder. Real photos (glare on felt tip, folded paper, pencil you can barely see) are the next test.
- Kinds come from a handful of shape and colour rules. A blue car still becomes a pond, a brown dog a brown cushion rather than a dog, and stick figures stay low ridges.
- When the crayon brown is close to the black outline, the two become one colour group, and a tree loses its trunk (see notebook).
- Only houses are built from the front view. Anything else drawn from the side (a person, a car, an animal) lies flat on the sheet.
- The sheet must stand out from what it lies on; white paper on a white table, or a sheet cut off by the frame, will be read badly.
- The command line reads 8-bit PNG only; the page reads any image the browser can.
- The page needs WebGL2 and downloads about 3 MB of renderer code. Phones are untested.
- One tester saw `npm run drawing` take over a minute in the terminal while it printed 1.8 s. It could not be reproduced (0.3 s here); the time it prints now counts from the moment Node starts.

## Thanks

- [cobanov/pixelart-gaussiansplat](https://github.com/cobanov/pixelart-gaussiansplat) by Mert Cobanov: the scene language, baked lighting, pixel pass and viewer in `engine/` are his (MIT; see `engine/NOTICE.md`). Diorama is a front end for that engine. Not affiliated with or endorsed by its author.
- [Spark](https://github.com/sparkjsdev/spark) and [three.js](https://threejs.org), which the engine renders with.
- Felzenszwalb and Huttenlocher's distance transform.

## How it was made

Built with Claude Code (an AI) from a product brief written by a person. The person chose the idea, the constraint (no image model; the drawing only gains depth), the engine to build on and the test: made-up drawings, at least three of five must read. The AI read the engine's code, wrote the reader, the scene builder, the page and all the example drawings, rendered the results and judged which ones read. A first review found the house, the main example, reading as a brown block with its roof beside it, and pointed out that every test drawing came from the same code that reads them. The front-view houses and the hand-written SVG set are the answer to that review. The judgments in the table are the AI's, by eye. The engine is Mert Cobanov's work.

## License

MIT. `engine/` is MIT, © 2026 Mert Cobanov.
