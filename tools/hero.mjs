#!/usr/bin/env node
// The README picture: each drawing above its island, turning. Needs ffmpeg and
// the frames from `node tools/shoot.mjs frames <names>`.
//   node tools/hero.mjs house lake street   → docs/diorama.gif, docs/diorama.png
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const names = process.argv.slice(2);
fs.mkdirSync("docs", { recursive: true });
const inputs = [], filters = [];
names.forEach((n, i) => {
  inputs.push("-loop", "1", "-framerate", "12", "-t", "4", "-i", `examples/drawings/${n}.png`);
  inputs.push("-framerate", "12", "-i", `.shots/${n}/%03d.png`);
  filters.push(`[${i * 2}]scale=320:240,setsar=1[p${i}]`, `[${i * 2 + 1}]scale=320:320:flags=neighbor,setsar=1[f${i}]`, `[p${i}][f${i}]vstack[c${i}]`);
});

// put a thin gap between the columns
const gap = names.map((_, i) => `[c${i}]pad=iw+8:ih:0:0:color=0x14121c[g${i}]`);
const graph = [...filters, ...gap, `${names.map((_, i) => `[g${i}]`).join("")}hstack=inputs=${names.length},pad=iw+8:ih+16:8:8:color=0x14121c[out]`].join(";");
execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...inputs, "-filter_complex", `${graph};[out]split[a][b];[a]palettegen=max_colors=128:stats_mode=full[pal];[b][pal]paletteuse=dither=none`, "-frames:v", "48", "-loop", "0", "docs/diorama.gif"]);
execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...inputs, "-filter_complex", graph, "-map", "[out]", "-frames:v", "1", "docs/diorama.png"]);

console.log("docs/diorama.gif, docs/diorama.png", (fs.statSync("docs/diorama.gif").size / 1e6).toFixed(1), "MB");
