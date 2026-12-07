// Scene for dog.png, written by tools/drawing.mjs. Edit freely, then: npm run scene dog
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, sky, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "dog";

export const drawing = {
  width: 200,
  height: 139,
  paper: "#f7f7f7",
  regions: [
    { kind: "sky"    , color: "#8ac6fb", height: 0.012, area:  5292, near: [1, 2] }, // 1
    { kind: "water"  , color: "#4faedf", height: -0.05, area:    65, near: [0] }, // 2
    { kind: "water"  , color: "#4faedf", height: -0.05, area:    50, near: [0] }, // 3
    { kind: "sticker", color: "#ba9672", height:  0.12, area:  3080, near: [4, 6] }, // 4
    { kind: "sticker", color: "#854602", height:  0.12, area:    51, near: [3, 6] }, // 5
    { kind: "roof"   , color: "#f99b96", height:  0.22, area:   186, near: [6] }, // 6
    { kind: "grass"  , color: "#90d887", height:  0.03, area:  5197, near: [3, 4, 5, 7] }, // 7
    { kind: "water"  , color: "#4faedf", height: -0.05, area:    43, near: [6] }, // 8
  ],
  palette: ["#14121c","#4c73b0","#8ac6fb","#afd5f0","#2b659c","#4faedf","#87c5dd","#665750","#ba9672","#d0b493","#492901","#854602","#ac7e47","#895a69","#f99b96","#fbb8ab","#4f7d5e","#90d887","#b4e1a1","#989590","#c9c5be","#f5f1e8","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "AZEAAwHBAAwBuQAQAbcAEgFTAAsBVQAWAVAADwFSABkBTQARAVAAHQFKABIBTgAfAUgAGgFHACABRgAcAUYAIQFBACEBRgAgAUAAIwFFACABPwAkAUYAHwE/ACQBSQAcAT8AJAFKABoBQAAkAUsAFwFDACIBTgAQAUwAHQFTAAcBUwAaAa8AGAGyABMBuAAMAf8B/wH/Af8B/wH/AYgCAgGgAwIBAgMHAQcCPwEJACIBRQMZAIUBBwAOAQcDEAD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A+AQJALkEEgC0BBUAsQQZAK4EGwCrBB0AqgQfAKgEIACoBCEAZAQDAD8EIgBkBAMAPwQiAGQEBAA+BCIAZAQEAD0EIwBkBAUAPAQjAGQEBQA8BCQAZAQFADsEJABkBAYAGgQNAAIEBwAKBCMAZQQHABYEIAACBCQAZgQHABAESgBnBAgABwRSAGgECQACBFUAaQReAGsEXABtBFoAcAREAAMECgB4BEIAhgRCAIYEQwCEBEQAhAREAIQERACEBEQAhAREAIQEQwCFBEMAhQRDAIYEQQCHBEEAiAQ/AIoEPQCMBDwAjgQ5AJAELwACBAcAkQQtAAQEBgCRBCwABQQGAJEECAAFBA8ACQQHAAUEBgCRBAcFAQAFBQEECAAQBAYABQQGAJEEBwUBAAUFAQQHABEEBgAFBAYAkQQHBQEABQUBBAcAEQQGAAUEBgApBgMAZQQHBQEABQUBBAcAEQQGAAUEBgAmBgkAYgQHBQEABQUBBAcAEQQGAAUEBgAkBg0AYAQHBQEABQUBBAcAEQQGAAUEBgAkBg0AYAQHBQEABQUBBAcAEQQGAAUEBgAjBg8AXwQHBQEABQUBBAcAEQQGAAUEBgAjBg8AXwQHBQEABQUBBAcAEQQGAAYEBQAjBg8AXwQHBQEABQUBBAYAEgQGAAYEBQAjBg8AXwQHBQEABQUBBAYAEgQGAAYEBQAjBg8AXwQHBQEABQUBBAYAEgQGAAYEBQAkBg4AXwQHBQEABQUBBAYAEgQGAAYEBQAkBg0AYAQHBQEABQUBBAYAEgQGAAYEBQAkBg0AYAQHBQEABQUBBAUAEwQHAAYEBAAlBgsAYQQHBQEABQUBBAUAEwQHAAYEBQAkBgoAYgQHBQEABQUBBAUAEwQHAAYEBQAlBggAYwQHBQEABQUBBAUAEwQHAAYEBQAnBgQABAcEABUHAwBFBAcFAQAFBQEEBQATBAcABgQFABMHAQACBzwAPgQHBQEABQUBBAUAEwQHAAYEAgAEB1EACAgrAAsEBwUCAAMFAgQFABMEBwAGB1cACAcrAAwEBgUHBAYH/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wdJ",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
