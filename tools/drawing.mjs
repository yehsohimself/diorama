#!/usr/bin/env node
// Read a photo of a drawing and write a scene file for it.
//
//   npm run drawing <photo.png> [name]
//
// Writes scenes/<name>.js (the scene: regions, kinds, heights, palette; edit
// it freely) and scenes/<name>.regions.png (what was read: the flattened
// sheet next to the regions, coloured by kind). Then: npm run scene <name>

import fs from "node:fs";
import path from "node:path";
import { decodePng, encodePng } from "../src/png.js";
import { analyze, packLabels } from "../src/analyze.js";
import { defaultHeight, makePalette } from "../src/scene.js";
import { kindColor } from "../src/kinds.js";

const [file, nameArg] = process.argv.slice(2);
if (!file) { console.error("usage: npm run drawing <photo.png> [name]"); process.exit(1); }
const name = (nameArg || path.basename(file, path.extname(file))).toLowerCase().replace(/[^a-z0-9_-]/g, "-");

// time from process start, so the figure printed is the wait you had
const img = decodePng(fs.readFileSync(file));
const a = analyze(img);
const cells = a.width * a.height;
const regions = a.regions.map((r) => ({ kind: r.kind, color: r.color, height: defaultHeight(r, cells), area: r.area, near: r.near }));
const palette = makePalette(regions, a.paper);

fs.mkdirSync("scenes", { recursive: true });
const rows = regions.map((r, k) => `    { kind: ${JSON.stringify(r.kind).padEnd(9)}, color: "${r.color}", height: ${String(r.height).padStart(5)}, area: ${String(r.area).padStart(5)}, near: [${r.near.join(", ")}] }, // ${k + 1}`).join("\n");
fs.writeFileSync(`scenes/${name}.js`, `// Scene for ${path.basename(file)}, written by tools/drawing.mjs. Edit freely, then: npm run scene ${name}
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (${["water", "sky", "grass", "tree", "trunk", "wall", "roof", "window", "sun", "sticker", "line"].join(", ")}) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is ${"2.6"} units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = ${JSON.stringify(name)};

export const drawing = {
  width: ${a.width},
  height: ${a.height},
  paper: "${a.paper}",
  regions: [
${rows}
  ],
  palette: ${JSON.stringify(palette)},
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "${packLabels(a.labels)}",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
`);

// what was read, side by side: the flattened sheet | the regions by kind
const W = a.width, H = a.height, out = new Uint8ClampedArray(W * 2 * H * 4);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const i = y * W + x, o = (y * W * 2 + x) * 4, o2 = o + W * 4;
    for (let c = 0; c < 3; c++) out[o + c] = a.flat[i * 3 + c] * 255;
    const l = a.labels[i], k = l ? kindColor(regions[l - 1].kind) : [245, 242, 234];
    for (let c = 0; c < 3; c++) out[o2 + c] = k[c];
    out[o + 3] = out[o2 + 3] = 255;
  }
fs.writeFileSync(`scenes/${name}.regions.png`, encodePng({ width: W * 2, height: H, data: out }));

const count = {};
for (const r of regions) count[r.kind] = (count[r.kind] || 0) + 1;
console.log(`${name}: ${a.groups.length} colour groups, ${regions.length} regions (${Object.entries(count).map(([k, v]) => `${v} ${k}`).join(", ")}), ${(performance.now() / 1000).toFixed(1)} s`);
console.log(`  wrote scenes/${name}.js and scenes/${name}.regions.png`);
console.log(`  next: npm run scene ${name}`);
