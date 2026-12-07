// Scene for street.png, written by tools/drawing.mjs. Edit freely, then: npm run scene street
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "street";

export const drawing = {
  width: 200,
  height: 131,
  paper: "#f6f6f6",
  regions: [
    { kind: "roof"   , color: "#f7b92f", height:  0.22, area:   698, near: [] }, // 1
    { kind: "line"   , color: "#3e3234", height:  0.05, area:   655, near: [] }, // 2
    { kind: "roof"   , color: "#8441aa", height:  0.22, area:   530, near: [7] }, // 3
    { kind: "line"   , color: "#3e3234", height:  0.05, area:   369, near: [] }, // 4
    { kind: "roof"   , color: "#ea4d31", height:  0.22, area:   571, near: [8] }, // 5
    { kind: "line"   , color: "#3e3234", height:  0.05, area:   799, near: [] }, // 6
    { kind: "roof"   , color: "#ea4d31", height:  0.22, area:   579, near: [9] }, // 7
    { kind: "wall"   , color: "#f7b92f", height:  0.46, area:  1264, near: [2, 11] }, // 8
    { kind: "wall"   , color: "#b4683d", height:  0.45, area:  1244, near: [4, 11] }, // 9
    { kind: "wall"   , color: "#b4683d", height:  0.46, area:  1288, near: [6, 11] }, // 10
    { kind: "line"   , color: "#3e3234", height:  0.05, area:   259, near: [] }, // 11
    { kind: "path"   , color: "#8f909e", height:  0.03, area:  3749, near: [7, 8, 9, 17] }, // 12
    { kind: "line"   , color: "#3e3234", height:  0.05, area:    29, near: [] }, // 13
    { kind: "line"   , color: "#3e3234", height:  0.05, area:    28, near: [] }, // 14
    { kind: "line"   , color: "#3e3234", height:  0.05, area:    23, near: [] }, // 15
    { kind: "line"   , color: "#3e3234", height:  0.05, area:    25, near: [] }, // 16
    { kind: "line"   , color: "#3e3234", height:  0.05, area:    23, near: [] }, // 17
    { kind: "grass"  , color: "#60b84e", height:  0.03, area:  4083, near: [11] }, // 18
    { kind: "line"   , color: "#3e3234", height:  0.05, area:    48, near: [] }, // 19
    { kind: "line"   , color: "#3e3234", height:  0.05, area:    36, near: [] }, // 20
  ],
  palette: ["#14121c","#886b21","#f7b92f","#facc65","#221d24","#3e3234","#7c7069","#492677","#8441aa","#ab7bb9","#812d22","#ea4d31","#f18367","#633c2b","#b4683d","#cc956f","#4f546f","#8f909e","#b3b0b1","#356b37","#60b84e","#93cb7a","#98958f","#c8c5bd","#f4f0e7","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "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",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
