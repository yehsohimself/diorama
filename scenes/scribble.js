// Scene for scribble.png, written by tools/drawing.mjs. Edit freely, then: npm run scene scribble
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "scribble";

export const drawing = {
  width: 200,
  height: 131,
  paper: "#f6f6f6",
  regions: [
    { kind: "line"   , color: "#3f3c45", height:  0.05, area:   131, near: [] }, // 1
    { kind: "line"   , color: "#3f3c45", height:  0.05, area:   180, near: [] }, // 2
    { kind: "line"   , color: "#3f3c45", height:  0.05, area:   127, near: [] }, // 3
    { kind: "sun"    , color: "#ffc504", height:  0.05, area:   301, near: [5, 6] }, // 4
    { kind: "sticker", color: "#e18abb", height:  0.07, area:   840, near: [] }, // 5
    { kind: "sun"    , color: "#eaad00", height:  0.05, area:    68, near: [3, 6] }, // 6
    { kind: "sun"    , color: "#ffc504", height:  0.05, area:   279, near: [3, 5] }, // 7
    { kind: "line"   , color: "#3f3c45", height:  0.05, area:    18, near: [] }, // 8
    { kind: "line"   , color: "#3f3c45", height:  0.05, area:    18, near: [] }, // 9
    { kind: "line"   , color: "#3f3c45", height:  0.05, area:    19, near: [] }, // 10
    { kind: "line"   , color: "#3f3c45", height:  0.05, area:    16, near: [] }, // 11
    { kind: "line"   , color: "#3f3c45", height:  0.05, area:    34, near: [] }, // 12
    { kind: "line"   , color: "#3f3c45", height:  0.05, area:    30, near: [] }, // 13
    { kind: "grass"  , color: "#64c556", height:  0.03, area:    43, near: [] }, // 14
    { kind: "grass"  , color: "#64c556", height:  0.03, area:    40, near: [] }, // 15
    { kind: "grass"  , color: "#64c556", height:  0.03, area:    42, near: [] }, // 16
  ],
  palette: ["#14121c","#232330","#3f3c45","#7c7774","#8c7203","#ffc504","#ffd448","#7c5083","#e18abb","#ebacc5","#816400","#eaad00","#f1c445","#37723c","#64c556","#96d480","#98958f","#c8c5bd","#f4f0e7","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AEIBAgDEAQkAvQEDAAQBBQC7AQIACgEDALgBAgAMAQMAtgECAA4BAwC0AQMADwECALQBAgARAQIAswECABEBAgCCAgkAKAEBABMBAQB/AgYAAgIHACQBAgATAQEAfgIDAAsCBQAhAQIAEwEBAHwCAwAPAgQAIAECABIBAgB7AgMAEgIDAB8BAgASAQIAewICABUCAwAdAQIAEgECAHoCAgAXAgIAHQECABEBAgB7AgIAFwIDABwBAwAPAQIAfAIBABkCAgAdAQIADgEDAHsCAgA4AQMADAEDAFwDCAACAgcAEAIBADkBAwAJAQMAPwMCABsDCAAFAgsACwIBADsBDABBAwIAFwMEABMCBwAIAgIAFwIBACMBCQBEAwIAFQMDABkCBgAFAgIAFgICACYBBABHAwIAEgMDAB8CBAAEAgIAFQICACcBAgBJAwMADwMDACICAwACAgMAFAICACgBAgBKAwMADQMCACUCCAASAgMAKAECAEsDAwAKAwMAKAIHABACAwApAQIATAMDAAgDAwArAgYADgIDACoBAgAHBAEARgMCAAYDAwAuAgUACwIDACwBAgAEBAUARgMCAAQDAgAIBQ4AGwIGAAcCAwAuAQEGAQQJAEcDAgACAwIABwUVABYFBAILAC8GAwQCAE4DBAAIBTICBAAtBwMGBwQBAE8DAwAKBS4AMwcEBgUECQBIAwMAFAUeADkHBQYDBAoASAMCABUFBQAIBQ8AOAcJBgIECgBHAwIAEgUJABwFAQAyBwkGAgQKAEcDAgASBRAAFAUDADEHCQYCBAoARwMCABEFBQAFBQcAAwUVADAHCQYCBAoASAMBAA8FBwAFBQQABgUNAAMFBAAwBwoGAgQLAEcDAgAPBQ8ABgUNADcHCgYCBAsARwMDAA8FJAA0BwoGAgQLAEgDAwANBSUANAcKBgIECwBKAwMACgUnADIHCwYCBAsASwMDAAoFDQAFBQcAAwUIADQHCwYCBAsATQMDAAkFDAAGBQQABgUHADQHCwYCBAwATgMDAAoFDgABBQQABQUJADMHCwYCBAwATwMEBQEADwUbADEHCwYCBAwAUAMDBQkABwUbADAHDAYCBAwAUAMCAAEFJwA0BwwGAgQNAE8DAgACBSYANAcMBgIEDQBPAwIAAgUmADQHDAYCBA0ATwMCAAcFIgAyBw0GAgQOAE4DAgAHBQUACQUYAC4HDQYCBA4ATgMBAAgFBQAJBRgALQcOBgIEDgBOBQ4ACAUYAC4HDgYCBA8ATQUPAAoFDwABBQQALwcNBgMEDgBOCAEACAkCABAKAQAJBQIAAwUCADAHDQYEAFsIAQAICQIAEAoBAAkLAgA0BwgABQwCAAINAQBaCAIACAkCABAKAQAJCwIAQQwCAAINAgBZCAIACAkCAA8KAgAJCwIAQQwBAAQNAQBZCAIACAkBABAKAgAJCwIAQAwCAAQNAgBYCAIACAkBABAKAgAJCwIAQAwCAAQNAgBYCAIABwkCABAKAgAJCwIAPwwCAAUNAgBYCAIABwkCABAKAgAJCwIAPwwCAAYNAQBYCAIABwkCABAKAgAJCwEAPwwCAAcNAgBXCAIABwkCABAKAgAJCwEAPwwCAAgNAQByCgIASQwBAAkNAQC8DAIACQ0CALsMAQAKDQIAugwCAAsNAQC6DAIACw0CALgMAgAMDQIAuAwCAAwNAgC3DAIADg0CALYMAgAODQIAtgwBAP8A/wD/AP8A/wD/ACMOAgCQDwEAMw4EABkQAgByDwUAMA4GABcQBABvDwcALw4GABcQBgBsDwcALw4HABcQBgBsDwcALw4GABgQBgBsDwcALw4GABgQBgBuDwUAMQ4EABgQBgBwDwEANQ4CABoQBADEEAIA/wD/AP8Abg==",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
