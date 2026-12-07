// Scene for house.png, written by tools/drawing.mjs. Edit freely, then: npm run scene house
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, sky, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "house";

export const drawing = {
  width: 200,
  height: 133,
  paper: "#f7f7f7",
  regions: [
    { kind: "sun"    , color: "#fad64c", height:  0.05, area:   811, near: [2, 4] }, // 1
    { kind: "line"   , color: "#352c2d", height:  0.05, area:   320, near: [] }, // 2
    { kind: "sun"    , color: "#fad64c", height:  0.05, area:    41, near: [0] }, // 3
    { kind: "roof"   , color: "#eb3d30", height:  0.22, area:   792, near: [7] }, // 4
    { kind: "sun"    , color: "#fad64c", height:  0.05, area:    42, near: [0] }, // 5
    { kind: "line"   , color: "#352c2d", height:  0.05, area:   325, near: [] }, // 6
    { kind: "tree"   , color: "#3a9b47", height:  0.72, area:  1076, near: [11] }, // 7
    { kind: "wall"   , color: "#a16540", height:  0.53, area:  1750, near: [3, 10, 14] }, // 8
    { kind: "line"   , color: "#352c2d", height:  0.05, area:    30, near: [] }, // 9
    { kind: "line"   , color: "#352c2d", height:  0.05, area:    45, near: [] }, // 10
    { kind: "window" , color: "#2e81e0", height: 0.015, area:    68, near: [7] }, // 11
    { kind: "trunk"  , color: "#a16540", height:   0.3, area:    99, near: [6, 14] }, // 12
    { kind: "line"   , color: "#352c2d", height:  0.05, area:   351, near: [] }, // 13
    { kind: "line"   , color: "#352c2d", height:  0.05, area:    57, near: [] }, // 14
    { kind: "grass"  , color: "#63c455", height:  0.03, area:  5505, near: [7, 11, 17] }, // 15
    { kind: "line"   , color: "#fad64c", height:  0.05, area:    53, near: [] }, // 16
    { kind: "line"   , color: "#352c2d", height:  0.05, area:   184, near: [] }, // 17
    { kind: "water"  , color: "#2e81e0", height: -0.05, area:   796, near: [14] }, // 18
  ],
  palette: ["#14121c","#8a7c35","#fad64c","#fce079","#1d1a20","#352c2d","#766c64","#812322","#eb3d30","#f17866","#205a32","#3a9b47","#79b876","#593b2d","#a16540","#bf9371","#194b9d","#2e81e0","#71a6de","#36723b","#63c455","#95d47f","#989590","#c9c5be","#f5f1e8","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "ABQBBADEAQQAtAECAA4BBACzAQUADAEFAAwBAwCjAQYACwEFAAsBBQCjAQYACgEEAAsBBgCjAQcACQEEAAoBBgClAQcABwEFAAkBBgCnAQYAAwEMAAUBBgCpARYAAgEGAKsBHACuARgAsAEXALEBGACvARkArwEaAK4BGgCuARsArAEcAKQBLgCaAS8AmQEvAJkBBwABAR0AAQEIAKMBGwCuARoArgEaAK8BGACxARcAsgEWAD8CAgByARUAPgIEAGwDAgAEARUAOwIDBAICAwBoAwUABQEUADkCAgABBAQCAwBmAwYABwEKAAIBBgA4AgIAAQQGAAECAgBkAwcAFAEGADYCAgABBAgAAQICAGIDBwAWAQYANAICBAsCAwBhAwYACwUCAAsBBgAyAgIEDQIDAGADBQALBQQADAEEADECAgQPAgMAYAMDAAwFBQAMAQIAMAIDBBECAwBuBQUAPQIDBBMCAgAxBgsAMgUFADwCAwQVAgIALQYGBwcAMwUFADsCAwQXAgIAJwYHBw0AMQUFADoCAgABBBkCAgAkBgYHEQABBgEALgUFADkCAgABBBsCAgAgBgQHFwYCAC0FBAA5AgIAAQQdAgIAHQYDBxsGAgAtBQIAOAIDAAEEHwICABsGAwccBgIAZgIDBCICAgAZBgMHHgYBAGUCAwQkAgIAGAYCBx8GAgBjAgMEJgICABcGAQcgBgIAYgIDBCgCAgAVBgIHIQYCAGACAgABBCoCAwATBgIHIQYCAF8CAgABBCwCAwASBgIHIgYCAF0CAgABBC4CAwARBgIHIgYDAFsCAgQxAgMAEAYCByMGAwBYAgMEMwIDAA8GAgckBgMAVgIDBDUCAwANBgIHJgYCAFUCAwQ3AgMADAYCBycGAgBTAgUENQIFAAoGAgcpBgIAUQJBAAgGAwcqBgIATwJAAAoGAgcrBgIAVQIECDACBAALBgIHLAYCAFUIAQICCDICAgAMBgIHLAYCAFUINQICAAwGAQctBgEAVgg1AgIADAYBBywGAgBWCQEINAICAAwGAQcrBgIAVwkCCDMCAgAMBgIHKQYCAFgJAggGCgoIIwICAAwGAwcmBgMAWQkCCAUKAwsHCgIIIgICAA0GAwcjBgMAWwkCCAUKAgsJCgEIIgICAA4GAwcgBgQAXAkCCAYKAQsJCgEIIgICAA8GBAcdBgMAXgkCCAYKAQsJCgEIIgICABEGBwcXBgMAXwkCCAYKAgsICgEIIgICABQGCQcRBgIAYQkCCAYKAgsICgEIIgICABkGBwcNBgIAYgkCCAYKAQsJCgEIIgICAB0GBQcJBgMAYwkCCAYKAQsICgIIIgICAB4GBwcDBgQAZQkCCAYKAgsBCAIKBggiAgIAHgYMAGcJAggMCgQIIwICAB4GAwwDBgQAaQkCCDMCAgAeBgMMBAYCAGoJAgg0AgEAHgYDDAQGAgBpCAEJAQg2AB4GAwwEBgIAaQgXDQoIFwAfBgIMBAYCAGkIFg0MCBYAHwYCDAQGAgBpCBYNDAgWAB8GAgwEBgIAaQgVDQ0IFgAfBgIMBAYCAGkIFQ0NCBYAHwYCDAQGAgBpCBUNDggVAB8GAgwEBgIAaQgVDQ4IFQAfBgIMBAYCAGkIFQ0OCBUAHwYCDAQGAgBpCBUNDggUACAGAgwEBgIAaQgVDQ4IEg4CACAGAgwEBgIAaQgVDQ4IEg4CACAGAgwEBgIAaggVDQ0IEg4CACAGAgwEBgIAag0BCBQNDQgSDgIAIAYCDAQGAgBqDQEIFA0NCBIOAgAgBgIMBAYCAGoNAggTDQ0IEg4CAB8MAQYBDAUGAgBqDQIIEw0NCBIOAgAfDAcGAgBqDQIIEw0MCBMOAgAfDAcGAgAjDwEARg0CCBMNDAgTDgIAHwYCDAUGAgAfDwUARg0CCBMNDAgTDgIAHwYDDAMGAwABDwMAFg8KAEUQAQ0CCBINDggSDgIPCgARDwMAAQYJAAEPCAANDyQQDAAgEAQNAwgFDQIIAw0WCAQOBwgFDgMPHwABBggPRRAMAAoQDA8DDSMIBA4PAAEPIAAGD1EQDA8PAAINBQAODQsICw4KAAEPwwAED2kADQ+zAAMREwADD6wAAhEIEgoRCQACD6cAAREFEhcRBQABD6MAAREEEh0RBAABD58AAREEEiERAwABD50AAREDEiQRAwABD5sAAREDEiYRAwABD5kAAREDEigRAw+ZEQMSKhEDD5cAARECEiwRAgABD5YRAhIuEQIPlhECEi4RAgABD5UAAREBEi4RAgABD5UAAREBEi4RAg+WAAERAhItEQEAAQ+XAAERAhIrEQIPmREDEikRAgABD5kAAREDEicRAw+bAAERAxIlEQMPkAABDwwAAREDEiMRAw+RAAEPDgABEQMSIBEDD5IAAQ8PAAERBBIbEQQAAQ+TAAEPEQACEQcSEhEFAAIPlAABDxMAAxEZAAEPlwABDxoAEw+ZAAIPxgACD8YAAg/GAAIPxgAC",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
