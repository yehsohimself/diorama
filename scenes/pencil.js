// Scene for pencil.png, written by tools/drawing.mjs. Edit freely, then: npm run scene pencil
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, sky, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "pencil";

export const drawing = {
  width: 200,
  height: 133,
  paper: "#f7f6f6",
  regions: [
    { kind: "tree"   , color: "#56b759", height:  0.85, area:  1902, near: [] }, // 1
    { kind: "line"   , color: "#c6c2bd", height:  0.05, area:    76, near: [] }, // 2
    { kind: "roof"   , color: "#c6c2bd", height:  0.22, area:    58, near: [3] }, // 3
    { kind: "wall"   , color: "#dbe271", height:  0.44, area:  1206, near: [2, 4] }, // 4
    { kind: "wall"   , color: "#c6c2bd", height:   0.2, area:   121, near: [3] }, // 5
    { kind: "water"  , color: "#5da2ff", height: -0.05, area:  1300, near: [] }, // 6
    { kind: "grass"  , color: "#56b759", height:  0.03, area:   783, near: [7, 8] }, // 7
    { kind: "sun"    , color: "#dbe271", height:  0.05, area:   258, near: [6] }, // 8
    { kind: "sun"    , color: "#dbe271", height:  0.05, area:   225, near: [6] }, // 9
  ],
  palette: ["#14121c","#2f6a3e","#56b759","#8ccb82","#6d7184","#c6c2bd","#d8d2c6","#78834f","#dbe271","#e7e892","#335eb3","#5da2ff","#91bcf3","#98958f","#c9c5bd","#f5f0e7","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/ANMBBwCvAQcACAELAKoBDgADAREApQEkAKEBKQCdASsAnAEtAJoBLwCYATEAlwEwAJgBMQCXATIAlQEzAJUBMwCVATQAkwE0AJQBNACUATUAlAEzAJUBMwB9AgEAFwEzAHwCAgAYATEAfQIFABUBMQB9AgYAFQExAH4CBAAVATIAfgIGABIBMgB/AgUAEgEzAIACBgAPATMAgQIGAA4BMwCDAgQADgE0AIMCAwAOATQAgwIFAA0BMgB3AwIACwIGAAwBMgBqAwIAAgMDAAIDAgACAwMAAgMDAAICCAANATIAagMWAAMCBQAPATAAbQMVAAICBAARAS4AZAQBAAMEAgADBB4AEAEsAGQEKQAPASsAZQQpABEBKABmBCkAEgEmAGcEKQATASMAaQQpABUBCwADAQIABAEBAAEBAwACAQUAagQpABgBAQACAQMAgQQpAJ8EKQCfBCkAnwQpAJ8EKQCfBCkAnwQpAJ8EKQCfBCkAnwQpAJ8EKQCfBCkAnwQRAAIEFgCfBA8ACwQPAJ8EDgAGBQMAAgUCBA4AoAQNAAIFAgACBQcEDgCgBA4FAwADBQYEDgBzBgIAKwQOAAEFAgAEBQUEDgBzBgIAKwQOAAEFAgADBQYEDgBuBhMAHwQOAAEFAwABBQcEDgBqBgEAAgYbABgEDgABBQsEDgBhBgEABAYkABYEDgABBQMAAQUHBA4AYQYrABQEDgABBQIAAwUGBA4AYAYuABIEDgABBQIABAUFBA4AXgYxABEEDgABBQIAAwUFAAEEDgBdBjIAEQQOAAEFCgABBA0AXQY0ABAEDgABBQoAAQQLAF8GNQAQBAIAAgQCAAIEAgAFBQgAAwQBAGcGNwAkBQIAagY4AJAGOACQBjkAjwY5AI8GOQCQBjcAkQY3AJEGNgCUBjMAlgYyAJYGMQCYBjAAmQYuAJwGKgCgBiYApAYhAKoGHQCuBhgAugYDAAIGBAD/AP8A/wD/AP8A4QcCALcHDAACBwQAAQcCAAIHAwgCAAIIAgACCAMAAwgGAAIIBgATCQIAAgkDAAIJAgADCQIAAgkCAAIJAwACCQIHAwACBwIAAgcDAAIHBwACBwMABgcFACQHBgAJBwEAAgciCCMAAwkDAAQJGQADCQMHGgACBxkAAgcHAAIHFQABByYIJAkiAAMJAwd8CCQAAQkiAAEJBAd9CCMJKAd9CCMJKAd9CCMAAQkCAAIJAwACCQIAAgkDAAIJAwABCQMAAgkCAAIJAwACCQIHAwACBwIAAgcDAAIHAgACBwMAAgcCAAIHAwACBwMAAQcDAAIHAwABBwMAAgcDAAEHAwACBwMAAQcDAAIHAwABBwQAAQcDAAEHBAABBwMAAgcDAAEHAwACBwMAAQcDAAIHAgADBwIAAgcDAAIHAggDAAIIAgACCAMAAQgDAAIIAwABCAQAAQgJ",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
