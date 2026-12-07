// Scene for castle.png, written by tools/drawing.mjs. Edit freely, then: npm run scene castle
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "castle";

export const drawing = {
  width: 200,
  height: 145,
  paper: "#f7f7f7",
  regions: [
    { kind: "line"   , color: "#23222e", height:  0.05, area:   167, near: [] }, // 1
    { kind: "line"   , color: "#23222e", height:  0.05, area:   274, near: [] }, // 2
    { kind: "roof"   , color: "#8241a8", height:  0.22, area:   206, near: [6] }, // 3
    { kind: "roof"   , color: "#8241a8", height:  0.22, area:   182, near: [7] }, // 4
    { kind: "line"   , color: "#23222e", height:  0.05, area:    23, near: [] }, // 5
    { kind: "wall"   , color: "#837f90", height:   0.2, area:    71, near: [] }, // 6
    { kind: "wall"   , color: "#837f90", height:  0.43, area:  1249, near: [2, 11, 14] }, // 7
    { kind: "wall"   , color: "#837f90", height:  0.42, area:  1189, near: [3, 11, 14] }, // 8
    { kind: "line"   , color: "#23222e", height:  0.05, area:    54, near: [] }, // 9
    { kind: "line"   , color: "#23222e", height:  0.05, area:    83, near: [] }, // 10
    { kind: "line"   , color: "#23222e", height:  0.05, area:   123, near: [] }, // 11
    { kind: "wall"   , color: "#9e9dae", height:   0.6, area:  2749, near: [6, 7, 14] }, // 12
    { kind: "line"   , color: "#23222e", height:  0.05, area:    36, near: [] }, // 13
    { kind: "line"   , color: "#23222e", height:  0.05, area:  1281, near: [] }, // 14
    { kind: "water"  , color: "#3282e6", height: -0.05, area:  2764, near: [6, 7, 11, 15] }, // 15
    { kind: "grass"  , color: "#61c053", height:  0.03, area:  3066, near: [14] }, // 16
  ],
  palette: ["#14121c","#131420","#23222e","#696565","#482676","#8241a8","#aa7bb8","#484a65","#837f90","#aba5a7","#575b7a","#9e9dae","#bdb9bc","#1c4ba1","#3282e6","#74a7e2","#356f3a","#61c053","#94d17e","#989590","#c9c5be","#f5f1e8","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD3AQIAxQEEAFsCAgBmAQIDAQECAFoCAwBmAQIDAgECAFkCBABkAQIDAwEDAFcCBQBkAQIDAwABAQIAVwICBAECAwBiAQIDBQEDAFUCAwQCAgIAYgEBAAEDBQABAQIAVQICBAQCAgBgAQIAAQMFAAIBAgBTAgMEBAICAF8BAgABAwcAAQECAFICAwQGAgIAXgEBAAEDCAACAQIAUQICBAcCAgBeAQEAAQMJAAEBAgBQAgMECAICAFwBAQACAwoAAQECAE8CAgQJAgIAXAEBAAEDCwABAQIATgIDBAkCAwBaAQIDDQECAE4CAgQLAgIAWgECAw4BAgBMAgIEDAIDAFgBAgMPAQIATAICBA0CAgBYAQIDEAEBAEsCAgQOAgIAVwECAxEBAgBKAgIEDwICAFYBAgMRAQIASQICBBACAgBVAQMDEgECAEgCAgQRAgIAVAECAxMBAgBHAgIEEgICAFQBCQMEAQMDBAEEACIFAwAgAgQEEAIEAFMBGAAiBQgAGwIYAFMBFwAjBQIAAwYCBQQAGAIYAFUBAgcQAQIAIwUCBgcAAgYBABkCAggRAgIAVwEBBxEBAgAjBQIGCgACBgEAFgICCBECAgBWAQIHEQECACMFAgYNABYCAggSAgEAVgECBxEBAgAjBg4AFwICCBMAVgECBxEBAgAjBgwAAQYBABcCAggTAFYBAQcTAQEAIwYGCQUGAQAZAgIIEgBXBxUAIwYCCQcAHAICCBIAVwcVACMGAQkFAB8CAggTAFYHFQAkCQIAIgICCBMAVgcVACQJAQAjAgIIEgBXBxUAJAkBACMCAggRCgEAVwcVACQJAQAjAgIIEQoBAFgHFAAkCQEAIwICCBEKAQBZBxMAJAkBACMCAQgRCgIAWQcTACQJAQAjAgEIEQoCAFkHEwAkCQEAIwIBCBEKAgBZBxMAJAkBACMCAQgRCgIAWQcSCwEAJAkBACICAggRCgIAWAcSCwIAAwsTAA4JAQAbAgoIEAoCAFcHEwsXAAcJDwAUAgsIEAoCAFcHEwsGABgJAwAECQcAFQwIAgMIEAoCAFcHEwsCAAEMJAAVDA0AAQICCBAKAgBXBxMLAgABDEYAAQICCBAKAgBXBxMLAgABDEYAAQICCBAKAgBYBxILAgABDEYAAQICCBAKAgBYDQEHEQsCAAEMRgABAgIIEAoCAFgNAQcRCwIAAQxGAAECAggQCgIAWA0BBxELAgABDEYAAQICCBAKAgBYDQIHEAsCDEcAAQICCBAKAgBYDQIHEAsCDEcAAQICCBAKAgBYDQIHEAsCAAEMRgABAgIIEAoCAFgNAgcQCwIAAQxHAgIIEAoCAFgNAgcQCwIAAQxGAAECAggQCgIAWA0CBxALAgABDEYAAQICCBAKAQBZDQIHEAsCAAEMRgABAgIIEAoCAFgNAgcQCwMMRgABAgIIEAoCAFgNAgcQCwMMRgABAgIIEAoCAFgNAgcQCwIAAQxGAAECAggQCgIAWA0BBxELAgABDEYAAQICCBAKAgBXDQIHEgsCDEYAAQICCBAKAgBXDQIHEgsBAAEMIg4CAAEMIQABAgIIEAoCAFcNAgABBxELAgwgAAEOBAABDCAAAQICCBAKAgBYDQEAAgcQCwIMHwABDgYAAQwfAAECAggQCgIAWA0BAAIHEAsCDB0AAQ4JAAEMHgABAgIIEAoCAFgNAQACBxALAgwcAAEODAwdAgMIEAoCAFgNAQACBxALAgwaAAEODwwcAgMIEAoCAFgNAQACBxALAgwZAAEOEQABDBoCAwgQCgIAWA0BAAIHEAsCDBgAAQ4TAAEMGQIDCBAKAgBaBxELAgABDBcOFAABDBkCAwgQCgIAWwcQCwIAAQwXDhQAAQwZAgMIEAoCAFsHEAsCAAEMFw4UAAEMGQIDCBAKAgBXBwEAAgcRCwIAAQwXDhQAAQwZCBMKAQBYBwEAAgcRCwIMGA4UAAEMGQgTCgIAVwcBAAIHEQsCDBgOFAABDBkIEwoCAFcHFAsCDBgOFAABDBkIFQBXBxQLAgwYDhQAAQwZDgEIEwBYBxULAQwYDhUMGQ4CCBMAVwcWDBgOFQwZDgIIEAACCAEAVwcWDBgOFQwZDgIIEAACCAEAVwcWDBgOFQwZDgIIEwBXDgEHFQwXAAEOFQwZDgIIEwBXDgIHFAwXAAEOFQwZDgIIEwBXDgIHEQ4CBwEMFwABDhUMGQ4CCBMAVw4CBxEOAgcBDBgOFQwZDgIIEwBXDgIHEQ4CBwEMGA4VDBkOAggTAFcOAgcRDgIMGQ4VAAEMGA4CCBMAVw4CBxEOAgwZDhUAAQwYDgIIEwBXDgIHEQ4CDAgABQwMDhUMFQACDAEAAQ4CCBMAVw4DBxAOAgAFDgEAAQ4LAAcOFQADDgUABQ4OCBAOAwBLDgUABw4MBwYOTQgGDhkAPQ4CAAEOXQADDhoPBA4LADwOAg8HDgYAAQ8DDg8PBQ4DDwQOBw8KDgQPAw4CDwMOBQ8CDgIPFw4CDx0OAgA8DgEPig4CADoOAg+KDgIAOg4CD4sOAgA4DgIPjAABDgEAOA4CD4wAAQ4CADYOAg+ODgIANg4CD44AAQ4CADQOAg+QDgIABxARABwOAg+QDgIQGwANEAsOAg+RAAEOAhAaAAcQEQ4CD5IOAhAxDgIPkwABDgIQMA4CD5MAAQ4CEC8OAw+UDgIQLw4CD5UOAhAuDgMPlQABDgIQLQ4CD5cOAhAtDgMPlg4DEC0OCA8DAAUPCQ4TDwMAAg8EAAIPKw4dDwgOFBAuAAEORg8CDlAQNw4NEBgONAABEBcOBwABEP8Q/xD/EP8Q/xD/EP8Q/xD/EJk=",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
