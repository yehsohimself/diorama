#!/usr/bin/env node
// Four views of each turning island in one strip, for checking by eye.
//   node tools/contact-sheet.mjs house lake …   → .shots/sheet-<name>.png  (needs ffmpeg)
import { execFileSync } from "node:child_process";
for (const name of process.argv.slice(2)) {
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", `.shots/${name}/%03d.png`, "-vf", "select='not(mod(n\\,12))',scale=290:-1,tile=4x1", "-frames:v", "1", `.shots/sheet-${name}.png`]);
  console.log(`.shots/sheet-${name}.png`);
}
