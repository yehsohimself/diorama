# Diorama: product notes

(Notes for the maker. Kept in English like the rest of the repository.)

## The product

- **Working name:** Diorama (repository name `diorama`).
- **One line:** A toy for parents that turns a child's drawing into a pixel world you can walk around, without an image generation model.
- **Problem:** Children's drawings stay on the fridge. Apps that bring them to life either animate only a flat 2D figure, or use an image model that turns the drawing into something else.
- **Who for:** Tech-curious parents who make things with their kids; creative coding communities.
- **MVP scope:** colour regions from a photo; a shape per region kind (water, grass, house, tree); a palette from the drawing's own colours; a pixel view you can orbit; a demo with a made-up drawing.
- **Difference:** The drawing is not reinterpreted, only given depth; the child's hand is kept. A scene language shaped by the maker's eye.
- **Distribution:** A 15-second video with a made-up drawing; a link and thanks to cobanov; parent and creative coding accounts.
- **Revenue:** Free, open source.
- **Competitors:** Meta Animated Drawings; Quiver (AR colouring); Crayola apps.

## Riskiest assumption, and what was tested

> Shapes in children's drawings are vague; the output may look like a mess. Try five made-up drawings and see whether three are readable.

Done with five made-up drawings (`examples/drawings/`), judged by eye from the rendered islands (`docs/diorama.png`, `.shots/` when re-rendered):

| drawing | readable? | note |
|---|---|---|
| house | yes | roof is a block beside the walls, not on them |
| lake | yes | the clearest one: big flat colour areas |
| street | yes | the yellow sun is read as a roof and becomes a pyramid |
| castle | yes | needed a fix: the moat cut used to paint the castle wall blue |
| scribble | no | line drawings with little fill stay flat |

4 of 5 passed the bar. But: these drawings were made by the same code that reads them, by someone who knew the rules (solid fills, black outlines, standard colours). That is the weakest point of the test.

## Assumptions still to check

1. **Real drawings read as well as made-up ones.** Pencil, felt tip, half-filled shapes, glare and folded paper are untested. This is the next real risk.
2. **Parents care about "the child's own shapes" more than prettiness.** The output is honest but blocky; an image-model app looks nicer. Unknown which one a parent shares.
3. **Colour is a good enough guess for kind.** It fails for blue cars and brown dogs; how often in practice is unknown.
4. **The browser bake is fast enough on a phone.** About 5 seconds on the test laptop; phones were not tried.
5. **Creative coders want the editable scene file.** Assumed, not asked.

## Next three steps

1. **Ten real drawings.** Ask three or four parents for photos of real drawings (with permission), run them unchanged, and count how many read. Fix only what fails most often.
2. **Fix the roof.** When a roof sits above a wall in the drawing, put it on top of the wall in 3D (the wall's height plus a hip), so houses read from every angle. Also let a click on a shape in the page change its kind.
3. **The 15-second video.** Record from `demo.json` (house → lake → street → castle), post with a link and thanks to cobanov, and watch whether people try their own photo.

## Open items for publishing

- `web/index.html` has a placeholder GitHub link (`https://github.com/REPLACE-WITH-OWNER/diorama`); replace it, then `npm run build`.
- The README's clone line says `<this repo>`.
