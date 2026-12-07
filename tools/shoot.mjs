#!/usr/bin/env node
// Pictures for the README and the share card, taken from the built site with
// a headless browser. A maintainer tool: needs `npm install --no-save
// playwright-core` and Google Chrome; the product itself does not.
//
//   node tools/shoot.mjs frames <name...>   .shots/<name>/NNN.png (one turn)
//   node tools/shoot.mjs page [width]       .shots/page-<width>.png
//   node tools/shoot.mjs og                 public/og.png (1200×630)

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright-core";

const [mode, ...rest] = process.argv.slice(2);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };
const server = http.createServer((req, res) => {
  let p = path.join("site", decodeURIComponent(req.url.split("?")[0]));
  if (p.endsWith("/")) p += "index.html";
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
fs.mkdirSync(".shots", { recursive: true });

async function open(query, viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.goto(base + "index.html" + query);
  await page.waitForFunction(() => window.diorama?.ready, null, { timeout: 60000 });
  return page;
}

if (mode === "frames") {
  for (const name of rest) {
    const page = await open(`?capture=1&d=${name}&px=3`, { width: 1100, height: 900 });
    await page.addStyleTag({ content: ".view{aspect-ratio:1/1!important} .hint,.label{display:none!important}" });
    await page.waitForTimeout(300);
    const dir = `.shots/${name}`;
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const n = Number(process.env.FRAMES || 48);
    await page.evaluate(() => window.diorama.renderAt(0)); // warm up: the first frame is empty
    for (let i = 0; i < n; i++) {
      await page.evaluate((t) => window.diorama.renderAt(t), (i / n) * ((Math.PI * 2) / 0.25));
      await page.locator("#view canvas").screenshot({ path: `${dir}/${String(i).padStart(3, "0")}.png` });
    }
    await page.close();
    console.log(`${dir}: ${n} frames`);
  }
} else if (mode === "page") {
  const width = Number(rest[0] || 1280);
  const page = await open("", { width, height: 900 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `.shots/page-${width}.png`, fullPage: rest[1] === "full" });
  console.log(`.shots/page-${width}.png`);
} else if (mode === "upload") {
  // the "Use your own photo" path: read and bake in the page's worker
  const page = await open("", { width: 1280, height: 900 });
  const t0 = Date.now();
  await page.setInputFiles("#file", rest[0] || "examples/drawings/castle.png");
  await page.waitForFunction(() => document.getElementById("status").textContent === "" && document.getElementById("legend").children.length > 0, null, { timeout: 180000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: ".shots/upload.png" });
  console.log(`.shots/upload.png after ${((Date.now() - t0) / 1000).toFixed(1)} s; legend: ${await page.locator("#legend").innerText()}`);
} else if (mode === "og") {
  const page = await open("?d=house", { width: 1200, height: 630 });
  await page.addStyleTag({ content: `
    body{overflow:hidden} main{max-width:none;padding:34px 40px} .lede,.picks,.legend,h2,.grid,.steps,.limits,footer,main>p:not(.tag),.hint{display:none!important}
    h1{font-size:46px;margin:6px 0 20px;max-width:1100px} .stage{grid-template-columns:1fr 1.25fr;height:430px} .view{aspect-ratio:auto}` });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: "public/og.png" });
  console.log("public/og.png");
}
await browser.close();
server.close();
