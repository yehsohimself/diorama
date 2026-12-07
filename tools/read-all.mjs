#!/usr/bin/env node
// Read every example photo in examples/drawings/ again and bake it:
// the same as `npm run drawing <photo> <name>` then `npm run scene <name>`
// for each one. Prints one line per drawing.
//
//   npm run examples:read

import fs from "node:fs";
import { execFileSync } from "node:child_process";

const names = fs.readdirSync("examples/drawings").filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4)).sort();
for (const name of names) {
  const out = execFileSync(process.execPath, ["tools/drawing.mjs", `examples/drawings/${name}.png`, name], { encoding: "utf8" });
  console.log(out.split("\n")[0]);
}
console.log(execFileSync(process.execPath, ["tools/build-scene.mjs", "all"], { encoding: "utf8" }).trim());
