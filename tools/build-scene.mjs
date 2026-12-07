#!/usr/bin/env node
// Bake a scene file into a world the viewer can show.
//
//   npm run scene <name>     scenes/<name>.js → public/models/<name>.dio
//   npm run scene all        every scene in scenes/
//
// Lighting, shadows and palette snapping are worked out here, once, the way
// the engine's own scenes are built (2 to 30 seconds per scene).

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { mulberry32 } from "../engine/noise.js";
import { bakeWorld } from "../src/bake.js";

const arg = process.argv[2];
const all = fs.existsSync("scenes") ? fs.readdirSync("scenes").filter((f) => f.endsWith(".js")).map((f) => f.slice(0, -3)) : [];
const names = arg === "all" ? all : [arg];
if (!arg || !names.every((n) => all.includes(n))) {
  console.error(`usage: npm run scene <${all.join(" | ") || "name"} | all>\n(make a scene first: npm run drawing <photo.png> <name>)`);
  process.exit(1);
}

const MODELS = "public/models";
fs.mkdirSync(MODELS, { recursive: true });
for (const name of names) {
  const started = Date.now();
  const mod = await import(pathToFileURL(path.resolve("scenes", `${name}.js`)).href);
  let seed = 11;
  for (const ch of name) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; // same name, same scene
  const scene = mod.build(mulberry32(seed));
  const { bytes, surfels, free } = bakeWorld(scene);
  fs.writeFileSync(`${MODELS}/${name}.dio`, bytes);
  // the list the page offers
  const file = `${MODELS}/models.json`, list = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
  const entry = { name, label: mod.label || name, scene: true, regions: (mod.drawing?.regions || []).map(({ kind, color }) => ({ kind, color })) };
  const i = list.findIndex((m) => m.name === name);
  if (i >= 0) list[i] = { ...list[i], ...entry }; else list.push(entry);
  fs.writeFileSync(file, JSON.stringify(list, null, 2) + "\n");
  console.log(`${name}: ${surfels} surfels + ${free} free splats, ${(bytes.length / 1e6).toFixed(1)} MB, ${((Date.now() - started) / 1000).toFixed(1)} s → ${MODELS}/${name}.dio`);
}
