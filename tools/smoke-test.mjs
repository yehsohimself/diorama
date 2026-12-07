#!/usr/bin/env node
// Smoke test: read the made-up house drawing, check what was found, bake a
// coarse island and check the world file. npm test
import fs from "node:fs";
import assert from "node:assert/strict";
import { decodePng } from "../src/png.js";
import { analyze } from "../src/analyze.js";
import { buildDrawingScene, defaultHeight, makePalette } from "../src/scene.js";
import { bakeWorld } from "../src/bake.js";
import { mulberry32 } from "../engine/noise.js";

const a = analyze(decodePng(fs.readFileSync("examples/drawings/house.png")));
const kinds = new Set(a.regions.map((r) => r.kind));
for (const k of ["water", "grass", "tree", "wall", "roof", "line"]) assert.ok(kinds.has(k), `house drawing: expected a ${k} region, got ${[...kinds]}`);
assert.ok(a.groups.length <= 8, "at most 8 colour groups");
assert.ok(a.width === 200 && a.height > 120 && a.height < 145, `sheet flattened to its own shape (${a.width}×${a.height})`);

const regions = a.regions.map((r) => ({ ...r, height: defaultHeight(r, a.width * a.height) }));
const scene = buildDrawingScene({ ...a, regions, palette: makePalette(regions, a.paper) }, mulberry32(1));
const { bytes, surfels } = bakeWorld(scene, { h: 0.045 });
assert.equal(new DataView(bytes.buffer).getUint32(0, true), 0x31445350, "world file starts with PSD1");
assert.ok(surfels > 5000, `island has surfels (${surfels})`);
// the hand-written test drawings that read: a house drawn as a blue felt-tip
// outline, and a pink house with a green roof on notebook paper
for (const name of ["felt", "notebook"]) {
  const b = analyze(decodePng(fs.readFileSync(`examples/drawings/${name}.png`)));
  const ks = b.regions.map((r) => r.kind);
  assert.ok(ks.includes("wall") && ks.includes("roof"), `${name}: expected a wall with a roof, got ${ks}`);
}
console.log(`ok: ${a.regions.length} regions (${[...kinds].join(", ")}), ${surfels} surfels`);
