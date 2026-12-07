// Scene for scribble.png, written by tools/drawing.mjs. Edit freely, then: npm run scene scribble
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, sky, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "scribble";

export const drawing = {
  width: 200,
  height: 131,
  paper: "#f7f7f7",
  regions: [
    { kind: "line"   , color: "#3f3d46", height:  0.05, area:   129, near: [] }, // 1
    { kind: "line"   , color: "#3f3d46", height:  0.05, area:   180, near: [] }, // 2
    { kind: "line"   , color: "#3f3d46", height:  0.05, area:   125, near: [] }, // 3
    { kind: "wall"   , color: "#df8ebb", height:   0.4, area:   969, near: [8, 9] }, // 4
    { kind: "line"   , color: "#eaae00", height:  0.05, area:    87, near: [] }, // 5
    { kind: "sun"    , color: "#ffc504", height:  0.05, area:   275, near: [6] }, // 6
    { kind: "sun"    , color: "#ffc504", height:  0.05, area:   284, near: [5] }, // 7
    { kind: "line"   , color: "#74b500", height:  0.05, area:    50, near: [] }, // 8
    { kind: "sticker", color: "#76154f", height:  0.12, area:    44, near: [3] }, // 9
    { kind: "roof"   , color: "#76154f", height:  0.22, area:    41, near: [3] }, // 10
    { kind: "line"   , color: "#74b500", height:  0.05, area:    56, near: [] }, // 11
    { kind: "line"   , color: "#3f3d46", height:  0.05, area:    22, near: [] }, // 12
    { kind: "line"   , color: "#3f3d46", height:  0.05, area:    19, near: [] }, // 13
    { kind: "line"   , color: "#3f3d46", height:  0.05, area:    35, near: [] }, // 14
    { kind: "line"   , color: "#3f3d46", height:  0.05, area:    31, near: [] }, // 15
    { kind: "line"   , color: "#3f3d46", height:  0.05, area:    17, near: [] }, // 16
    { kind: "grass"  , color: "#66c758", height:  0.03, area:    44, near: [] }, // 17
    { kind: "grass"  , color: "#66c758", height:  0.03, area:    45, near: [] }, // 18
    { kind: "grass"  , color: "#66c758", height:  0.03, area:    45, near: [] }, // 19
    { kind: "line"   , color: "#74b500", height:  0.05, area:    46, near: [] }, // 20
  ],
  palette: ["#14121c","#232331","#3f3d46","#7c7875","#7b5283","#df8ebb","#e9afc5","#816500","#eaae00","#f1c545","#8c7203","#ffc504","#ffd448","#406900","#74b500","#a0c945","#410c37","#76154f","#a25d7b","#38733e","#66c758","#97d681","#989590","#c9c5be","#f5f1e8","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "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",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
