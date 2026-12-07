// Scene for street.png, written by tools/drawing.mjs. Edit freely, then: npm run scene street
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, sky, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "street";

export const drawing = {
  width: 200,
  height: 131,
  paper: "#f4f4f5",
  regions: [
    { kind: "sun"    , color: "#ffc231", height:  0.05, area:   673, near: [] }, // 1
    { kind: "line"   , color: "#483839", height:  0.05, area:   310, near: [] }, // 2
    { kind: "roof"   , color: "#803fa6", height:  0.22, area:   530, near: [7] }, // 3
    { kind: "line"   , color: "#483839", height:  0.05, area:   326, near: [] }, // 4
    { kind: "roof"   , color: "#de3435", height:  0.22, area:   579, near: [8] }, // 5
    { kind: "line"   , color: "#483839", height:  0.05, area:   398, near: [] }, // 6
    { kind: "roof"   , color: "#ca7446", height:  0.22, area:   601, near: [9] }, // 7
    { kind: "wall"   , color: "#ffc231", height:  0.46, area:  1271, near: [2, 14] }, // 8
    { kind: "wall"   , color: "#ca7446", height:  0.46, area:  1270, near: [4] }, // 9
    { kind: "wall"   , color: "#ca7446", height:  0.46, area:  1288, near: [6] }, // 10
    { kind: "line"   , color: "#483839", height:  0.05, area:   347, near: [] }, // 11
    { kind: "line"   , color: "#483839", height:  0.05, area:    77, near: [] }, // 12
    { kind: "line"   , color: "#483839", height:  0.05, area:   259, near: [] }, // 13
    { kind: "line"   , color: "#483839", height:  0.05, area:   414, near: [] }, // 14
    { kind: "sun"    , color: "#eeec74", height:  0.05, area:    97, near: [7] }, // 15
    { kind: "sun"    , color: "#eeec74", height:  0.05, area:    48, near: [] }, // 16
    { kind: "line"   , color: "#483839", height:  0.05, area:    20, near: [] }, // 17
    { kind: "line"   , color: "#483839", height:  0.05, area:    26, near: [] }, // 18
    { kind: "line"   , color: "#483839", height:  0.05, area:    30, near: [] }, // 19
    { kind: "grass"  , color: "#efffa2", height:  0.03, area:  1937, near: [21, 22] }, // 20
    { kind: "line"   , color: "#483839", height:  0.05, area:    25, near: [] }, // 21
    { kind: "sun"    , color: "#eeec74", height:  0.05, area:    41, near: [19] }, // 22
    { kind: "sun"    , color: "#eeec74", height:  0.05, area:   977, near: [19] }, // 23
  ],
  palette: ["#14121c","#8c7122","#ffc231","#ffd267","#282028","#483839","#83746c","#462574","#803fa6","#a979b6","#7a1e25","#de3435","#e97269","#6f4331","#ca7446","#db9d75","#838951","#eeec74","#f3ef94","#839471","#efffa2","#f4fcb4","#97948f","#c8c4bd","#f3efe7","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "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",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
