// Scene for castle.png, written by tools/drawing.mjs. Edit freely, then: npm run scene castle
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, sky, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "castle";

export const drawing = {
  width: 200,
  height: 145,
  paper: "#f9f9f9",
  regions: [
    { kind: "line"   , color: "#3f3a43", height:  0.05, area:   189, near: [] }, // 1
    { kind: "line"   , color: "#3f3a43", height:  0.05, area:   290, near: [] }, // 2
    { kind: "roof"   , color: "#7f48ae", height:  0.22, area:   201, near: [6] }, // 3
    { kind: "roof"   , color: "#7f48ae", height:  0.22, area:   179, near: [7] }, // 4
    { kind: "line"   , color: "#3f3a43", height:  0.05, area:    85, near: [] }, // 5
    { kind: "wall"   , color: "#9491a0", height:   0.2, area:    54, near: [] }, // 6
    { kind: "wall"   , color: "#9491a0", height:  0.42, area:  1191, near: [2, 10, 15, 16] }, // 7
    { kind: "wall"   , color: "#9491a0", height:   0.4, area:  1077, near: [3, 10, 14, 16] }, // 8
    { kind: "line"   , color: "#3f3a43", height:  0.05, area:    74, near: [] }, // 9
    { kind: "line"   , color: "#3f3a43", height:  0.05, area:    90, near: [] }, // 10
    { kind: "wall"   , color: "#bebdc9", height:   0.6, area:  2641, near: [6, 7, 16] }, // 11
    { kind: "line"   , color: "#3f3a43", height:  0.05, area:    34, near: [] }, // 12
    { kind: "line"   , color: "#3f3a43", height:  0.05, area:  1185, near: [] }, // 13
    { kind: "line"   , color: "#3f3a43", height:  0.05, area:    28, near: [] }, // 14
    { kind: "wall"   , color: "#bebdc9", height:   0.2, area:    78, near: [7, 16] }, // 15
    { kind: "wall"   , color: "#bebdc9", height:   0.2, area:    55, near: [6, 16] }, // 16
    { kind: "water"  , color: "#48b7ff", height: -0.05, area:  2737, near: [6, 7, 10, 14, 15, 17, 18, 19] }, // 17
    { kind: "grass"  , color: "#79ef63", height:  0.03, area:   538, near: [16, 19] }, // 18
    { kind: "grass"  , color: "#79ef63", height:  0.03, area:   458, near: [16, 19] }, // 19
    { kind: "grass"  , color: "#95ff74", height:  0.03, area:  2012, near: [16, 17, 18] }, // 20
  ],
  palette: ["#14121c","#23222f","#3f3a43","#7c7673","#462a7a","#7f48ae","#a87fbc","#515470","#9491a0","#b6b1b2","#696e8d","#bebdc9","#d3cfce","#286ab3","#48b7ff","#83cbf3","#438b45","#79ef63","#a4f189","#529451","#95ff74","#b7fc94","#999690","#cac6bf","#f6f2e9","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD3AQIAxQEEAFsCAgBmAQUAWgIDAGYBBgBZAgQAZAECAwMBAwBXAgUAZAECAwMAAQECAFcCBgBiAQIDBQEDAFUCAwQCAgIAYQECAAEDBQABAQIAVQICBAQCAgBgAQIAAQMFAAIBAgBTAgMEBAICAF8BAgABAwcAAQECAFICAwQGAgIAXgECAwgAAgECAFECAgQHAgIAXgEBAAEDCQABAQIAUAIDBAgCAgBcAQIAAQMKAAEBAgBPAgIECQICAFwBAQABAwsAAQECAE4CAwQJAgMAWgECAw0BAgBOAgIECwICAFoBAgMOAQIATAICBAwCAwBYAQIDDwECAEwCAgQNAgIAWAECAxABAQBLAgIEDgICAFcBAgMRAQIASgICBA8CAgBWAQIDEQECAEkCAgQQAgIAVQEDAxIBAgBIAgIEEQICAFQBBAMRAQIARwIDBBECAgBUAQkDBAEDAwQBBAAiBQMAIAIFBA8CBABSARkAIgUIABsCGABTARgAIgUCAAIGAwUBABsCGABUAQQHDgEEACIFAgYHAAIGAQAZAgMIBgICCAUCBgBVAQMHEAECACMFAgYKABkCAggQAgMAVgECBxEBAgAjBQMGCwAXAgIIEQICAFYBAgcRAQIAJAUCBgoAGAICCBACAgBXAQIHEQECACQFAgYJABkCAggQAgIAVwECBxEBAgAkBQMGAgUFBgEAGQICCBECAgBWAQIHEgEBACQFCAAcAgIIEgIBAFYBAQcUACQFBQAfAgIIEwBWBxUAJAUCACICAggTAFYHFQAkBQEAIwICCBMAVgcVACQFAQAjAgIIEwBWBxUAJAUBACMCAggSAFgHFAAkBQEAIwICCBEJAQBZBxMAJAUBACMCAQgRCQIAWQcTACQFAQAjAgEIEQkCAFkHEwAkBQEAIwIBCBEJAgBZBxMAJAUBACMCAQgRCQIAWQcSCgEAJAUBACICAggRCQIAWQcRCgMAAgoTAA0FAwAaAgoIEAkCAFcHAQACBxAKFwAHBQ8AFQIKCBAJAgBXBxMKBgAYBQMABAUHABYLAgADCwICAwgQCQIAVwcTCgMAAQsjABULDQABAgIIEAkCAFcHEwoCAAELRgABAgIIEAkCAFcHEwoCAAELRgABAgIIEAkCAFcHEwoCAAELRgABAgIIEAkCAFgHEgoCAAELRgABAgIIEAkCAFgMAQcRCgIAAQtGAAECAggQCQIAWAwBBxEKAgABC0YAAQICCBAJAgBYDAIHEAoCC0cAAQICCBAJAgBYDAIHEAoCAAELRgABAgIIEAkCAFgMAgcQCgIAAQtGAAECAggQCQIAWAwCBxAKAgABC0cCAggQCQIAWAwCBxAKAgABC0YAAQICCBAJAgBYDAIHEAoCAAELRgABAgIIEAkCAFgMAgcQCgIAAQtGAAECAggQCQIAWAwCBxAKAwtGAAECAggQCQIAWAwCBxAKAgABC0YAAQICCBAJAgBYDAIHEAoCAAELRgABAgIIEAkCAFgMAQcRCgIAAQtGAAECAggQCQIAVwwCBxMAAQtGAAECAggQCQIAVwwCBxQLIg0CAAELIQABAgIIEAkCAFcMAgABBxMLIAABDQQAAQsgAAECAggQCQIAWAwBAAEHEg4BCx8AAQ0GAAELHwABAgIIEAkCAFgMAQABBxEOAgsdAAENCQABCx4AAQICCBAJAgBYDAEAAQcRDgILHAABDQsAAQsdAAECAggQCQIAWAwBAAIHEA4CCxoAAQ0OAAELHAIDCBAJAgBYDAEAAgcQDgILGQABDREAAQsaAgMIEAkCAFsHEA4CCxgAAQ0TAAELGQIDCBAJAgBbBxAOAgABCxcNFAABCxkCAwgQCQIAWwcQDgIAAQsXDRQAAQsZAgMIEQkBAFsHEA4CAAELFw0UAAELGQICCBMAVwcBAAIHEQ4CAAELFw0UAAELGQgVAFcHAQACBxEOAgsYDRQAAQsZCBQAWAcBAAIHEQ4CCxgNFAABCxkIEwBZBxQOAgsYDRQAAQsZCBMAWQcUDgILGA0UAAELGQ0BCBIAWQcVDgELGA0VCxkNAggLDwIIAw8BAFkHFgsYDRULGQ0CCAoPBwBZBwQQAgcQCxgNFQsZDQIICg8HAFkHAxAFBw4LGA0VCxkNAggKDwcAWQ0BBwIQBgcNCxcAAQ0VCxkNAggKDwcAWQ0CBwEQBgcNCxcAAQ0VCxkNAggKDwcAWQ0CBwEQBgcNCw4AAwsHDRUAAQsKAAILDA0CCAoPBwBZDQIHARAGBwoNAgsOAAcLBA0VAAMLBwAECwsNAggKDwYAWg0CBwEQBgcKDQILDgAJCwINFQAECwYABQsKDQIICg8GAFoNAgcBEAYHCg0CCw0ACwsBDRUABQsEAAcLCQ0CCAoPBgBaDQIHARAGBwoNAgsNAAwNFQAPCwoNAggKDwYAWg0CBwIQBQcHAAEHAg0CCw4ACw0VAA0LBAADCwQNAwgKDwYAWg0DBwUQAQcHAAEHAg0DCwEABg0JAAgNFgASDQgICQ8DAAQNAwBLDQUABg0MBwcNPwAGDQgICA0XAD4NXQAIDRcAARECAAENCwA8DQIRBgACDQUABw0LAAERBQADEQMAAQ0GAAIRAwAGDQIAAxEBAAURAQAKERYABREBAAIRFw0CADwNAQABEYkNAgA6DQIRigABDQEAOg0CEYsNAgA4DQIRjAABDQEAOA0CEY0NAgA2DQIRjg0CADYNAhGOAAENAgA0DQIRkA0CAA8SBAAhDQIRkAABDQEAARIaAA8TCQ0CEZEAAQ0CEhoACBMQDQIRkg0CEhoTFw0CAAERkgABDQEAARIZExcNAhGTAAENAhIZExYNAgABEZQNAhIZExYNAhGVAAENAQABEhgTFQABDQIRlQABDQISGBMVDQMRlg0CEhgTFQ0DEZUNBBIXExYNBwACEQMABBEIAAINEhE2AAENGwABEQcABQ0QEhcTFwABDRwAAw0CAAMNFgADDQgAARECAAENBAACDSAAAw0mEhgTFxQCAAcNCgAIFA0ABw0rAAMNAQAKFBAACBIxExcUBAACFAMACRQ1AAMUBgADFEUSGRMWFJwSFhMVFJ4SFRMUFKASFBMUFKISEhMTFKQSERMSFKcSDxMQFKsSDRMOFK4SDBMNFLESChMNFLISCRMNFLMSCA==",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
