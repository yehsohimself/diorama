// Scene for notebook.png, written by tools/drawing.mjs. Edit freely, then: npm run scene notebook
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, sky, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "notebook";

export const drawing = {
  width: 200,
  height: 140,
  paper: "#f3f4f6",
  regions: [
    { kind: "sky"    , color: "#0075ef", height: 0.012, area:  3318, near: [1, 2] }, // 1
    { kind: "sun"    , color: "#fedf61", height:  0.05, area:   506, near: [0] }, // 2
    { kind: "water"  , color: "#78b8e2", height: -0.05, area:    49, near: [0] }, // 3
    { kind: "line"   , color: "#a99487", height:  0.05, area:   539, near: [] }, // 4
    { kind: "roof"   , color: "#feb462", height:  0.22, area:  1855, near: [] }, // 5
    { kind: "line"   , color: "#a99487", height:  0.05, area:    87, near: [] }, // 6
    { kind: "roof"   , color: "#a2d6a1", height:  0.22, area:   717, near: [7, 8] }, // 7
    { kind: "wall"   , color: "#a99487", height:  0.28, area:   515, near: [6, 8] }, // 8
    { kind: "wall"   , color: "#ff3e9c", height:  0.53, area:  1796, near: [6, 7, 9, 10] }, // 9
    { kind: "window" , color: "#78b8e2", height: 0.015, area:   148, near: [8] }, // 10
    { kind: "window" , color: "#78b8e2", height: 0.015, area:   142, near: [8] }, // 11
  ],
  palette: ["#14121c","#0044a7","#0075ef","#529ee8","#8c8144","#fedf61","#fee687","#426b9e","#78b8e2","#a3cbdf","#5d565e","#a99487","#c5b3a1","#8c6845","#feb462","#fec988","#597c71","#a2d6a1","#c0e0b3","#8c246d","#ff3e9c","#ff78af","#97948f","#c7c4bd","#f3efe7","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "Af8BewACAcMAAQIGAAIBvQABAgsAAQG6AAECDgABAbcAAQIRAbYCEwG1AhQBswABAhQAAQGyAhYBsQABAhYAAQGwAhgBsAIYAbACGAABAa4AAQIYAAEBrgABAhgAAQGjAAQBCAIYAAEBjQAIAQEABwEEAAkBBQIYAAEBBQABAR8DMQEBAAIBJQAxAhgAFQEIAEQBAQAMAQkAOQIYALECFwCxAhYAswIUALQCFAC1AhIAtwIQALoCDQC+AgcA/wD/AP8A/wD/AP8A/wD/AP8A/wDcBAcAsQQIAAUEDQCrBAUFAgQLBQkEBACnBAQFCwQDBQ0EBABhBgIAQAQDBSAEAwBfBgQAPgQDBSMEAgBcBgMHAgYCADwEAwUlBAMAWQYDBwQGAgA7BAIFJwQCAFgGAwcGBgMAOAQCBSkEAgBWBgMHCAYDADYEAgUrBAIAVAYDBwsGAgA1BAEFLAQDAFIGAwcNBgIAMwQCBS0EAgBRBgMHDwYDADAEAgUvBAIATwYDBxEGAwAvBAIFLwQCAE8GAgcUBgIALQQCBTAEAgBPBxcGAgAsBAIFMQQCAE0HGQYCACsEAgUxBAIATAcbBgIAKgQCBTEEAgBLBx0GAwAoBAIFMgQBAEoHIAYCACcEAgUyBAEASQciBgIAJgQCBTEEAgBIByQGAgAlBAIFMQQCAEYHJwYDACMEAgUxBAIARQcqBgIAIgQCBTEEAQBFBywGAgAiBAEFMQQBAEQHLgYCACEEAQUxBAIAQgcwBgIAHwQCBTEEAgBABzMGAwAdBAIFMQQCAEAHNQYCABwEAgUyBAEAPwcnCAIHBggFBwMGAgAbBAIFMgQBAD0HDgADBwYAAgcGCBgHAwAcBAIFMgQBADwHAwAHBwQABQcEAAUHAgAECQUAAwkECAQAAQkCCAMAHwQCBTIEAQBBCQEAAgkCAAEHAgAECQcAAgkcCAIAHwQCBTIEAQBACTIIAgAgBAIFMQQBAEAJMggCACAEAgUwBAIAQQkxCAIAIQQCBS8EAgBBCTEIAgAhBAMFLQQCAEIJMQgCACIEAgUsBAIAQwkxCAIAIwQCBSsEAgBDCTEIAgAkBAIFKQQCAEQJCAoFAAUKAQkeCAIAJQQCBScEAgBECQgAAQoMCQwLDQkECAIAJgQDBSQEAgBGCQYAAQoNCQwLDQkFCAEAJwQDBSEEAwBHCQYAAQoNCQwLDQkFCAEAKQQDBRsEBgBICQYAAQoNCQwLDQkECAIAKwQDBQ0EAwUGBAYASwkGAAEKDQkMCw0JBAgCACwEBwUCBBIATQkHAAEKDAkNCw0JBAgCAC8EDQAFBAEAUgkHAAEKCwABCQ0LDQkFCAEANAQHAFkIAQkGCgwAAQkNCw0JBQgBADUEBgBZCAEJBgoMAAEJDQsNCQUIAQA1BAYAWQgBCQYKDQkNCw0JBQgBADUEBgBZCAEJBwoLCQ8LDAkFCAEANQQGAFkIAQkICgcJIggCADUEBgBZCAEJMQgCADUEBwBYCAEJMQgBADYEBwBYCAEJMQgBADYEBwBYCAEJMQgCADUEBwBYCAEJMQgCADUEBwBYCAIJMAgCADUEBwBYCAIJMAgCADUEBwBYCAIJMAgCADUEBwBZCAEJFggHCRMIAgA1BAcAWQgBCRMICwkSCAIANQQGAFoIAQkSCA0JEQgCADUEBgBZCAIJEggNCREIAgA1BAYAWQgCCREIDgkRCAIANQQHAFgIAgkRCA4JEQgCADQECABYCAIJEQgOCREIAgA1BAcAWAgCCREIDgkRCAIANQQHAFgIAgkRCA4JEQgCADUEBwBYCAIJEQgOCREIAgA1BAcAWAgCCREIDgkRCAIANQQHAFgIAgkRCA4JEQgCADUEBwBYCAIJEQgOCREIAgA1BAcAWQgBCREIDgkRCAIANQQHAFkIAQkRCA8JEAgCADUEBwBZCAEJEQgPCREIAQA1BAcAWQgBCREIDwkRCAIANAQHAFkIAQkRCA8JEQgCADQEBwBZCAEJEQgPCRAIAwA0BAcAWQgCCQ8IIgA0BAgAWQgvADgECABZCAIAEQgBAFMECADABAgAwAQIAMMEAwD/AP8A/wD/AP8A/wD/AP8A/wD/AGI=",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
