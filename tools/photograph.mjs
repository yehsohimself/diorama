#!/usr/bin/env node
// "Photograph" the hand-written test drawings in examples/hand/*.svg: lay each
// sheet on a table at an angle in a headless browser, add the things a phone
// photo brings (a shadow over one corner, glare, a fold, a darker table or a
// lighter one) and save a PNG to examples/drawings/.
//
// This path shares no code with the reader (src/analyze.js) or with
// tools/make-examples.mjs: the drawings are SVG written by hand, and the
// camera is CSS. A maintainer tool: needs `playwright-core` and Google Chrome.
//
//   node tools/photograph.mjs [name...]   (default: every SVG in examples/hand/)

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

// how each sheet lies on the table: tilt (deg), turn (deg), table, extras
const SHOTS = {
  felt: { tilt: 14, turn: 3, table: "#6d6a66", glare: [0.7, 0.25, 0.45], shadow: 0 },
  pencil: { tilt: 22, turn: -6, table: "#8a5c3a", glare: null, shadow: 0.35 },
  notebook: { tilt: 10, turn: 5, table: "#3d4a5c", glare: [0.3, 0.6, 0.55], shadow: 0, fold: true },
  dog: { tilt: 18, turn: -2, table: "#a07850", glare: [0.75, 0.7, 0.35], shadow: 0.25 },
};

const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync("examples/hand").filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4));
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
for (const name of names) {
  const o = { tilt: 15, turn: 0, table: "#7a6a5a", glare: null, shadow: 0, ...SHOTS[name] };
  const svg = fs.readFileSync(path.join("examples/hand", `${name}.svg`), "utf8");
  const src = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
  const glare = o.glare ? `radial-gradient(ellipse at ${o.glare[0] * 100}% ${o.glare[1] * 100}%, rgba(255,255,255,${o.glare[2]}) 0, rgba(255,255,255,0) 32%)` : "none";
  const shade = o.shadow ? `linear-gradient(120deg, rgba(0,0,0,${o.shadow}) 0, rgba(0,0,0,0) 38%)` : "none";
  const fold = o.fold ? `linear-gradient(90deg, transparent 49.6%, rgba(0,0,0,0.12) 49.8%, rgba(255,255,255,0.35) 50.2%, transparent 50.6%)` : "none";
  await page.setContent(`<!doctype html><style>
    html,body{margin:0;height:100%;overflow:hidden}
    body{background:${o.table};background-image:repeating-linear-gradient(${90 + o.turn}deg, rgba(255,255,255,.04) 0 3px, rgba(0,0,0,.05) 3px 9px);display:grid;place-items:center;perspective:1400px}
    .sheet{position:relative;width:900px;height:640px;transform:rotateX(${o.tilt}deg) rotateZ(${o.turn}deg);box-shadow:0 18px 30px rgba(0,0,0,.35)}
    .sheet img{display:block;width:100%;height:100%}
    .sheet::after{content:"";position:absolute;inset:0;background:${[glare, shade, fold].filter((v) => v !== "none").join(",") || "none"}}
    .room{position:fixed;inset:0;background:radial-gradient(ellipse at 40% 30%, rgba(255,240,210,.12), rgba(0,0,0,.28));pointer-events:none}
  </style><div class="sheet"><img src="${src}"></div><div class="room"></div>`);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `examples/drawings/${name}.png` });
  console.log(`examples/drawings/${name}.png`);
}
await browser.close();
