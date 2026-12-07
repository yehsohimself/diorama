// Runs the whole pipeline on a photo, off the page's main thread:
// read the drawing, build the scene, bake it. Nothing leaves the browser.

import { analyze } from "../src/analyze.js";
import { buildDrawingScene, defaultHeight, makePalette } from "../src/scene.js";
import { bakeWorld } from "../src/bake.js";
import { mulberry32 } from "../engine/noise.js";

self.onmessage = async ({ data: file }) => {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale), h = Math.round(bitmap.height * scale);
    const canvas = new OffscreenCanvas(w, h), ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h);

    self.postMessage({ step: "Finding the paper and its colours…" });
    const a = analyze({ width: w, height: h, data: img.data });
    const cells = a.width * a.height;
    const regions = a.regions.map((r) => ({ kind: r.kind, color: r.color, height: defaultHeight(r, cells), area: r.area, near: r.near }));
    if (!regions.length) throw new Error("No drawing found on this photo. Try a photo with the whole sheet in view and good light.");
    const summary = regions.map(({ kind, color }) => ({ kind, color }));
    self.postMessage({ step: `${regions.length} shapes in ${a.groups.length - 1} colours. Building the island…`, regions: summary });

    const started = performance.now();
    const scene = buildDrawingScene({ ...a, regions, palette: makePalette(regions, a.paper) }, mulberry32(1234));
    const { bytes } = bakeWorld(scene, { h: 0.022 });
    self.postMessage({ done: true, bytes, regions: summary, seconds: (performance.now() - started) / 1000 }, [bytes.buffer]);
  } catch (e) {
    self.postMessage({ error: e.message || String(e) });
  }
};
